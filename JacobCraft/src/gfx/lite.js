// "Chromebook" graphics: a second, much lighter way of drawing the same world. Everything is lit once per block corner
// instead of once per pixel, colours are finished straight in the shader (no glow, reflection or lens passes), and the
// picture goes to the screen in a single pass.
import { HEADER, COMMON } from './shaders.js';

const TONE = `
uniform vec3 u_tone;       // exposure * colour grade
uniform float u_sat;
uniform float u_nv;        // night vision goggles
vec3 finish(vec3 c) {
  c *= u_tone;
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return pow(max(mix(mix(vec3(l), c, u_sat), vec3(0.22, 1.0, 0.34) * (l * 1.1 + 0.012), u_nv), 0.0), vec3(1.0 / 2.2));
}
`;

// turns one of the full shaders (creatures, items, particles) into its light version: one output, finished colour,
// fewer shadow samples
export function lite(src) {
  if (!src.includes('out vec4')) return src.replace(HEADER, HEADER + '#define LITE 1\n');
  return src.replace(HEADER, HEADER + '#define LITE 1\n' + TONE)
    .replace('layout(location=1) out vec4 o_nrm;', '')
    .replace(/o_nrm = [^;]+;/g, '')
    .replace(/for \(int i = 0; i < 6; i\+\+\) s \+= /, 'for (int i = 0; i < 2; i++) s += ').replace('mix(s / 6.0', 'mix(s / 2.0')
    .replace('o_col = vec4(col, 1.0);', 'o_col = vec4(finish(col), 1.0);')
    .replace('o = vec4(col * (add ? 1.0 : a), add ? 0.0 : a);', 'o = vec4(finish(col) * a, add ? 0.0 : a);')
    .replace('o = vec4(u_color * a, a);', 'o = vec4(finish(u_color) * a, a);')
    .replace('o = vec4(vec3(6.0, 7.0, 12.0) * c * u_int, 0.0);', 'o = vec4(finish(vec3(6.0, 7.0, 12.0) * c * u_int), 0.0);');
}

const FOG = `
uniform vec4 u_murk;       // under water or lava: colour, thickness
vec4 fogAt(vec3 rel) {
  float dist = length(rel);
  if (u_murk.a > 0.0) return vec4(u_murk.rgb, 1.0 - exp(-dist * u_murk.a));
  vec3 dir = rel / max(dist, 1e-4);
  float b = u_fogHeight, dy = rel.y;
  float base = u_fogDensity * exp(-b * max(u_camY - 64.0, -40.0));
  float fi = abs(b * dy) > 0.001 ? base * (1.0 - exp(-b * dy)) / (b * dy) * dist : base * dist;
  float f = 1.0 - exp(-max(fi, 0.0));
  float border = smoothstep(u_renderDist * 0.70, u_renderDist * 0.97, length(rel.xz));
  f = max(f, border);
  vec3 fd = dir; fd.y = dir.y < 0.03 ? 0.03 + (0.03 - dir.y) * 0.9 * (1.0 - smoothstep(0.1, 0.4, u_sunDir.y)) : dir.y; // (see applyFog)
  vec3 fc = textureLod(u_skyLUT, skyLutUV(normalize(fd)), 0.0).rgb;
  float fl = dot(fc, vec3(0.299, 0.587, 0.114));
  fc = mix(fc, fl * vec3(0.9, 0.97, 1.06), smoothstep(0.0, -0.5, dir.y) * 0.45);
  fc *= mix(vec3(1.0), u_fogTint, clamp(f * 1.6, 0.0, 1.0));
  float mu = max(dot(dir, u_sunDir), 0.0);
  fc += u_sunScatter * pow(mu, 6.0) * 0.6 * (1.0 - border * 0.6) * mix(smoothstep(-0.16, 0.03, dir.y), 1.0, smoothstep(0.1, 0.35, u_sunDir.y)); // (see applyFog)
  return vec4(fc, clamp(f, 0.0, 1.0));
}
`;

const IN = `
layout(location=0) in vec4 a_pos;
layout(location=1) in vec2 a_uv;
layout(location=2) in float a_layer;
layout(location=3) in vec4 a_light;
layout(location=4) in vec4 a_tint;
uniform mat4 u_viewProj;
uniform vec3 u_chunkOff;
uniform vec3 u_camFrac;
uniform float u_wind;
uniform mat4 u_shadowMat;
uniform float u_shadowTexel;
`;

