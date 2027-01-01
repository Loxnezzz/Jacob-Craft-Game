// Renders entities (instanced box models with procedural pixel textures), 3D item models, particles and the held item.
import { createProgram } from './gl.js';
import { lite } from './lite.js';
import { HEADER, COMMON } from './shaders.js';
import { mat4 } from '../core/math.js';
import { ITEMS } from '../game/items.js';
import { BLOCKS, SHAPE, TINT, BLOCK_FACE_TEX, BLOCK_FRONT_TEX, texLayer } from '../world/blocks.js';
import { TS } from './texgen.js';
import { BIRCH_TINT, PINE_TINT } from '../world/biomes.js';
import { skinData } from './skin.js';

const SKINS = 24; // players seen at once

// ------------------------------------------------------------------ shaders
const BOX_VS = HEADER + `
layout(location=0) in vec3 a_pos;
layout(location=1) in vec3 a_nrm;
layout(location=2) in vec4 i_m0;
layout(location=3) in vec4 i_m1;
layout(location=4) in vec4 i_m2;
layout(location=5) in vec4 i_m3;
layout(location=6) in vec4 i_col;
layout(location=7) in vec4 i_col2;
layout(location=8) in vec4 i_size;
layout(location=9) in vec4 i_light;
layout(location=10) in vec3 a_off;   // direction away from the box edges, used to round them off
uniform mat4 u_viewProj;
uniform mat4 u_shadowMat;
uniform float u_shadowTexel;
uniform float u_shadowPass;
out vec3 v_local;
out vec3 v_nrm;
out vec3 v_wn;
out vec3 v_rel;
// per-box values must be flat: interpolating them wobbles in the last bits, which the pattern hashes turn into static
flat out vec4 v_col;
flat out vec4 v_col2;
flat out vec4 v_size;
flat out vec4 v_light;
out vec3 v_shadow;
void main() {
  mat4 M = mat4(i_m0, i_m1, i_m2, i_m3);
  // soften every edge: the flat faces shrink by the bevel and extra strips join them up
  int bp = int(i_col.a + 0.5);
  vec3 sz = max(i_size.xyz, vec3(1e-3));
  #ifdef LITE
  float bev = 0.0;
#else
  float bev = u_shadowPass > 0.5 || bp == 18 || bp == 21 ? 0.0 : min(min(sz.x, min(sz.y, sz.z)) * 0.24, bp == 16 || bp == 17 || bp == 19 ? 0.75 : 0.45);
#endif
  vec3 lpos = a_pos + a_off * bev / sz;
  vec4 wp = M * vec4(lpos, 1.0);
  v_local = lpos;
  v_nrm = a_nrm;
  v_wn = normalize(mat3(M) * a_nrm);
  v_rel = wp.xyz;
  v_col = i_col; v_col2 = i_col2; v_size = i_size; v_light = i_light;
  if (u_shadowPass > 0.5) {
    if (bp == 21 && i_col.b > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); v_shadow = vec3(0.0); return; } // see-through outer skin layers cast nothing
    vec4 sp = u_shadowMat * wp;
    sp.xy /= length(sp.xy) * 0.85 + 0.15;
    gl_Position = sp;
    v_shadow = vec3(0.0);
    return;
  }
  vec4 sp0 = u_shadowMat * wp;
  float df = length(sp0.xy) * 0.85 + 0.15;
  v_shadow = (u_shadowMat * vec4(wp.xyz + v_wn * u_shadowTexel * df * 1.5, 1.0)).xyz;
  gl_Position = u_viewProj * wp;
}`;

