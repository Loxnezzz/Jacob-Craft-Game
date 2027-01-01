// Large boss models (pixel units). Parts may carry a static `rest` rotation [rx, ry, rz].
import { box, part, PAT } from './models.js';

function finalize(m) {
  const idx = {};
  m.parts.forEach((p, i) => { idx[p.name] = i; });
  for (const p of m.parts) p.pi = p.parent ? idx[p.parent] : -1;
  m.index = idx;
  return m;
}

// ------------------------------------------------------------------ Woolly Mammoth
const FUR = '#7c5436', FUR2 = '#452b1a', FURD = '#5e3c26', FURL = '#96683f', IVORY = '#efe8d6';
const uneven = (i) => ((i * 7 + 3) % 5) / 4;
// shaggy hair: a row of hanging locks along one flank (x fixed), or across the chest and rump (z fixed)
function locks(x, z0, n, w, top, len, shift = 0) {
  return Array.from({ length: n }, (_, i) => { const L = len * (0.62 + 0.38 * uneven(i + shift * 2)); return box([x, top - L + 4, z0 + i * w + shift * 2], [1.4, L, w - 0.5], i + shift & 1 ? FUR : FURD, PAT.hair, i % 3 === 1 ? FURL : FUR2); });
}
function skirt(z, n, w, top, len) {
  return Array.from({ length: n }, (_, i) => { const L = len * (0.6 + 0.4 * uneven(i + 1)); return box([-n * w / 2 + i * w, top - L + 6, z], [w - 0.5, L, 2], i & 1 ? FUR : FURD, PAT.hair, i % 3 === 1 ? FURL : FUR2); });
}
const toes = [-5, 0, 5].map(x => box([x - 1.8, -34, -9], [3.6, 3.4, 2], '#d8c8a8', PAT.noise, '#a89878'));
export const MAMMOTH = finalize({
  anim: 'mammoth', height: 78,
  parts: [
    part('body', null, [0, 50, 0], [
      box([-21, -17, -32], [42, 36, 64], FUR, PAT.fur, FUR2),
      box([-23, -22, -29], [46, 10, 58], FURD, PAT.fur, FUR2),
      box([-15, 16, -30], [30, 9, 32], FUR, PAT.fur, FUR2),
      box([-11, 24, -27], [22, 5, 20], FURD, PAT.fur, FUR2), box([-17, 17, 2], [34, 4, 26], FURD, PAT.fur, FUR2),
      ...locks(-22.6, -29, 9, 6.5, -12, 20), ...locks(21.2, -29, 9, 6.5, -12, 20), ...locks(-22, -29, 9, 6.5, 2, 12, 1), ...locks(20.6, -29, 9, 6.5, 2, 12, 1),
      ...skirt(-33.4, 7, 6, -10, 20), ...skirt(31.4, 7, 6, -10, 18),
    ]),
    part('legFL', null, [-12, 34, -21], [box([-7, -34, -7], [14, 34, 14], FURD, PAT.fur, FUR2), box([-7.5, -34, -7.5], [15, 5, 15], '#3a281c', PAT.noise), ...toes, box([-8, -18, -8], [16, 14, 16], FUR, PAT.fur, FUR2), ...[0, 1, 2, 3].flatMap(i => [box([-8.3 + i * 4.2, -20 - uneven(i) * 6, -8.5], [3.8, 10 + uneven(i) * 6, 1], i & 1 ? FURD : FUR, PAT.hair, FURL), box([-8.3 + i * 4.2, -20 - uneven(i + 2) * 6, 7.5], [3.8, 10 + uneven(i + 2) * 6, 1], i & 1 ? FUR : FURD, PAT.hair, FURL)])]),
    part('legFR', null, [12, 34, -21], [box([-7, -34, -7], [14, 34, 14], FURD, PAT.fur, FUR2), box([-7.5, -34, -7.5], [15, 5, 15], '#3a281c', PAT.noise), ...toes, box([-8, -18, -8], [16, 14, 16], FUR, PAT.fur, FUR2), ...[0, 1, 2, 3].flatMap(i => [box([-8.3 + i * 4.2, -20 - uneven(i) * 6, -8.5], [3.8, 10 + uneven(i) * 6, 1], i & 1 ? FURD : FUR, PAT.hair, FURL), box([-8.3 + i * 4.2, -20 - uneven(i + 2) * 6, 7.5], [3.8, 10 + uneven(i + 2) * 6, 1], i & 1 ? FUR : FURD, PAT.hair, FURL)])]),
    part('legBL', null, [-12, 34, 22], [box([-7, -34, -7], [14, 34, 14], FURD, PAT.fur, FUR2), box([-7.5, -34, -7.5], [15, 5, 15], '#3a281c', PAT.noise), ...toes, box([-8, -18, -8], [16, 14, 16], FUR, PAT.fur, FUR2), ...[0, 1, 2, 3].flatMap(i => [box([-8.3 + i * 4.2, -20 - uneven(i) * 6, -8.5], [3.8, 10 + uneven(i) * 6, 1], i & 1 ? FURD : FUR, PAT.hair, FURL), box([-8.3 + i * 4.2, -20 - uneven(i + 2) * 6, 7.5], [3.8, 10 + uneven(i + 2) * 6, 1], i & 1 ? FUR : FURD, PAT.hair, FURL)])]),
    part('legBR', null, [12, 34, 22], [box([-7, -34, -7], [14, 34, 14], FURD, PAT.fur, FUR2), box([-7.5, -34, -7.5], [15, 5, 15], '#3a281c', PAT.noise), ...toes, box([-8, -18, -8], [16, 14, 16], FUR, PAT.fur, FUR2), ...[0, 1, 2, 3].flatMap(i => [box([-8.3 + i * 4.2, -20 - uneven(i) * 6, -8.5], [3.8, 10 + uneven(i) * 6, 1], i & 1 ? FURD : FUR, PAT.hair, FURL), box([-8.3 + i * 4.2, -20 - uneven(i + 2) * 6, 7.5], [3.8, 10 + uneven(i + 2) * 6, 1], i & 1 ? FUR : FURD, PAT.hair, FURL)])]),
    part('head', 'body', [0, 62, -31], [
      box([-14, -15, -22], [28, 30, 23], FUR, PAT.fur, FUR2),
      box([-12, 12, -18], [24, 10, 20], FURD, PAT.fur, FUR2),
      box([-9, 21, -15], [18, 5, 14], FUR, PAT.hair, FURL), box([-5, 25, -12], [10, 4, 9], FURD, PAT.hair, FURL), box([-8, -6, -25], [16, 20, 4], FUR, PAT.fur, FUR2),
      ...[-1, 1].flatMap(s => [
        box([s * 14.2 - 0.3, 1.4, -18.5], [0.6, 4.6, 4.6], '#c8741e', PAT.eye, FURD, s * 2), box([s * 14.3 - 0.9, 5.8, -19.5], [1.8, 2.2, 6.6], FURD, PAT.fur, FUR2),
        box([s < 0 ? -18.5 : 14, -8, -9], [4.5, 18, 13], FURD, PAT.fur, FUR2), box([s < 0 ? -19 : 18.4, -5, -6.5], [0.6, 12, 8], '#a87860', PAT.skin), box([s < 0 ? -18 : 15, -13, -7], [3, 6, 9], FUR, PAT.hair, FURL)]),
      ...[-10, -5.5, 5.5, 10].map((x, i) => box([x - 2, -24 - uneven(i) * 6, -20], [4, 12 + uneven(i) * 6, 3], i & 1 ? FUR : FURD, PAT.hair, FURL)),
      ...[-9, -4.5, 0, 4.5, 9].map((x, i) => box([x - 2.1, 9 - uneven(i) * 5, -23.4], [4.2, 10 + uneven(i) * 5, 1.6], i & 1 ? FURL : FUR, PAT.hair, FUR2)),
    ]),
    part('trunk1', 'head', [0, 51, -52], [box([-4.5, -15, -4.5], [9, 16, 9], FURD, PAT.fur, FUR2)], { rest: [0.15, 0, 0] }),
    part('trunk2', 'trunk1', [0, 36, -52], [box([-4, -13, -4], [8, 14, 8], FURD, PAT.fur, FUR2)], { rest: [0.2, 0, 0] }),
    part('trunk3', 'trunk2', [0, 23, -52], [box([-3.5, -11, -3.5], [7, 12, 7], FURD, PAT.fur, FUR2), box([-4, -12, -4], [8, 2.5, 8], '#2a1e16')], { rest: [-0.35, 0, 0] }),
    part('tuskL', 'head', [-9, 49, -48], [box([-2.25, -2.25, -16], [4.5, 4.5, 17], IVORY, PAT.noise, '#d8d0bc')], { rest: [-0.55, 0.12, 0] }),
    part('tuskL2', 'tuskL', [-9, 49, -64], [box([-2, -2, -14], [4, 4, 15], IVORY, PAT.noise, '#d8d0bc')], { rest: [0.85, 0.1, 0] }),
    part('tuskL3', 'tuskL2', [-9, 49, -78], [box([-1.5, -1.5, -10], [3, 3, 11], '#f4eee0', PAT.noise)], { rest: [0.7, 0.15, 0] }),
    part('tuskR', 'head', [9, 49, -48], [box([-2.25, -2.25, -16], [4.5, 4.5, 17], IVORY, PAT.noise, '#d8d0bc')], { rest: [-0.55, -0.12, 0] }),
    part('tuskR2', 'tuskR', [9, 49, -64], [box([-2, -2, -14], [4, 4, 15], IVORY, PAT.noise, '#d8d0bc')], { rest: [0.85, -0.1, 0] }),
    part('tuskR3', 'tuskR2', [9, 49, -78], [box([-1.5, -1.5, -10], [3, 3, 11], '#f4eee0', PAT.noise)], { rest: [0.7, -0.15, 0] }),
    part('tail', 'body', [0, 58, 32], [box([-1.5, -14, -1], [3, 14, 3], FURD, PAT.fur, FUR2), box([-2.5, -18, -1.5], [5, 5, 4], FUR2, PAT.fur)], { rest: [0.2, 0, 0] }),
  ],
});