export const CHUNK_VS = HEADER + COMMON + FOG + IN + `
out vec3 v_uvl;
out vec3 v_shadow;
out vec3 v_amb;            // sky, torch and bounced light with corner shading
out vec4 v_fog;
flat out vec3 v_tint;
flat out vec4 v_sun;       // sunlight colour, how directly it hits this face
flat out vec2 v_bump;      // which way the sun lies along the face, for a hint of relief
flat out vec2 v_emis;      // glow, needs a bright texel
void main() {
  int w = int(a_pos.w), n = w & 7, wave = (w >> 3) & 3;
  vec3 p = a_pos.xyz / 128.0 + u_chunkOff, absP = p + u_camFrac;
  if ((w & 32) != 0 && (wave == 1 || wave == 2)) {
    float ph = dot(absP, vec3(0.71, 0.33, 0.93)), amp = (wave == 1 ? 0.03 : 0.07) * (0.35 + u_wind);
    p.xz += vec2(sin(u_time * 1.9 + ph), cos(u_time * 1.5 + ph * 1.3)) * amp * 1.2;
  }
  int mt = int(a_tint.a + 0.5), mat = mt & 7;
  v_uvl = vec3(a_uv / 32.0, a_layer);
  if (mat == 2) v_uvl.xy += vec2(sin(u_time * 0.35 + absP.z * 0.4) * 0.06, u_time * 0.025);
  vec3 N = faceN(n), T, B; faceTB(n, T, B);
  float sky = a_light.x / 255.0, blk = max(a_light.y / 255.0, handLightAt(p, n == 6 ? vec3(0.0, 1.0, 0.0) : N)), ao = a_light.z / 3.0;
  ao = mix(0.32, 1.0, ao * ao * 0.4 + ao * 0.6);
  bool leaf = mat == 5, plant = mat == 6 || n == 6;
  float nl = dot(N, u_lightDir);
  v_sun = vec4(u_lightColor * smoothstep(0.4, 0.9, sky), plant ? 0.55 + 0.45 * max(u_lightDir.y, 0.0) : leaf ? max(nl, 0.0) * 0.7 + 0.3 : nl);
  v_bump = plant || leaf ? vec2(0.0) : vec2(dot(T, u_lightDir), dot(B, u_lightDir)) * 0.7 * step(0.0, nl);
  float bl = blk * blk * (blk * 0.6 + 0.6) * (1.0 + 0.05 * sin(u_time * 11.0 + absP.x * 1.3 + absP.z * 0.7));
  v_amb = (mix(u_ambDown, u_ambUp, (n == 6 ? 1.0 : N.y) * 0.5 + 0.5) * sky * sky + u_blockColor * bl * 2.2 + vec3(0.010, 0.010, 0.014) + u_flash * sky * sky * vec3(0.55, 0.6, 0.85)) * ao;
  float damp = 1.0 - 0.3 * u_wetness * smoothstep(0.8, 0.97, sky) * (0.4 + 0.6 * max(N.y, 0.0));
  v_amb *= damp; v_sun.rgb *= damp;
  v_tint = pow(a_tint.rgb / 255.0, vec3(2.2));
  int em = int(a_light.w + 0.5);
  v_emis = vec2(float(em & 127) / 20.0, leaf ? 2.0 : em >= 128 ? 1.0 : 0.0);
  v_fog = fogAt(p);
  vec4 sp0 = u_shadowMat * vec4(p, 1.0);
  float df = length(sp0.xy) * 0.85 + 0.15;
  v_shadow = (u_shadowMat * vec4(p + (n == 6 ? u_lightDir : N) * u_shadowTexel * df * 1.6, 1.0)).xyz;
  gl_Position = u_viewProj * vec4(p, 1.0);
}`;