const BOX_FS = HEADER + COMMON + `
in vec3 v_local;
in vec3 v_nrm;
in vec3 v_wn;
in vec3 v_rel;
flat in vec4 v_col;
flat in vec4 v_col2;
flat in vec4 v_size;
flat in vec4 v_light;
in vec3 v_shadow;
uniform sampler2DShadow u_shadowMap;
uniform sampler2DArray u_skins;
uniform float u_shadowPass;
uniform float u_shadowsOn;
layout(location=0) out vec4 o_col;
layout(location=1) out vec4 o_nrm;

float h21(vec2 p, float s) { p += s * 17.13; vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float shadowAt(vec3 sp) {
  float df = length(sp.xy) * 0.85 + 0.15;
  vec2 d = sp.xy / df;
  float edge = max(abs(d.x), abs(d.y));
  if (edge > 0.995 || abs(sp.z) > 0.995) return 1.0;
  vec3 c = vec3(d * 0.5 + 0.5, sp.z * 0.5 + 0.5 - 0.0004);
  float s = 0.0;
  float r = 1.3 / u_shadowSize;
  for (int i = 0; i < 6; i++) s += texture(u_shadowMap, vec3(c.xy + POISSON[i] * r, c.z));
  return mix(s / 6.0, 1.0, smoothstep(0.85, 0.99, edge));
}

// smooth blotches, for tone that drifts across a surface
float vn2(vec2 p, float s) {
  vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q);
  return mix(mix(h21(i, s), h21(i + vec2(1, 0), s), q.x), mix(h21(i + vec2(0, 1), s), h21(i + vec2(1, 1), s), q.x), q.y);
}

// brightness of fur at p: fine short hairs lying over soft tufts, fading to a plain tone before it can shimmer
float furAt(vec2 p, float s, float dist) {
  float w = (vn2(p * vec2(0.45, 0.3), s + 8.0) - 0.5) * 1.2;             // hairs wander instead of running dead straight
  float c = floor((p.x + w) * 4.0), y = p.y * 0.85 + h21(vec2(c, 0.0), s) * 6.0;
  float hair = (h21(vec2(c, floor(y)), s + 3.0) - 0.5) * 0.17 + (fract(y) - 0.5) * 0.07;
  float tuft = (vn2(vec2(p.x + w, p.y * 0.5) * 1.1, s + 4.0) - 0.5) * 0.14;
  return 0.97 + tuft + hair * (1.0 - smoothstep(6.0, 20.0, dist));
}

void main() {
  if (u_shadowPass > 0.5) { o_col = vec4(1.0); o_nrm = vec4(0.0); return; }
  vec3 an = abs(v_nrm);
  bool fx = an.x >= an.y && an.x >= an.z, fy = !fx && an.y >= an.z;
  vec3 lp = v_local * v_size.xyz;
  vec2 puv = fx ? lp.zy : fy ? lp.xz : lp.xy;
  vec2 fsz = fx ? v_size.zy : fy ? v_size.xz : v_size.xy;
  vec2 cell = floor(puv + 1e-3), fine = floor(puv * 2.0 + 1e-3);
  float fsgn = fx ? sign(v_nrm.x) : fy ? sign(v_nrm.y) : sign(v_nrm.z);
  float seed = v_size.w + (fx ? 3.0 : fy ? 7.0 : 11.0) + fsgn * 5.0;
  float n = h21(cell, seed), nf = h21(fine, seed + 2.0);
  float dist = length(v_rel);
  float fade = 1.0 - smoothstep(14.0, 42.0, dist);       // fine detail melts away with distance instead of shimmering
  nf = mix(0.5, nf, fade);
  int pat = int(v_col.a + 0.5);
  vec3 c1 = pow(v_col.rgb, vec3(2.2)), c2 = pow(v_col2.rgb, vec3(2.2));
  float param = v_col2.a;
  vec3 base = c1;
  float emis = v_light.w;
  float spec = 0.0, rimK = 0.35, sss = 0.0;
  bool shade = true;                                      // painted-in shading at the box borders
  if (pat == 0) base = c1 * (0.9 + 0.08 * nf + 0.08 * vn2(puv * 0.4, seed));
  else if (pat == 1) { // fur: soft tapering tufts over drifting patches of the second colour
    float patchy = vn2(puv * 0.28, seed + 5.0);
    base = mix(c1, c2, smoothstep(0.5, 0.95, patchy) * 0.6) * (0.9 + (patchy - 0.5) * 0.16) * furAt(puv, seed, dist);
    rimK = 0.7;
  } else if (pat == 2) { // spots: smooth blobs in box space, snapped to pixel cells so they read as pixel art
    vec3 q = (floor(v_local * v_size.xyz + 1e-3) + 0.5) / max(param, 1.0) * 0.62 + v_size.w * 0.37;
    vec3 qi = floor(q), qf = fract(q); qf = qf * qf * (3.0 - 2.0 * qf);
    float a000 = h21(qi.xy + qi.z * 7.31, 2.0), a100 = h21(qi.xy + vec2(1, 0) + qi.z * 7.31, 2.0);
    float a010 = h21(qi.xy + vec2(0, 1) + qi.z * 7.31, 2.0), a110 = h21(qi.xy + vec2(1, 1) + qi.z * 7.31, 2.0);
    float a001 = h21(qi.xy + (qi.z + 1.0) * 7.31, 2.0), a101 = h21(qi.xy + vec2(1, 0) + (qi.z + 1.0) * 7.31, 2.0);
    float a011 = h21(qi.xy + vec2(0, 1) + (qi.z + 1.0) * 7.31, 2.0), a111 = h21(qi.xy + vec2(1, 1) + (qi.z + 1.0) * 7.31, 2.0);
    float sp = mix(mix(mix(a000, a100, qf.x), mix(a010, a110, qf.x), qf.y), mix(mix(a001, a101, qf.x), mix(a011, a111, qf.x), qf.y), qf.z);
    base = (sp > 0.56 ? c2 : c1) * 0.95 * furAt(puv, seed, dist);
    rimK = 0.6;
  } else if (pat == 3) { // stripes
    if (param < 0.0) { // belly plates: broad bands across the body, each tucked under the next
      float t = fract((fx ? puv.x : puv.y) / -param);
      base = mix(c1, c2, smoothstep(0.62, 0.98, t)) * (0.98 + 0.08 * smoothstep(0.3, 0.0, t) - 0.05 * n); spec = 0.2;
    } else {
      float st = fract((puv.x + puv.y * 0.35) / max(param, 1.0));
      base = (st < 0.4 ? c2 : c1) * 0.95 * furAt(puv, seed, dist);
    }
    rimK = 0.6;
  } else if (pat == 4) { // belly gradient (lighter underside)
    float t = clamp(1.0 - v_local.y * 1.6, 0.0, 1.0);
    base = mix(c1, c2, t * t) * 0.95 * furAt(puv, seed, dist);
    rimK = 0.6;
  } else if (pat == 5) { // rock with cracks
    float cr = h21(floor(cell / 2.0), seed + 4.0);
    base = c1 * (0.72 + 0.2 * n + 0.14 * nf);
    if (cr > 0.86 || n < 0.08) base = c2 * 0.7;
  } else if (pat == 6) { // moss / leaves patches
    float m = h21(floor(cell / 2.0), seed + 6.0);
    base = mix(c1, c2, step(0.5, m)) * (0.72 + 0.18 * n + 0.18 * nf);
  } else if (pat == 7) { // cloth: a fine weave with soft folds running down it
    float w = mod(fine.x + fine.y, 2.0) - 0.5;
    float fold = vn2(vec2(puv.x * 0.55, puv.y * 0.16), seed + 1.0) - 0.5;
    base = c1;
    if (param > 0.5 && mod(cell.y, max(param, 2.0)) < 1.0) base = c2;
    base *= 0.94 + w * 0.045 * fade + (nf - 0.5) * 0.06 + fold * 0.26;
  } else if (pat == 8) { // metal: brushed, with a pale sheen near the top of each plate
    base = c1 * (0.84 + 0.1 * h21(vec2(floor(puv.y * 3.0), 0.0), seed) + 0.06 * n + 0.14 * smoothstep(0.55, 0.95, v_local.y)); spec = 0.8;
  } else if (pat == 9) { // bark
    float st = h21(vec2(cell.x, floor(cell.y / 4.0)), seed + 3.0);
    base = mix(c1, c2, step(0.65, st)) * (0.78 + 0.12 * n + 0.14 * h21(vec2(fine.x, floor(puv.y / 3.0)), seed + 8.0));
  } else if (pat == 10) { // scales
    // overlapping rows of rounded scales, each its own shade, darker where the row above lies on it; param = size in px
    float k = param > 0.5 ? param : 2.4;
    vec2 q = (floor(puv * 4.0) + 0.5) / 4.0 / k; q.y += 0.02;
    float row = floor(q.y), lip = fract(q.x + 0.5 * mod(row, 2.0)) - 0.5;
    if (fract(q.y) < lip * lip * 1.9) { row -= 1.0; lip = fract(q.x + 0.5 * mod(row, 2.0)) - 0.5; }
    float col = floor(q.x + 0.5 * mod(row, 2.0)), up = q.y - row - lip * lip * 1.9, id = h21(vec2(col, row), seed + 1.0);
    float drift = vn2(puv * 0.13, seed + 6.0);
    vec3 plain = mix(c1, c2, 0.18 + 0.3 * drift);
    base = mix(c1, c2, clamp(id * 0.42 + drift * 0.35 + 0.34 * smoothstep(0.3, 0.0, up), 0.0, 1.0)) * (1.0 - 0.42 * smoothstep(0.55, 1.05, up));
    base = mix(plain * 0.94, base, 1.0 - smoothstep(24.0, 60.0, dist)); spec = 0.35;
  } else if (pat == 11) { // lava cracks (glowing)
    float cr = h21(floor(cell / 2.0), seed + 9.0);
    bool crack = cr > 0.78 || n > 0.93;
    base = crack ? c2 : c1 * (0.7 + 0.3 * n);
    if (crack) { emis = max(emis, 2.5); shade = false; }
  } else if (pat == 12) { // ice
    base = c1 * (0.9 + 0.15 * n); spec = 0.9; rimK = 1.2;
    if (h21(vec2(cell.x - cell.y, 0.0), seed) > 0.85) base = c2;
  } else if (pat == 13) { // glow (eyes etc)
    base = c1; emis = max(emis, 3.0); shade = false;
  } else if (pat == 14) { // feathers
    vec2 f = fract(vec2(puv.x / 2.0 + floor(puv.y / 2.0) * 0.5, puv.y / 2.0));
    base = mix(c1, c2, smoothstep(0.55, 0.9, f.y)) * (0.88 + 0.12 * n) * (1.0 - 0.1 * fade * step(0.86, f.x));
    rimK = 0.6;
  } else if (pat == 15) { // flat (no noise)
    base = c1; shade = false;
  } else if (pat == 16) { // skin: smooth, warm where light passes through it; param > 0 paints a face on the front (-Z)
    base = c1 * (0.97 + 0.04 * vn2(puv * 0.5, seed) + 0.02 * nf);
    sss = 1.0;
    if (param > 0.01 && !fx && !fy && fsgn < 0.0) {
      vec2 q = (floor(puv * 2.0) + 0.5) / 2.0 / fsz;
      float cheek = max(0.0, 1.0 - length((vec2(abs(q.x - 0.5), q.y) - vec2(0.36, 0.27)) * vec2(5.5, 8.0)));
      base = mix(base, base * vec3(1.02, 0.7, 0.66), min(1.0, cheek * 1.6) * param);
      base = mix(base, c2, 0.35 * smoothstep(0.66, 0.86, q.y));                                         // shade cast by the fringe
      base = mix(base, c2, 0.4 * smoothstep(0.1, 0.0, q.y));                                           // under the chin
      base = mix(base, c2, 0.3 * max(0.0, 1.0 - length((vec2(abs(q.x - 0.5), q.y) - vec2(0.23, 0.5)) * vec2(5.0, 5.0)))); // eye sockets
    }
  } else if (pat == 17) { // hair: long strands with a band of shine
    float st = h21(vec2(fine.x, 0.0), seed), lk = h21(vec2(floor(puv.x / 1.5), 0.0), seed + 4.0);
    float seg = h21(vec2(fine.x, floor(puv.y / 3.0 + st * 3.0)), seed + 1.0);
    base = mix(c2, c1, 0.3 + 0.45 * lk + 0.4 * mix(0.5, st * 0.6 + seg * 0.4, fade));
    float band = fy ? 0.35 : smoothstep(0.2, 0.0, abs(v_local.y - 0.68 - (st - 0.5) * 0.18));
    base *= 0.92 + 0.42 * band * fade; rimK = 0.7;
  } else if (pat == 18) { // living eye. param: 1 person, 2 animal, 3 glowing, sign = which side; +10 closed
    shade = false; rimK = 0.0;
    float mode = floor(abs(param) + 0.5), sg = param < 0.0 ? -1.0 : 1.0;
    bool shut = mode > 9.5; if (shut) mode -= 10.0;
    float ph = h21(vec2(v_size.w, 3.0), 1.0);
    vec2 q = puv / fsz;
    base = c2 * 0.8;
    if (mode < 1.5 && !fx && !fy) {
      vec2 g = (floor(q * vec2(8.0, 9.0)) + 0.5) / vec2(8.0, 9.0);
      float gz = (h21(vec2(floor(u_time * 0.4 + ph * 9.0), 1.0), 5.0) - 0.5) * 0.2;                    // glances about
      vec2 d = g - vec2(0.5 - sg * 0.07 + gz, 0.45);
      base = vec3(0.74, 0.73, 0.71) * (1.0 - 0.45 * smoothstep(0.4, 0.85, g.y));
      if (length(d / vec2(0.38, 0.5)) < 1.0) base = c1 * (1.8 - 1.6 * g.y);
      if (length(d / vec2(0.2, 0.29)) < 1.0) base = vec3(0.012);
      if (abs(d.x + 0.13) < 0.07 && abs(g.y - 0.62) < 0.1) { base = vec3(1.0); emis += 0.35; }
      if (g.y > 0.87) base = vec3(0.028, 0.017, 0.013);                                                // lashes
      float bt = fract(u_time * 0.21 + ph);
      float lid = shut ? 1.0 : max(0.0, 1.0 - abs(bt / 0.018 - 1.0));
      if (g.y > 1.0 - lid) base = c2;
      if (lid > 0.5 && g.y < 0.16) base = vec3(0.03, 0.018, 0.014);
    } else if (mode > 1.5 && (v_size.x < v_size.z ? fx : !fx && !fy && fsgn < 0.0)) {                  // set in the side of the head, or the front
      vec2 g = (floor(q * 9.0) + 0.5) / 9.0;
      base = vec3(0.012, 0.01, 0.009);
      if (length((g - vec2(0.5, 0.48)) / vec2(0.46, 0.46)) < 1.0) base = c1 * (1.55 - 1.0 * g.y);
      if (mode > 2.5) { emis = max(emis, 2.2); if (abs(g.x - 0.5) < 0.1) { base = vec3(0.01); emis = 0.0; } }
      else {
        if (length((g - vec2(0.5, 0.5)) / vec2(0.26, 0.32)) < 1.0) base = vec3(0.01);
        if (abs(g.x - 0.33) < 0.12 && abs(g.y - 0.68) < 0.12) { base = vec3(1.0); emis += 0.3; }
      }
      if (shut) base = c2;
    }
  } else if (pat == 19) { // wool and tight curls: little rounded tufts
    vec2 w = puv / 1.6; w.x += mod(floor(w.y), 2.0) * 0.5;
    vec2 wi = floor(w), wf = fract(w) - 0.5;
    float r = length(wf + (vec2(h21(wi, seed), h21(wi, seed + 1.0)) - 0.5) * 0.34) + (nf - 0.5) * 0.08;
    base = mix(c1, c2, h21(wi, seed + 2.0) * 0.5) * mix(0.94, 1.04 - 0.33 * smoothstep(0.16, 0.64, r) + 0.12 * wf.y, fade);
    rimK = 0.8;
  } else if (pat == 20) { // leather: fine grain, scuffs and a dull shine
    float sc = vn2(puv * vec2(1.4, 0.7), seed + 2.0);
    base = mix(c1, c2, 0.35 * smoothstep(0.5, 0.9, sc)) * (0.92 + (nf - 0.5) * 0.14 + (sc - 0.5) * 0.16); spec = 0.3;
  }
  else if (pat == 21) { // a player's 64x64 skin wrapped round a box; col = the corner of its patch and whether it is the outer layer
    vec3 q = v_size.xyz, lq = clamp(v_local, 0.0005, 0.9995);
    vec2 uv = fy ? vec2(q.z + (fsgn < 0.0 ? q.x : 0.0) + (1.0 - lq.x) * q.x, (1.0 - lq.z) * q.z)
      : vec2(fx ? (fsgn > 0.0 ? (1.0 - lq.z) * q.z : q.z + q.x + lq.z * q.z) : (fsgn < 0.0 ? q.z + (1.0 - lq.x) * q.x : 2.0 * q.z + q.x + lq.x * q.x), q.z + (1.0 - lq.y) * q.y);
    vec4 tx = textureLod(u_skins, vec3((v_col.rg + uv) / 64.0, param), 0.0);
    if (tx.a < 0.5) discard;
    base = tx.rgb; sss = 0.35; rimK = 0.3; shade = false;
    if (!fy) base *= 0.93 + 0.09 * v_local.y;
  }
  if (shade) {
    float big = smoothstep(1.2, 2.6, min(fsz.x, fsz.y));
    vec2 b2 = min(puv, fsz - puv);
    base *= 1.0 - 0.16 * big * (1.0 - smoothstep(0.0, 0.9, min(b2.x, b2.y)));                          // creases between parts
    if (!fy) base *= mix(1.0, 0.86 + 0.18 * v_local.y, smoothstep(2.0, 5.0, v_size.y));                // each part darkens towards its foot
  }
  vec3 albedo = base;
  vec3 N = normalize(v_wn);
  vec3 V = -v_rel / max(dist, 1e-4);
  float sky = v_light.x, blk = max(v_light.y, handLightAt(v_rel, N));
  float rawL = dot(N, u_lightDir), NdotL = max(rawL, 0.0);
  float sh = (u_shadowsOn > 0.5 && NdotL > 0.0) ? shadowAt(v_shadow) : 1.0;
  sh *= smoothstep(0.35, 0.85, sky);
  vec3 direct = u_lightColor * NdotL * sh;
  vec3 amb = mix(u_ambDown, u_ambUp, N.y * 0.5 + 0.5) * sky * sky;
  // light bounced back onto the shaded side, and a soft halo of sky along the outline
  direct += u_lightColor * vec3(1.0, 0.93, 0.85) * (0.055 + 0.06 * (rawL * 0.5 + 0.5)) * sky * sky;
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0) * rimK;
  amb += (u_ambUp * 1.6 + u_lightColor * 0.12 * sh) * rim * sky * sky;
  if (sss > 0.0) direct += u_lightColor * sh * vec3(0.16, 0.045, 0.02) * (1.0 - NdotL) * smoothstep(-0.05, 0.25, rawL);
  float bl = blk * blk * blk * 0.6 + blk * blk * 0.6;
  vec3 col = albedo * (direct + amb + u_blockColor * bl * 2.2 * (1.0 + rim * 0.6) + vec3(0.012) + u_flash * sky * vec3(0.5, 0.55, 0.8));
  if (spec > 0.0) {
    vec3 H = normalize(V + u_lightDir);
    col += u_lightColor * sh * pow(max(dot(N, H), 0.0), spec > 0.5 ? 60.0 : 18.0) * spec * (spec > 0.5 ? 0.6 : 0.22);
  }
  col += albedo * emis;
  col = mix(col, vec3(0.85, 0.1, 0.07) * (0.3 + 0.7 * sky), clamp(v_light.z, 0.0, 1.0) * 0.42);
  col = applyFog(col, v_rel, dist);
  o_col = vec4(col, 1.0);
  o_nrm = vec4(N * 0.5 + 0.5, spec > 0.5 ? 0.35 : 0.0);
}`;