// ------------------------------------------------------------------ Ancient Forest Warden
const BARK = '#4e3a24', BARK2 = '#33261a', MOSS = '#3e6a22', MOSS2 = '#5a8a2a', BONE = '#d8ccb4';
function antler(side) {
  const s = side;
  return [
    part('antA' + s, 'head', [s * 7, 88, -30], [box([-2, 0, -2], [4, 18, 4], BARK, PAT.bark, BARK2)], { rest: [0.2, 0, -s * 0.5] }),
    part('antB' + s, 'antA' + s, [s * 7, 106, -30], [box([-1.5, 0, -1.5], [3, 14, 3], BARK, PAT.bark, BARK2), box([-6, 10, -6], [12, 8, 12], MOSS, PAT.moss, MOSS2), box([-1, 6, -1], [2, 2, 2], '#60f0ff', PAT.glow)], { rest: [0, 0, s * 0.6] }),
    part('antC' + s, 'antA' + s, [s * 7, 98, -30], [box([-1.5, 0, -1.5], [3, 12, 3], BARK, PAT.bark, BARK2), box([-5, 9, -5], [10, 7, 10], MOSS2, PAT.moss, MOSS)], { rest: [-0.7, 0, -s * 0.5] }),
    part('antD' + s, 'antB' + s, [s * 7, 118, -30], [box([-1.2, 0, -1.2], [2.4, 10, 2.4], BARK, PAT.bark, BARK2), box([-4.5, 8, -4.5], [9, 6, 9], MOSS, PAT.moss, MOSS2)], { rest: [0.5, 0, s * 0.3] }),
  ];
}
export const WARDEN = finalize({
  anim: 'warden', height: 120,
  parts: [
    part('body', null, [0, 56, 0], [
      box([-19, -18, -28], [38, 38, 56], BARK, PAT.bark, BARK2),
      box([-20, 12, -26], [40, 10, 46], MOSS, PAT.moss, MOSS2),
      box([-8, 22, -18], [8, 8, 8], '#2e5a1e', PAT.moss, MOSS2), box([6, 22, -4], [9, 9, 9], '#2e5a1e', PAT.moss, MOSS2), box([-12, 22, 8], [7, 7, 7], '#2e5a1e', PAT.moss, MOSS2),
      box([-2, 30, -15], [2, 4, 2], '#60f0ff', PAT.glow), box([9, 31, -1], [2, 3, 2], '#60f0ff', PAT.glow), box([-10, 29, 10], [2, 3, 2], '#60f0ff', PAT.glow),
      box([-7, -6, -28.6], [14, 16, 1], '#9aff6a', PAT.glow),
      box([-19.5, -18, -20], [1, 20, 30], BARK2, PAT.bark, BARK),
      box([18.5, -18, -20], [1, 20, 30], BARK2, PAT.bark, BARK),
    ]),
    part('legFL', null, [-13, 38, -18], [box([-8, -38, -8], [16, 38, 16], BARK, PAT.bark, BARK2), box([-11, -38, -12], [5, 4, 8], BARK2, PAT.bark), box([6, -38, -12], [5, 4, 8], BARK2, PAT.bark), box([-3, -38, -14], [6, 4, 8], BARK2, PAT.bark)]),
    part('legFR', null, [13, 38, -18], [box([-8, -38, -8], [16, 38, 16], BARK, PAT.bark, BARK2), box([-11, -38, -12], [5, 4, 8], BARK2, PAT.bark), box([6, -38, -12], [5, 4, 8], BARK2, PAT.bark), box([-3, -38, -14], [6, 4, 8], BARK2, PAT.bark)]),
    part('legBL', null, [-13, 34, 20], [box([-7, -34, -7], [14, 34, 14], BARK, PAT.bark, BARK2), box([-9, -34, -10], [18, 4, 6], BARK2, PAT.bark)]),
    part('legBR', null, [13, 34, 20], [box([-7, -34, -7], [14, 34, 14], BARK, PAT.bark, BARK2), box([-9, -34, -10], [18, 4, 6], BARK2, PAT.bark)]),
    part('head', 'body', [0, 70, -28], [
      box([-11, -10, -24], [22, 22, 24], BARK, PAT.bark, BARK2),
      box([-9, -14, -32], [18, 14, 12], BONE, PAT.rock, '#a89a80'),
      box([-9.5, 2, -24.4], [5, 3, 0.6], '#9aff6a', PAT.glow), box([4.5, 2, -24.4], [5, 3, 0.6], '#9aff6a', PAT.glow),
      box([-12, 6, -20], [24, 8, 18], MOSS, PAT.moss, MOSS2),
    ]),
  ].concat(antler(-1), antler(1)),
});