export const CHUNK_FS = HEADER + TONE + `
in vec3 v_uvl;
in vec3 v_shadow;
in vec3 v_amb;
in vec4 v_fog;
flat in vec3 v_tint;
flat in vec4 v_sun;
flat in vec2 v_bump;
flat in vec2 v_emis;
uniform sampler2DArray u_albedo;
uniform sampler2DArray u_normals;
uniform sampler2DShadow u_shadowMap;
uniform float u_shadowsOn;
layout(location=0) out vec4 o_col;
void main() {
  vec4 alb = texture(u_albedo, v_uvl);
  if (alb.a < 0.4) {
    if (v_emis.y < 1.5) discard;
    alb.rgb = textureLod(u_albedo, v_uvl, 3.0).rgb * 0.5; // leaves are solid: the gaps show the shade inside the tree
  }
  vec3 ns = texture(u_normals, v_uvl).rgb;
  vec3 c = alb.rgb * mix(vec3(1.0), v_tint, ns.b);
  float direct = v_sun.a > 0.0 ? max(v_sun.a + dot(ns.rg * 2.0 - 1.0, v_bump), 0.0) : 0.0;
  if (u_shadowsOn > 0.5 && direct > 0.0) {
    vec2 d = v_shadow.xy / (length(v_shadow.xy) * 0.85 + 0.15);
    float edge = max(abs(d.x), abs(d.y));
    if (edge < 0.99) direct *= max(textureLod(u_shadowMap, vec3(d * 0.5 + 0.5, v_shadow.z * 0.5 + 0.49965), 0.0), smoothstep(0.85, 0.99, edge));
  }
  c *= v_amb + v_sun.rgb * direct;
  if (v_emis.x > 0.0) c += alb.rgb * v_emis.x * (v_emis.y == 1.0 ? smoothstep(0.12, 0.45, dot(alb.rgb, vec3(0.3, 0.59, 0.11))) : 1.0);
  o_col = vec4(finish(mix(c, v_fog.rgb, v_fog.a)), 1.0);
}`;

export const WATER_VS = HEADER + COMMON + FOG + IN + `
out vec3 v_rel;
out vec2 v_wp;
out vec3 v_uvl;
out vec3 v_amb;
out vec4 v_fog;
out float v_skyl;
flat out vec3 v_tint;
flat out ivec2 v_nm;
void main() {
  int w = int(a_pos.w), wave = (w >> 3) & 3;
  vec3 p = a_pos.xyz / 128.0 + u_chunkOff, absP = p + u_camFrac;
  if ((w & 32) != 0 && wave == 3) p.y += (sin(absP.x * 0.7 + u_time * 1.4) * 0.5 + sin(absP.z * 0.83 - u_time * 1.15) * 0.35) * 0.03 - 0.035;
  v_rel = p; v_wp = absP.xz;
  v_uvl = vec3(a_uv / 32.0, a_layer);
  v_nm = ivec2(w & 7, int(a_tint.a + 0.5) & 7);
  float sky = a_light.x / 255.0, blk = a_light.y / 255.0;
  v_skyl = smoothstep(0.4, 0.9, sky);
  v_amb = u_ambUp * sky * sky + u_lightColor * v_skyl * max(dot(faceN(v_nm.x), u_lightDir), 0.0) * 0.7 + u_blockColor * blk * blk * 1.5 + vec3(0.006);
  v_tint = pow(a_tint.rgb / 255.0, vec3(2.2));
  v_fog = fogAt(p);
  gl_Position = u_viewProj * vec4(p, 1.0);
}`;

export const WATER_FS = HEADER + TONE + `
in vec3 v_rel;
in vec2 v_wp;
in vec3 v_uvl;
in vec3 v_amb;
in vec4 v_fog;
in float v_skyl;
flat in vec3 v_tint;
flat in ivec2 v_nm;
uniform sampler2DArray u_albedo;
uniform sampler2D u_waterNormal;
uniform sampler2D u_skyLUT;
uniform vec3 u_lightDir;
uniform vec3 u_lightColor;
uniform float u_time;
uniform float u_rain;
layout(location=0) out vec4 o_col;
vec3 sky(vec3 d) { d.y = max(abs(d.y), 0.03); d = normalize(d); return texture(u_skyLUT, vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, 0.5 + 0.5 * sqrt(asin(d.y) / (PI * 0.5)))).rgb; }
void main() {
  if (v_nm.y == 7 || v_nm.y == 3) { // glass and ice
    vec4 alb = texture(u_albedo, v_uvl);
    float a = v_nm.y == 3 ? 0.78 : alb.a > 0.9 ? 1.0 : 0.42;
    o_col = vec4(finish(mix(alb.rgb * v_amb * 1.25, v_fog.rgb, v_fog.a)), max(a, v_fog.a));
    return;
  }
  vec2 n = (texture(u_waterNormal, v_wp * 0.05 + vec2(u_time * 0.012, u_time * 0.008)).rg + texture(u_waterNormal, v_wp * 0.17 + vec2(-u_time * 0.02, u_time * 0.024)).rg - 1.0) * (0.55 + 0.5 * u_rain);
  vec3 N = v_nm.x == 2 ? normalize(vec3(n.x, 1.0, n.y)) : vec3(0.0, 1.0, 0.0), V = normalize(-v_rel);
  bool under = !gl_FrontFacing;
  float nv = abs(dot(N, V)), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  vec3 body = v_amb * v_tint * 0.42;
  vec3 c = under ? body * 1.4 : mix(body, sky(reflect(-V, N)) * v_skyl, F);
  if (!under) c += u_lightColor * v_skyl * pow(max(dot(N, normalize(V + u_lightDir)), 0.0), 260.0) * 10.0 * (1.0 - u_rain * 0.7);
  o_col = vec4(finish(mix(c, v_fog.rgb, v_fog.a)), max(under ? 0.55 : mix(0.74, 0.97, F), v_fog.a));
}`;