const ITEM_VS = HEADER + `
layout(location=0) in vec3 a_pos;
layout(location=1) in vec3 a_nrm;
layout(location=2) in vec3 a_uvl;
layout(location=3) in vec4 a_tint;
uniform mat4 u_viewProj;
uniform mat4 u_model;
uniform mat4 u_shadowMat;
uniform float u_shadowTexel;
out vec3 v_uvl;
out vec3 v_nrm;
out vec4 v_tint;
out vec3 v_rel;
out vec3 v_shadow;
void main() {
  vec4 wp = u_model * vec4(a_pos, 1.0);
  v_uvl = a_uvl; v_tint = a_tint; v_rel = wp.xyz;
  v_nrm = normalize(mat3(u_model) * a_nrm);
  vec4 sp0 = u_shadowMat * wp;
  float df = length(sp0.xy) * 0.85 + 0.15;
  v_shadow = (u_shadowMat * vec4(wp.xyz + v_nrm * u_shadowTexel * df * 1.5, 1.0)).xyz;
  gl_Position = u_viewProj * wp;
}`;

const ITEM_FS = HEADER + COMMON + `
in vec3 v_uvl;
in vec3 v_nrm;
in vec4 v_tint;
in vec3 v_rel;
in vec3 v_shadow;
uniform sampler2DArray u_albedo;
uniform sampler2DArray u_items;
uniform sampler2DShadow u_shadowMap;
uniform vec4 u_light;
uniform float u_fogOn;
uniform float u_shadowsOn;
uniform float u_glint;
layout(location=0) out vec4 o_col;
layout(location=1) out vec4 o_nrm;
float shadowAt(vec3 sp) {
  float df = length(sp.xy) * 0.85 + 0.15;
  vec2 d = sp.xy / df;
  if (max(abs(d.x), abs(d.y)) > 0.995 || abs(sp.z) > 0.995) return 1.0;
  return texture(u_shadowMap, vec3(d * 0.5 + 0.5, sp.z * 0.5 + 0.5 - 0.0005));
}
void main() {
  vec4 t = v_tint.a > 0.5 ? texture(u_items, vec3(v_uvl.xy, v_uvl.z)) : texture(u_albedo, v_uvl);
  if (t.a < 0.4) discard;
  vec3 albedo = t.rgb * pow(v_tint.rgb, vec3(2.2));
  vec3 N = normalize(v_nrm);
  float sky = u_light.x, blk = max(u_light.y, handLightAt(v_rel, N));
  float NdotL = max(dot(N, u_lightDir), 0.0);
  float sh = u_shadowsOn > 0.5 ? shadowAt(v_shadow) : 1.0;
  sh *= smoothstep(0.35, 0.85, sky);
  vec3 amb = mix(u_ambDown, u_ambUp, N.y * 0.5 + 0.5) * sky * sky;
  float bl = blk * blk * blk * 0.6 + blk * blk * 0.6;
  vec3 col = albedo * (u_lightColor * NdotL * sh + amb + u_blockColor * bl * 2.2 + vec3(0.02));
  col += albedo * u_light.w;
  col = mix(col, vec3(1.4), clamp(u_light.z, 0.0, 1.0)); // white flash (primed explosives)
  if (u_glint > 0.0) col += vec3(0.5, 0.3, 1.0) * u_glint * (0.5 + 0.5 * sin(u_time * 3.0 + v_uvl.x * 12.0 + v_uvl.y * 9.0));
  float dist = length(v_rel);
  if (u_fogOn > 0.5) col = applyFog(col, v_rel, dist);
  o_col = vec4(col, 1.0);
  o_nrm = vec4(N * 0.5 + 0.5, 0.0);
}`;