// ------------------------------------------------------------------ Desert Titan
const SAND = '#d2b07a', SAND2 = '#a88a58', GOLD = '#e0b040', LAPIS = '#2a4aa0';
export const TITAN = finalize({
  anim: 'titan', height: 140,
  parts: [
    part('legL', null, [-14, 46, 0], [box([-9, -46, -9], [18, 46, 18], SAND, PAT.rock, SAND2), box([-11, -46, -13], [22, 8, 24], SAND2, PAT.rock, SAND)]),
    part('legR', null, [14, 46, 0], [box([-9, -46, -9], [18, 46, 18], SAND, PAT.rock, SAND2), box([-11, -46, -13], [22, 8, 24], SAND2, PAT.rock, SAND)]),
    part('body', null, [0, 46, 0], [
      box([-26, 0, -13], [52, 44, 26], SAND, PAT.rock, SAND2),
      box([-28, 34, -15], [56, 12, 30], SAND2, PAT.rock, SAND),
      box([-20, 10, -13.6], [40, 3, 1], '#ffb030', PAT.glow), box([-3, 14, -13.6], [6, 18, 1], '#ffb030', PAT.glow), box([-14, 24, -13.6], [28, 3, 1], '#ffb030', PAT.glow),
      box([-27, -2, -14], [54, 6, 28], GOLD, PAT.metal),
    ]),
    part('armL', 'body', [-34, 86, 0], [box([-8, -44, -8], [16, 46, 16], SAND, PAT.rock, SAND2), box([-11, -60, -11], [22, 18, 22], SAND2, PAT.rock, SAND), box([-9, -12, -9], [18, 6, 18], GOLD, PAT.metal)]),
    part('armR', 'body', [34, 86, 0], [box([-8, -44, -8], [16, 46, 16], SAND, PAT.rock, SAND2), box([-11, -60, -11], [22, 18, 22], SAND2, PAT.rock, SAND), box([-9, -12, -9], [18, 6, 18], GOLD, PAT.metal)]),
    part('head', 'body', [0, 90, -2], [
      box([-15, 0, -16], [30, 30, 28], SAND, PAT.rock, SAND2),
      box([-21, -6, -8], [42, 34, 22], LAPIS, PAT.stripes, GOLD, 3),
      box([-16, 28, -12], [32, 8, 20], LAPIS, PAT.stripes, GOLD, 3),
      box([-10, 12, -16.6], [7, 4, 1], '#ffa020', PAT.glow), box([3, 12, -16.6], [7, 4, 1], '#ffa020', PAT.glow),
      box([-6, 2, -18], [12, 6, 3], SAND2, PAT.rock),
      box([-4, -6, -14], [8, 8, 10], GOLD, PAT.metal),
    ]),
  ],
});