// drawn last, only where nothing else is: sky colour, sun, moon, stars and one flat sheet of clouds
export const SKY_VS = `#version 300 es
out vec2 v_uv;
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 1.0, 1.0); }`;
export const SKY_FS = HEADER + TONE + `
in vec2 v_uv;
uniform mat4 u_invViewProj;
uniform sampler2D u_skyLUT;
uniform sampler3D u_noise3D;
uniform vec3 u_camPos;
uniform vec3 u_sunDir;
uniform vec3 u_moonDir;
uniform vec3 u_sunDisk;
uniform vec3 u_moonColor;
uniform vec3 u_lightColor;
uniform vec3 u_ambUp;
uniform vec2 u_cloudWind;
uniform float u_coverage;
uniform float u_starVis;
uniform float u_time;
uniform float u_flash;
uniform vec4 u_murk;
layout(location=0) out vec4 o_col;
float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
void main() {
  if (u_murk.a > 0.0) { o_col = vec4(finish(u_murk.rgb), 1.0); return; }
  vec4 wp = u_invViewProj * vec4(v_uv * 2.0 - 1.0, 1.0, 1.0);
  vec3 rd = normalize(wp.xyz / wp.w), rh = normalize(vec3(rd.x, rd.y < 0.03 ? 0.03 + (0.03 - rd.y) * 0.9 * (1.0 - smoothstep(0.1, 0.4, u_sunDir.y)) : rd.y, rd.z));
  vec3 c = texture(u_skyLUT, vec2(atan(rh.z, rh.x) / (2.0 * PI) + 0.5, 0.5 + 0.5 * sqrt(asin(rh.y) / (PI * 0.5)))).rgb;
  c = mix(c, dot(c, vec3(0.299, 0.587, 0.114)) * vec3(0.9, 0.97, 1.06), smoothstep(0.0, -0.5, rd.y) * 0.45);
  if (rd.y > 0.0) {
    float up = smoothstep(0.0, 0.05, rd.y);
    if (u_starVis > 0.0) {
      vec3 sp = rd * 220.0, cell = floor(sp); float h = hash13(cell);
      if (h > 0.996) c += vec3(0.85, 0.9, 1.0) * smoothstep(0.6, 0.0, length(sp - cell - 0.5)) * (0.7 + 0.3 * sin(u_time * 2.0 + h * 900.0)) * 0.2 * u_starVis * up;
    }
    float sd = dot(rd, u_sunDir), md = dot(rd, u_moonDir);
    c += u_sunDisk * smoothstep(0.99925, 0.9999, sd) * up;
    if (md > 0.999) { vec3 q = floor((rd - u_moonDir) * 260.0); c += u_moonColor * smoothstep(0.999, 0.9992, md) * (0.75 + 0.25 * hash13(q + 40.0)) * up; }
    if (u_coverage > 0.02) {
      vec2 q = (u_camPos.xz + rd.xz / rd.y * max(230.0 - u_camPos.y, 20.0)) * 0.0021 + u_cloudWind;
      float n = texture(u_noise3D, vec3(q.x, 0.35, q.y)).r * 0.72 + texture(u_noise3D, vec3(q.x * 3.7, 0.7, q.y * 3.7)).r * 0.28;
      float d = smoothstep(1.02 - u_coverage, 1.24 - u_coverage, n) * smoothstep(0.02, 0.2, rd.y);
      c = mix(c, u_ambUp * 1.15 + u_lightColor * (0.36 - 0.16 * d), d * 0.88);
    }
  }
  c += vec3(0.18, 0.2, 0.28) * u_flash * max(rd.y, 0.0);
  o_col = vec4(finish(c), 1.0);
}`;

// darkened corners, the red flash when hurt
export const TINT_FS = HEADER + `
in vec2 v_uv;
uniform vec4 u_tint;
uniform float u_vignette;
layout(location=0) out vec4 o_col;
void main() {
  vec2 q = v_uv - 0.5; float d = dot(q, q);
  float a = u_tint.a * smoothstep(0.04, 0.5, d), v = d * u_vignette;
  o_col = vec4(u_tint.rgb * a, a + v * (1.0 - a));
}`;