const PART_VS = HEADER + `
layout(location=0) in vec2 a_corner;
layout(location=1) in vec4 i_pos;   // xyz camera-relative, size
layout(location=2) in vec4 i_col;   // premultiplied-ish rgba (a = opacity, 0 = additive)
layout(location=3) in vec4 i_tex;   // layer, u0, v0, uvSize (layer < 0: -1 puff, -2 dot, -3 square, -4 fire; then u0 is a random seed and uvSize 1 marks a big puff)
layout(location=4) in vec4 i_ext;   // emissive, rotation, light, unused
uniform mat4 u_viewProj;
uniform vec3 u_camRight;
uniform vec3 u_camUp;
out vec2 v_uv;
out vec4 v_col;
out vec4 v_tex;
out vec4 v_ext;
out vec3 v_rel;
void main() {
  float r = i_ext.y;
  vec2 c = a_corner - 0.5;
  vec2 rc = vec2(c.x * cos(r) - c.y * sin(r), c.x * sin(r) + c.y * cos(r));
  vec3 p = i_pos.xyz + (u_camRight * rc.x + u_camUp * rc.y) * i_pos.w;
  v_uv = a_corner; v_col = i_col; v_tex = i_tex; v_ext = i_ext; v_rel = p;
  gl_Position = u_viewProj * vec4(p, 1.0);
}`;