// ------------------------------------------------------------------ Frost Wyrm (head + segments rendered along a path)
const ICE = '#a8c8f0', ICE2 = '#e8f4ff', ICED = '#7aa0d8';
export const WYRM_HEAD = finalize({
  anim: 'none', height: 20,
  parts: [
    part('head', null, [0, 0, 0], [
      box([-9, -7, -14], [18, 14, 26], ICE, PAT.scales, ICE2),
      box([-7, -11, -28], [14, 6, 18], ICED, PAT.scales, ICE2),
      box([-8, -2, -30], [16, 8, 18], ICE, PAT.ice, ICE2),
      box([-9.2, 1, -10], [0.4, 3, 4], '#60f0ff', PAT.glow), box([8.8, 1, -10], [0.4, 3, 4], '#60f0ff', PAT.glow),
      box([-6, -9, -29], [1, 3, 1], '#ffffff'), box([5, -9, -29], [1, 3, 1], '#ffffff'),
    ]),
    part('jaw', 'head', [0, -6, -12], [box([-7, -4, -16], [14, 4, 17], ICED, PAT.scales, ICE2)]),
    part('hornL', 'head', [-7, 6, 4], [box([-2, 0, 0], [4, 4, 18], ICE2, PAT.ice), box([-1.5, 2, 16], [3, 6, 3], ICE2, PAT.ice)], { rest: [0.5, -0.3, 0] }),
    part('hornR', 'head', [7, 6, 4], [box([-2, 0, 0], [4, 4, 18], ICE2, PAT.ice), box([-1.5, 2, 16], [3, 6, 3], ICE2, PAT.ice)], { rest: [0.5, 0.3, 0] }),
    part('crest', 'head', [0, 7, 0], [box([-1, 0, -6], [2, 8, 14], ICE2, PAT.glow)], { rest: [0.3, 0, 0] }),
  ],
});
export function wyrmSegment(i, n) {
  const t = i / n;
  const w = 16 - t * 10, h = 14 - t * 8;
  const boxes = [box([-w / 2, -h / 2, -9], [w, h, 18], ICE, PAT.scales, ICE2), box([-w / 2 + 1, -h / 2 - 0.5, -8], [w - 2, 1, 16], '#d8e8ff', PAT.ice)];
  if (i % 2 === 0) boxes.push(box([-1, h / 2, -4], [2, 6 - t * 3, 6], ICE2, PAT.ice));
  if (i === 2 || i === 4) { boxes.push(box([-w / 2 - 18, 0, -6], [18, 1.5, 14], '#c8e0ff', PAT.ice, ICE2)); boxes.push(box([w / 2, 0, -6], [18, 1.5, 14], '#c8e0ff', PAT.ice, ICE2)); }
  if (i === n - 1) boxes.push(box([-6, -1, 6], [12, 2, 12], ICE2, PAT.ice));
  return boxes;
}

// ------------------------------------------------------------------ Volcanic Behemoth
const ROCK = '#3a2c28', LAVA = '#ff6a1a', HORN = '#141010', CORE = '#ff5a10';
// a block of molten rock with cooled plates laid over every outer face; the gaps between them glow
function plated(x, y, z, w, h, l, cell, skip = '') {
  const out = [box([x, y, z], [w, h, l], CORE, PAT.noise, '#ffb040', 0, 1.5)];
  const grid = (A, B, put) => { const a = Math.max(1, Math.round(A / cell)), b = Math.max(1, Math.round(B / cell)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) put(i * A / a, j * B / b, A / a - 1.3, B / b - 1.3, 1.6 + ((i * 5 + j * 3) % 4) * 0.5, ['#3a2c28', '#2e2320', '#463631', '#332825'][(i * 3 + j * 5) % 4]); };
  const P = (o, s, c) => out.push(box(o, s, c, PAT.rock, '#1c1412'));
  grid(l, h, (a, b, A, B, t, c) => { P([x - t, y + b + 0.65, z + a + 0.65], [t + 0.4, B, A], c); P([x + w - 0.4, y + b + 0.65, z + a + 0.65], [t + 0.4, B, A], c); });
  if (!skip.includes('f')) grid(w, h, (a, b, A, B, t, c) => P([x + a + 0.65, y + b + 0.65, z - t], [A, B, t + 0.4], c));
  if (!skip.includes('b')) grid(w, h, (a, b, A, B, t, c) => P([x + a + 0.65, y + b + 0.65, z + l - 0.4], [A, B, t + 0.4], c));
  if (!skip.includes('t')) grid(w, l, (a, b, A, B, t, c) => P([x + a + 0.65, y + h - 0.4, z + b + 0.65], [A, t + 0.4, B], c));
  return out;
}
const spike = (x, y, z, s) => [box([x - 4 * s, y, z - 4 * s], [8 * s, 7 * s, 8 * s], '#2a201d', PAT.rock, '#141010'), box([x - 2.6 * s, y + 6 * s, z - 2.2 * s], [5.2 * s, 7 * s, 5.2 * s], '#1c1514', PAT.rock, '#0e0b0a'), box([x - 1.3 * s, y + 12.5 * s, z - 0.4 * s], [2.6 * s, 4 * s, 2.6 * s], '#ff9a3a', PAT.glow)];
export const BEHEMOTH = finalize({
  anim: 'behemoth', height: 150,
  parts: [
    part('body', null, [0, 72, 0], [
      ...plated(-29, -23, -31, 58, 48, 62, 15), ...plated(-33, 13, -33, 66, 18, 40, 13),
      ...spike(0, 32, -22, 1.3), ...spike(-1, 32, -3, 1.5), ...spike(1, 27, 13, 1.1), ...spike(0, 26, 25, 0.8), ...spike(-20, 31, -18, 0.9), ...spike(20, 31, -18, 0.9), ...spike(-18, 31, 0, 0.7), ...spike(18, 31, 0, 0.7),
      box([-8, -10, -33.6], [16, 18, 1], '#ffb030', PAT.glow), box([-10, -1.5, -34.4], [20, 2.4, 1.4], '#2e2320', PAT.rock, '#1c1412'), box([-1.4, -11, -34.4], [2.8, 20, 1.4], '#2e2320', PAT.rock, '#1c1412'),
    ], { rest: [-0.18, 0, 0] }),
    part('legFL', null, [-24, 58, -22], [...plated(-10.5, -50, -10.5, 21, 50, 21, 11, 't'), box([-13, -58, -15], [26, 10, 28], '#2a201d', PAT.rock, '#141010'), ...[-8, 0, 8].map(x => box([x - 2.6, -58, -19], [5.2, 6, 6], HORN, PAT.noise, '#3a2a24'))]),
    part('legFR', null, [24, 58, -22], [...plated(-10.5, -50, -10.5, 21, 50, 21, 11, 't'), box([-13, -58, -15], [26, 10, 28], '#2a201d', PAT.rock, '#141010'), ...[-8, 0, 8].map(x => box([x - 2.6, -58, -19], [5.2, 6, 6], HORN, PAT.noise, '#3a2a24'))]),
    part('legBL', null, [-22, 44, 24], [...plated(-9.5, -37, -9.5, 19, 37, 19, 10, 't'), box([-12, -44, -13], [24, 8, 24], '#2a201d', PAT.rock, '#141010'), ...[-7, 0, 7].map(x => box([x - 2.3, -44, -16.5], [4.6, 5, 5], HORN, PAT.noise, '#3a2a24'))]),
    part('legBR', null, [22, 44, 24], [...plated(-9.5, -37, -9.5, 19, 37, 19, 10, 't'), box([-12, -44, -13], [24, 8, 24], '#2a201d', PAT.rock, '#141010'), ...[-7, 0, 7].map(x => box([x - 2.3, -44, -16.5], [4.6, 5, 5], HORN, PAT.noise, '#3a2a24'))]),
    part('head', 'body', [0, 92, -34], [
      ...plated(-16.5, -13, -29, 33, 26, 31, 11, 'f'), box([-16.5, -5, -31.6], [33, 7, 4], ROCK, PAT.rock, '#1c1412'), box([-16.5, 7, -31.4], [33, 7, 4], '#463631', PAT.rock, '#1c1412'), box([-4, 1, -32.4], [8, 9, 5], '#2e2320', PAT.rock, '#1c1412'),
      box([-13, -12, -37], [26, 9, 12], '#332825', PAT.rock, '#1c1412'), box([-10, -7, -37.8], [5, 2.4, 1.2], '#ff8a2a', PAT.glow), box([5, -7, -37.8], [5, 2.4, 1.2], '#ff8a2a', PAT.glow),
      box([-12.5, -18, -35], [25, 6.4, 24], '#ff9a2a', PAT.glow), box([-15, -25, -36], [30, 8, 28], '#2a201d', PAT.rock, '#141010'),
      ...[-10.5, -6, 6, 10.5].map(x => box([x - 1.5, -18.5, -37], [3, 5.5, 3], '#e8dcc4', PAT.noise, '#b8a888')), ...[-12.4, 12.4].map(x => box([x - 1.6, -18, -36.6], [3.2, 9, 3.4], '#e8dcc4', PAT.noise, '#b8a888')),
      ...[-1, 1].flatMap(s => [box([s < 0 ? -13.5 : 4.5, 2.2, -31.9], [9, 4.6, 1.4], '#ffd040', PAT.glow), box([s < 0 ? -11 : 9, 2.2, -32.2], [2, 4.6, 1], '#2a0e04', PAT.flat), box([s < 0 ? -15 : 3.5, 6, -34.5], [11.5, 4.5, 7], '#2a201d', PAT.rock, '#141010')]),
    ]),
    part('hornL', 'head', [-15, 104, -46], [box([-4, -4, 0], [8, 8, 22], HORN, PAT.rock, '#3a2a24')], { rest: [0.6, -0.6, 0] }),
    part('hornL2', 'hornL', [-15, 104, -24], [box([-3, -3, 0], [6, 6, 20], HORN, PAT.rock, '#3a2a24'), box([-2, -2, 18], [4, 4, 6], '#ff8a2a', PAT.glow)], { rest: [-0.9, 0, 0] }),
    part('hornR', 'head', [15, 104, -46], [box([-4, -4, 0], [8, 8, 22], HORN, PAT.rock, '#3a2a24')], { rest: [0.6, 0.6, 0] }),
    part('hornR2', 'hornR', [15, 104, -24], [box([-3, -3, 0], [6, 6, 20], HORN, PAT.rock, '#3a2a24'), box([-2, -2, 18], [4, 4, 6], '#ff8a2a', PAT.glow)], { rest: [-0.9, 0, 0] }),
    part('tail', 'body', [0, 80, 32], [...plated(-5.5, -5.5, 0, 11, 11, 24, 8, 'f'), ...spike(0, 6.5, 6, 0.7), ...spike(0, 6.5, 17, 0.5), box([-8, -8, 23], [16, 16, 12], '#2a201d', PAT.rock, '#141010'), ...[-1, 1].map(s => box([s * 9 - 2, -2, 26], [4, 4, 6], HORN, PAT.noise))], { rest: [-0.4, 0, 0] }),
  ],
});