const PART_FS = HEADER + COMMON + `
in vec2 v_uv;
in vec4 v_col;
in vec4 v_tex;
in vec4 v_ext;
in vec3 v_rel;
uniform sampler2DArray u_albedo;
out vec4 o;
void main() {
  vec3 col; float a;
  float light = v_ext.z;
  if (v_tex.x >= 0.0) {
    vec4 t = texture(u_albedo, vec3(v_tex.yz + v_uv * v_tex.w, v_tex.x));
    if (t.a < 0.5) discard;
    col = t.rgb * v_col.rgb;
    vec3 L = u_lightColor * 0.6 * smoothstep(0.3, 0.9, light) + u_ambUp * light * light + vec3(0.02);
    col *= L + v_ext.x;
    a = 1.0;
  } else if (v_tex.x < -3.5 || (v_tex.x > -1.5 && v_ext.x <= 0.0 && v_tex.w > 0.5)) {
    // Fire (-4) and big puffs of smoke are made of chunky pixels that burn away from the edge inwards.
    // Fire starts yellow in the middle and cools through the colour it was given to a dull red.
    vec2 g = floor(v_uv * 9.0), q = (g + 0.5) / 9.0 - 0.5;
    float n = fract(sin(dot(g + floor(v_tex.y * 97.0), vec2(12.9898, 78.233))) * 43758.5453);
    bool fire = v_tex.x < -3.5;
    float near = smoothstep(0.6, 2.8, length(v_rel)); // thins out right in front of your eyes
    float k = v_col.a, heat = 1.0 - length(q) * 2.0 + (n - 0.5) * 0.42;
    if (fire) {
      float burn = heat - (1.0 - k) * 0.72;
      if (burn < 0.06) discard;
      vec3 c = mix(v_col.rgb * vec3(0.5, 0.16, 0.10), v_col.rgb, smoothstep(0.05, 0.38, burn));
      c = mix(c, mix(v_col.rgb, vec3(1.0, 0.90, 0.62), 0.75), smoothstep(0.42, 0.85, burn));
      o = vec4(c * v_ext.x * (0.5 + 0.5 * k), 0.92) * near; // (premultiplied)
      return;
    }
    if (heat < 0.1) discard;
    col = v_col.rgb * (0.82 + 0.36 * n) * ((u_lightColor * 0.5 + u_ambUp * 1.2) * max(light, 0.08) + vec3(0.02));
    a = k * smoothstep(0.1, 0.55, heat) * near;
  } else {
    float d = length(v_uv - 0.5) * 2.0;
    float shape = v_tex.x < -2.5 ? 1.0 : v_tex.x < -1.5 ? step(d, 1.0) : smoothstep(1.0, 0.2, d); // -3 square chip, -2 dot, -1 soft puff
    if (shape <= 0.01) discard;
    vec3 L = v_ext.x > 0.0 ? vec3(v_ext.x) : (u_lightColor * 0.5 + u_ambUp * 1.2) * max(light, 0.08) + vec3(0.02);
    col = v_col.rgb * L * shape;
    a = v_col.a * shape;
  }
  float dist = length(v_rel);
  if (v_ext.x <= 0.0) col = mix(col, applyFog(col, v_rel, dist), 1.0);
  bool add = v_ext.w > 0.5;
  o = vec4(col * (add ? 1.0 : a), add ? 0.0 : a);
}`;

// ------------------------------------------------------------------ geometry helpers
// Unit cube 0..1 with normals. The first 36 indices are the plain cube (used for shadows); the full list adds a strip
// along each edge and a triangle at each corner, so the vertex shader can pull the faces in (O) and round the box off.
function cubeGeometry() {
  const P = [], N = [], O = [], idx = [], at = new Map();
  const nrm = [], pos = []; // slightly inset copies, only used to get the triangle winding right
  for (let f = 0; f < 6; f++) {
    const ax = f >> 1, dir = f & 1 ? 1 : -1, n = [0, 0, 0]; n[ax] = dir;
    for (let c = 0; c < 8; c++) {
      const v = [c & 1, (c >> 1) & 1, (c >> 2) & 1];
      if (v[ax] !== (dir > 0 ? 1 : 0)) continue;
      const o = [0, 1, 2].map(k => k === ax ? 0 : v[k] ? -1 : 1);
      at.set(f * 8 + c, P.length / 3);
      P.push(...v); N.push(...n); O.push(...o); nrm.push(n); pos.push(v.map((q, k) => q + o[k] * 0.1));
    }
  }
  const tri = (a, b, c) => {
    const A = pos[a], B = pos[b], D = pos[c], u = B.map((q, k) => q - A[k]), w = D.map((q, k) => q - A[k]);
    const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const s = g.reduce((t, q, k) => t + q * (nrm[a][k] + nrm[b][k] + nrm[c][k]), 0);
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let f = 0; f < 6; f++) { const v = []; for (let c = 0; c < 8; c++) if (at.has(f * 8 + c)) v.push(at.get(f * 8 + c)); tri(v[0], v[1], v[3]); tri(v[0], v[3], v[2]); }
  for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) {
    const d = c ^ (1 << ax); if (d < c) continue;          // edge from corner c to d along ax, shared by one face on each other axis
    const [p, q] = [0, 1, 2].filter(k => k !== ax).map(k => k * 2 + ((c >> k) & 1));
    const a = at.get(p * 8 + c), b = at.get(p * 8 + d), e = at.get(q * 8 + c), g = at.get(q * 8 + d);
    tri(a, b, g); tri(a, g, e);
  }
  for (let c = 0; c < 8; c++) tri(...[0, 1, 2].map(k => at.get((k * 2 + ((c >> k) & 1)) * 8 + c)));
  return { P: new Float32Array(P), N: new Float32Array(N), O: new Float32Array(O), idx: new Uint16Array(idx) };
}

const DEFAULT_TINT = { [TINT.GRASS]: [0.52, 0.74, 0.34], [TINT.FOLIAGE]: [0.42, 0.64, 0.28], [TINT.BIRCH]: BIRCH_TINT, [TINT.PINE]: PINE_TINT, [TINT.WATER]: [0.3, 0.5, 0.9] };

export class EntityRenderer {
  constructor(renderer, iconFactory) {
    this.r = renderer;
    const gl = this.gl = renderer.gl;
    this.prog = {};
    this.icons = iconFactory;
    // cube
    const cube = cubeGeometry();
    this.boxVAO = gl.createVertexArray();
    gl.bindVertexArray(this.boxVAO);
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, cube.P, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, cube.N, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    const ob = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ob); gl.bufferData(gl.ARRAY_BUFFER, cube.O, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cube.idx, gl.STATIC_DRAW);
    this.boxIdx = cube.idx.length;
    this.instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    this.instCap = 4096;
    this.instData = new Float32Array(this.instCap * 32);
    gl.bufferData(gl.ARRAY_BUFFER, this.instData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 8; i++) {
      gl.enableVertexAttribArray(2 + i);
      gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 128, i * 16);
      gl.vertexAttribDivisor(2 + i, 1);
    }
    gl.bindVertexArray(null);
    this.instCount = 0;

    // player skins (64x64 each), painted on demand
    this.skinTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skinTex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.SRGB8_ALPHA8, 64, 64, SKINS);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.skinSlots = Array.from({ length: SKINS }, () => ({ data: null, used: -1 }));
    this.skinClock = 0;

    // item sprite array (16x16)
    this.itemLayer = [];
    const sprites = [];
    for (const it of ITEMS) if (it && iconFactory.sprites[it.id]) { this.itemLayer[it.id] = sprites.length; sprites.push(iconFactory.sprites[it.id]); }
    this.itemArray = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.itemArray);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.SRGB8_ALPHA8, 16, 16, Math.max(1, sprites.length));
    const all = new Uint8Array(16 * 16 * 4 * Math.max(1, sprites.length));
    sprites.forEach((d, i) => all.set(d, i * 1024));
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 16, 16, Math.max(1, sprites.length), gl.RGBA, gl.UNSIGNED_BYTE, all);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.spriteData = sprites;
    this.itemMeshes = new Map();

    // particles
    this.partVAO = gl.createVertexArray();
    gl.bindVertexArray(this.partVAO);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.partBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    this.partCap = 8192;
    this.partData = new Float32Array(this.partCap * 16);
    gl.bufferData(gl.ARRAY_BUFFER, this.partData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(1 + i);
      gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16);
      gl.vertexAttribDivisor(1 + i, 1);
    }
    gl.bindVertexArray(null);
    this.tmpM = mat4.create();
  }

  // which layer of the skin texture holds this look, uploading it over the one used longest ago if it is new
  skinLayer(look) {
    const data = skinData(look), S = this.skinSlots;
    let i = S.findIndex(q => q.data === data);
    if (i < 0) {
      i = 0; for (let k = 1; k < S.length; k++) if (S[k].used < S[i].used) i = k;
      S[i].data = data;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skinTex);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 64, 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(data.buffer));
    }
    S[i].used = ++this.skinClock;
    return i;
  }

  // ---------------- box instances ----------------
  beginBoxes() { this.instCount = 0; }
  // M: model matrix (camera-relative, maps unit cube), col [r,g,b], pat, col2, param, size [px], seed, light [sky, blk, hurt, emis]
  pushBox(M, col, pat, col2, param, sx, sy, sz, seed, light) {
    if (this.instCount >= this.instCap) {
      this.instCap *= 2;
      const nd = new Float32Array(this.instCap * 32); nd.set(this.instData); this.instData = nd;
      const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.instData.byteLength, gl.DYNAMIC_DRAW);
    }
    const o = this.instCount * 32, d = this.instData;
    d.set(M, o);
    d[o + 16] = col[0]; d[o + 17] = col[1]; d[o + 18] = col[2]; d[o + 19] = pat;
    d[o + 20] = col2[0]; d[o + 21] = col2[1]; d[o + 22] = col2[2]; d[o + 23] = param;
    d[o + 24] = sx; d[o + 25] = sy; d[o + 26] = sz; d[o + 27] = seed;
    d[o + 28] = light[0]; d[o + 29] = light[1]; d[o + 30] = light[2]; d[o + 31] = light[3];
    this.instCount++;
  }

  // the same for one box of a creature part: M is the part's matrix, and the box starts at (x, y, z) in it
  pushPart(M, x, y, z, b, param, seed, light, emis) {
    if (this.instCount >= this.instCap) { this.pushBox(M, b.c, b.p, b.c2, param, b.s[0], b.s[1], b.s[2], seed, light); this.instCount--; }
    const o = this.instCount++ * 32, d = this.instData, s = b.s, sx = s[0], sy = s[1], sz = s[2], c = b.c, c2 = b.c2;
    d[o] = M[0] * sx; d[o + 1] = M[1] * sx; d[o + 2] = M[2] * sx; d[o + 3] = 0;
    d[o + 4] = M[4] * sy; d[o + 5] = M[5] * sy; d[o + 6] = M[6] * sy; d[o + 7] = 0;
    d[o + 8] = M[8] * sz; d[o + 9] = M[9] * sz; d[o + 10] = M[10] * sz; d[o + 11] = 0;
    d[o + 12] = M[0] * x + M[4] * y + M[8] * z + M[12]; d[o + 13] = M[1] * x + M[5] * y + M[9] * z + M[13]; d[o + 14] = M[2] * x + M[6] * y + M[10] * z + M[14]; d[o + 15] = 1;
    d[o + 16] = c[0]; d[o + 17] = c[1]; d[o + 18] = c[2]; d[o + 19] = b.p;
    d[o + 20] = c2[0]; d[o + 21] = c2[1]; d[o + 22] = c2[2]; d[o + 23] = param;
    d[o + 24] = sx; d[o + 25] = sy; d[o + 26] = sz; d[o + 27] = seed;
    d[o + 28] = light[0]; d[o + 29] = light[1]; d[o + 30] = light[2]; d[o + 31] = emis;
  }

  drawBoxes(F, shadowPass = false) {
    if (!this.instCount) return;
    const gl = this.gl, r = this.r;
    const p = this.pBox;
    if (shadowPass) {
      gl.useProgram(p.program);
      gl.uniformMatrix4fv(p.u.u_shadowMat, false, r.shadowMat);
      gl.uniform1f(p.u.u_shadowPass, 1);
    } else {
      r.setCommon(p);
      gl.uniform1f(p.u.u_shadowPass, 0);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, r.shadowTex); gl.uniform1i(p.u.u_shadowMap, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, r.skyLUT); gl.uniform1i(p.u.u_skyLUT, 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, r.noise3D); gl.uniform1i(p.u.u_noise3D, 4);
    }
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skinTex); gl.uniform1i(p.u.u_skins, 5);
    gl.bindVertexArray(this.boxVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instData, 0, this.instCount * 32);
    gl.drawElementsInstanced(gl.TRIANGLES, shadowPass || r.lite ? 36 : this.boxIdx, gl.UNSIGNED_SHORT, 0, this.instCount);
    gl.bindVertexArray(null);
  }

  // shaders are built the first time they are needed, in the version the chosen graphics level uses
  _p(name, vs, fs) { const L = this.r.lite, k = name + (L ? '+' : ''); return this.prog[k] || (this.prog[k] = createProgram(this.gl, L ? lite(vs) : vs, L ? lite(fs) : fs, k)); }
  toBuild() { return [() => this.pBox, () => this.pItem, () => this.pPart]; }
  get pBox() { return this._p('box', BOX_VS, BOX_FS); }
  get pItem() { return this._p('item', ITEM_VS, ITEM_FS); }
  get pPart() { return this._p('particle', PART_VS, PART_FS); }

  // ---------------- item models ----------------
  itemMesh(id) {
    let m = this.itemMeshes.get(id);
    if (m) return m;
    const it = ITEMS[id];
    const verts = []; // pos3 nrm3 uvl3 tint4
    const push = (p, n, uv, layer, tint, isItem) => verts.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], layer, tint[0], tint[1], tint[2], isItem ? 1 : 0);
    const quad = (pts, n, uvs, layer, tint, isItem) => { for (const k of [0, 1, 2, 0, 2, 3]) push(pts[k], n, uvs[k], layer, tint, isItem); };
    let isBlockCube = false;
    if (it.block >= 0 && !it.flatIcon) {
      isBlockCube = true;
      const b = BLOCKS[it.block];
      const tint = b.tint ? DEFAULT_TINT[b.tint] : [1, 1, 1];
      let h = 1;
      if (b.shape === SHAPE.SLAB) h = 0.5; else if (b.shape === SHAPE.SNOW_LAYER) h = 0.125; else if (b.shape === SHAPE.FARMLAND || b.shape === SHAPE.PATH) h = 15 / 16;
      const faces = [
        [[[1, 0, 1], [1, 0, 0], [1, h, 0], [1, h, 1]], [1, 0, 0]],
        [[[0, 0, 0], [0, 0, 1], [0, h, 1], [0, h, 0]], [-1, 0, 0]],
        [[[0, h, 1], [1, h, 1], [1, h, 0], [0, h, 0]], [0, 1, 0]],
        [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, -1, 0]],
        [[[0, 0, 1], [1, 0, 1], [1, h, 1], [0, h, 1]], [0, 0, 1]],
        [[[1, 0, 0], [0, 0, 0], [0, h, 0], [1, h, 0]], [0, 0, -1]],
      ];
      // furniture/stairs: one textured box per model part, otherwise a (possibly short) cube
      const parts = b.shape === SHAPE.MODEL ? b.modelBoxes
        : b.shape === SHAPE.STAIRS ? [{ lo: [0, 0, 0], hi: [1, 0.5, 1], tex: -1 }, { lo: [0, 0.5, 0], hi: [1, 1, 0.5], tex: -1 }]
        : [{ lo: [0, 0, 0], hi: [1, h, 1], tex: -1 }];
      const yOff = b.shape === SHAPE.MODEL || b.shape === SHAPE.STAIRS ? 0.5 : h / 2;
      for (const part of parts) {
        const [x0, y0, z0] = part.lo, [x1, y1, z1] = part.hi;
        const pf = [
          [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[1 - z1, 1 - y0], [1 - z0, 1 - y0], [1 - z0, 1 - y1], [1 - z1, 1 - y1]]],
          [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0, 1 - y0], [z1, 1 - y0], [z1, 1 - y1], [z0, 1 - y1]]],
          [[[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]],
          [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]],
          [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0, 1 - y0], [x1, 1 - y0], [x1, 1 - y1], [x0, 1 - y1]]],
          [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[1 - x1, 1 - y0], [1 - x0, 1 - y0], [1 - x0, 1 - y1], [1 - x1, 1 - y1]]],
        ];
        pf.forEach(([pts, n, uvs], f) => {
          let layer = part.tex >= 0 ? part.tex : BLOCK_FACE_TEX[b.id * 6 + f];
          if (f === 4 && BLOCK_FRONT_TEX[b.id] >= 0 && part.tex < 0) layer = BLOCK_FRONT_TEX[b.id];
          const tt = b.name === 'grass' && f !== 2 ? [1, 1, 1] : tint;
          quad(pts.map(p => [p[0] - 0.5, p[1] - yOff, p[2] - 0.5]), n, uvs, layer, tt, false);
        });
      }
      void faces;
    } else {
      // extruded sprite
      let w, data, layer, isItem, tint = [1, 1, 1];
      if (it.block >= 0) {
        const b = BLOCKS[it.block];
        layer = BLOCK_FACE_TEX[b.id * 6];
        if (b.shape === SHAPE.DOOR) layer = texLayer('door_bottom');
        w = TS; isItem = false;
        data = this.r.texData.albedo.subarray(layer * TS * TS * 4, (layer + 1) * TS * TS * 4);
        if (b.tint) tint = DEFAULT_TINT[b.tint];
      } else {
        layer = this.itemLayer[id];
        w = 16; isItem = true;
        data = this.spriteData[layer];
      }
      const px = 1 / w, depth = 1 / 16;
      const z0 = -depth / 2, z1 = depth / 2;
      const P = (x, y, z) => [x - 0.5, 0.5 - y, z];
      quad([P(0, 1, z1), P(1, 1, z1), P(1, 0, z1), P(0, 0, z1)], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]], layer, tint, isItem);
      quad([P(1, 1, z0), P(0, 1, z0), P(0, 0, z0), P(1, 0, z0)], [0, 0, -1], [[1, 1], [0, 1], [0, 0], [1, 0]], layer, tint, isItem);
      const op = (x, y) => x >= 0 && y >= 0 && x < w && y < w && data[(y * w + x) * 4 + 3] > 100;
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        if (!op(x, y)) continue;
        const u = (x + 0.5) / w, v = (y + 0.5) / w;
        const uv4 = [[u, v], [u, v], [u, v], [u, v]];
        const X0 = x * px, X1 = (x + 1) * px, Y0 = y * px, Y1 = (y + 1) * px;
        if (!op(x - 1, y)) quad([P(X0, Y1, z0), P(X0, Y1, z1), P(X0, Y0, z1), P(X0, Y0, z0)], [-1, 0, 0], uv4, layer, tint, isItem);
        if (!op(x + 1, y)) quad([P(X1, Y1, z1), P(X1, Y1, z0), P(X1, Y0, z0), P(X1, Y0, z1)], [1, 0, 0], uv4, layer, tint, isItem);
        if (!op(x, y - 1)) quad([P(X0, Y0, z1), P(X1, Y0, z1), P(X1, Y0, z0), P(X0, Y0, z0)], [0, 1, 0], uv4, layer, tint, isItem);
        if (!op(x, y + 1)) quad([P(X0, Y1, z0), P(X1, Y1, z0), P(X1, Y1, z1), P(X0, Y1, z1)], [0, -1, 0], uv4, layer, tint, isItem);
      }
    }
    const gl = this.gl;
    const arr = new Float32Array(verts);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 52, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 52, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 52, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 52, 36);
    gl.bindVertexArray(null);
    m = { vao, count: arr.length / 13, cube: isBlockCube };
    this.itemMeshes.set(id, m);
    return m;
  }

  beginItems(F, opts = {}) {
    const gl = this.gl, r = this.r, p = this.pItem;
    r.setCommon(p);
    if (opts.viewProj) gl.uniformMatrix4fv(p.u.u_viewProj, false, opts.viewProj);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, r.albedoArray); gl.uniform1i(p.u.u_albedo, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.itemArray); gl.uniform1i(p.u.u_items, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, r.shadowTex); gl.uniform1i(p.u.u_shadowMap, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, r.skyLUT); gl.uniform1i(p.u.u_skyLUT, 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, r.noise3D); gl.uniform1i(p.u.u_noise3D, 4);
    gl.uniform1f(p.u.u_fogOn, opts.noFog ? 0 : 1);
    if (opts.noShadow) gl.uniform1f(p.u.u_shadowsOn, 0);
  }

  drawItem(id, M, light, glint = 0) {
    const gl = this.gl, p = this.pItem;
    const m = this.itemMesh(id);
    gl.uniformMatrix4fv(p.u.u_model, false, M);
    gl.uniform4fv(p.u.u_light, light);
    gl.uniform1f(p.u.u_glint, glint);
    gl.bindVertexArray(m.vao);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  // ---------------- particles ----------------
  drawParticles(F, list) {
    if (!list.length) return;
    const gl = this.gl, r = this.r, p = this.pPart;
    const cam = F.camPos;
    let n = Math.min(list.length, this.partCap);
    // sort back to front
    const arr = list.slice(0, n);
    for (const q of arr) q._d = (q.x - cam[0]) ** 2 + (q.y - cam[1]) ** 2 + (q.z - cam[2]) ** 2;
    arr.sort((a, b) => b._d - a._d);
    const d = this.partData;
    for (let i = 0; i < n; i++) {
      const q = arr[i], o = i * 16;
      d[o] = q.x - cam[0]; d[o + 1] = q.y - cam[1]; d[o + 2] = q.z - cam[2]; d[o + 3] = q.size;
      d[o + 4] = q.r; d[o + 5] = q.g; d[o + 6] = q.b; d[o + 7] = q.a;
      d[o + 8] = q.layer; d[o + 9] = q.layer < 0 ? q.seed || (q.seed = Math.random()) : q.u0 || 0; d[o + 10] = q.v0 || 0; d[o + 11] = q.layer < 0 ? (q.size0 || q.size) > 0.14 ? 1 : 0 : q.uvs || 0.2;
      d[o + 12] = q.emis || 0; d[o + 13] = q.rot || 0; d[o + 14] = q.light ?? 1; d[o + 15] = q.add ? 1 : 0;
    }
    r.setCommon(p);
    const v = r.view;
    gl.uniform3f(p.u.u_camRight, v[0], v[4], v[8]);
    gl.uniform3f(p.u.u_camUp, v[1], v[5], v[9]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, r.albedoArray); gl.uniform1i(p.u.u_albedo, 0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, r.skyLUT); gl.uniform1i(p.u.u_skyLUT, 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, r.noise3D); gl.uniform1i(p.u.u_noise3D, 4);
    gl.bindVertexArray(this.partVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(null);
  }
}
