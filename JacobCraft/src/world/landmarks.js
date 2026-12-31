// The big finds of newer worlds: castles, pirate ships, lighthouses, windmills, treehouses, jungle temples, igloos,
// bandit camps, stone circles, pagodas, mushroom cottages, oases, dungeons and floating islands.
// planLandmarks() decides where they go; LANDMARKS holds one builder for each. A builder runs once per chunk it touches,
// so it may only depend on the plan, never on what the chunk happens to contain.
import { B, BLOCKS } from './blocks.js';
import { BIOME } from './biomes.js';
import { SEA } from './constants.js';
import { RNG, hash2 } from '../core/noise.js';
import { SB } from './structureBuilder.js';

const { round, floor, abs, min, max, hypot } = Math;
const COLD = [BIOME.TUNDRA, BIOME.SNOWY_TAIGA, BIOME.ICE_SPIKES];
const PLACES = [
  { type: 'castle', chance: 0.45, tries: 30, r: 27, flat: [24, 12], in: [BIOME.PLAINS, BIOME.FOREST, BIOME.BIRCH_FOREST, BIOME.TAIGA, BIOME.MAPLE_WOODS, BIOME.FLOWER_MEADOW, BIOME.LAVENDER_FIELDS, BIOME.SNOWY_TAIGA, BIOME.TUNDRA] },
  { type: 'jungle_temple', chance: 0.75, tries: 8, r: 14, flat: [11, 8], in: [BIOME.JUNGLE] },
  { type: 'pagoda', chance: 0.85, tries: 8, r: 13, flat: [10, 6], in: [BIOME.CHERRY_GROVE, BIOME.MAPLE_WOODS] },
  { type: 'windmill', chance: 0.55, tries: 8, r: 12, flat: [9, 5], in: [BIOME.PLAINS, BIOME.LAVENDER_FIELDS, BIOME.FLOWER_MEADOW, BIOME.BIRCH_FOREST, BIOME.SAVANNA] },
  { type: 'treehouse', chance: 0.75, tries: 12, r: 11, flat: [7, 7], in: [BIOME.JUNGLE, BIOME.FOREST, BIOME.ANCIENT_FOREST, BIOME.SWAMP] },
  { type: 'igloo', chance: 0.8, tries: 8, r: 12, flat: [6, 4], in: COLD },
  { type: 'bandit_camp', chance: 0.5, tries: 8, r: 11, flat: [9, 5], in: [BIOME.PLAINS, BIOME.FOREST, BIOME.TAIGA, BIOME.SAVANNA, BIOME.BADLANDS, BIOME.BIRCH_FOREST, BIOME.MAPLE_WOODS, BIOME.DESERT] },
  { type: 'stone_circle', chance: 0.45, tries: 8, r: 11, flat: [9, 5], in: [BIOME.STARLIGHT_GROVE, BIOME.PLAINS, BIOME.FLOWER_MEADOW, BIOME.LAVENDER_FIELDS, BIOME.ANCIENT_FOREST] },
  { type: 'mushroom_cottage', chance: 0.9, tries: 10, r: 9, flat: [6, 5], in: [BIOME.MUSHROOM_GLADE, BIOME.SWAMP] },
  { type: 'oasis', chance: 0.7, tries: 8, r: 12, flat: [9, 5], in: [BIOME.DESERT] },
];

export function planLandmarks(gen, rx, rz, REGION, list, touching) {
  const r = new RNG(hash2(rx, rz, gen.seed ^ 0x6a09e6)), T = gen.terrain, col = (x, z) => T.column(x, z, {});
  const spot = (m) => [rx * REGION + m + r.irange(0, REGION - 2 * m), rz * REGION + m + r.irange(0, REGION - 2 * m)];
  const free = (s, pad = 6) => !list.some(q => q.type !== 'mineshaft' && q.type !== 'dungeon' && q.type !== 'brood_den' && touching(s.bbox, q.bbox, pad));
  const add = (type, x, y, z, R, more = {}) => { const s = Object.assign({ type, x, z, y, rot: r.irange(0, 3), seed: r.nextInt(), bbox: [x - R, z - R, x + R, z + R] }, more); if (!free(s)) return false; list.push(s); return true; };
  for (const P of PLACES) {
    const go = r.next() < P.chance;
    for (let t = 0; go && t < P.tries; t++) {
      const [x, z] = spot(P.r + 4), o = col(x, z);
      if (!P.in.includes(o.biome) || o.river || o.height <= SEA + 1 || o.height > SEA + 55) continue;
      const hs = [o.height], [R, tol] = P.flat;
      let ok = true;
      for (let k = 0; k < 16 && ok; k++) { const a = k / 8 * Math.PI, d = k < 8 ? R : R * 0.55, c = col(round(x + Math.cos(a) * d), round(z + Math.sin(a) * d)); if (c.river || c.height <= SEA) ok = false; hs.push(c.height); }
      hs.sort((a, b) => a - b);
      if (!ok || hs[16] - hs[0] > tol) continue;
      if (add(P.type, x, hs[9] + 1, z, P.r, { biome: o.biome })) break;
    }
  }
  // a pirate ship riding at anchor in open water
  if (r.next() < 0.5) for (let t = 0; t < 12; t++) {
    const [x, z] = spot(26);
    if ([[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18]].every(([a, b]) => col(x + a, z + b).height < SEA - 7) && add('pirate_ship', x, SEA, z, 24)) break;
  }
  // a lighthouse where land meets deep water
  if (r.next() < 0.6) for (let t = 0; t < 24; t++) {
    const [x, z] = spot(14), o = col(x, z);
    if (o.river || o.height <= SEA || o.height > SEA + 9 || o.biome === BIOME.VOLCANIC) continue;
    if (![[22, 0], [-22, 0], [0, 22], [0, -22]].some(([a, b]) => col(x + a, z + b).height < SEA - 5)) continue;
    if ([[5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => { const h = col(x + a, z + b).height; return h < SEA - 1 || abs(h - o.height) > 5; })) continue;
    if (add('lighthouse', x, o.height + 1, z, 11)) break;
  }
  // an island in the sky
  if (r.next() < 0.22) for (let t = 0; t < 6; t++) {
    const [x, z] = spot(20), o = col(x, z);
    if (o.height > SEA + 38 || o.height < SEA + 1) continue;
    if (add('sky_island', x, max(126, o.height + 50) + r.irange(0, 12), z, 17, { ground: o.height, biome: o.biome })) break;
  }
  // dungeons deep in the rock, found from the caves
  for (let i = 0; i < 5; i++) {
    const [x, z] = spot(20), o = col(x, z), top = o.height - 16, y = 12 + r.irange(0, 34);
    if (o.height > SEA && y < top) list.push({ type: 'dungeon', x, z, y, rot: r.irange(0, 3), seed: r.nextInt(), bbox: [x - 16, z - 16, x + 16, z + 16] });
  }
}

// ---------------------------------------------------------------- a builder that only ever visits its own chunk
class LB extends SB {
  constructor(gen, ctx, s, out) { super(ctx, s.x, s.y, s.z, s.rot); this.gen = gen; this.out = out; this.seed = s.seed; this.biome = s.biome; }
  get(x, y, z) { const [wx, wz] = this.w(x, z); return this.ctx.get(wx, this.oy + y, wz); }
  l(wx, wz) {
    switch (this.rot) {
      case 0: return [wx - this.ox, wz - this.oz];
      case 1: return [wz - this.oz, this.ox - wx];
      case 2: return [this.ox - wx, this.oz - wz];
      default: return [this.oz - wz, wx - this.ox];
    }
  }
  each(x0, z0, x1, z1, f) {
    const [ax, az] = this.w(x0, z0), [bx, bz] = this.w(x1, z1), c = this.ctx;
    for (let wz = max(c.z0, min(az, bz)); wz <= min(c.z0 + 15, max(az, bz)); wz++) for (let wx = max(c.x0, min(ax, bx)); wx <= min(c.x0 + 15, max(ax, bx)); wx++) { const [x, z] = this.l(wx, wz); f(x, z, wx, wz); }
  }
  h(wx, y, wz) { return (hash2(wx, wz, (this.seed ^ (y * 7919)) | 0) >>> 0) / 4294967296; }
  pick(pal, wx, y, wz) { if (typeof pal === 'number') return pal; let v = this.h(wx, y, wz); for (const [id, w] of pal) { if (v < w) return id; v -= w; } return pal[0][0]; }
  fill(x0, y0, z0, x1, y1, z1, pal, meta = 0) { this.each(x0, z0, x1, z1, (x, z, wx, wz) => { for (let y = y0; y <= y1; y++) { const id = this.pick(pal, wx, y, wz); this.ctx.force(wx, this.oy + y, wz, id, this.rotMeta(id, meta)); } }); }
  walls(x0, y0, z0, x1, y1, z1, pal) { this.fill(x0, y0, z0, x1, y1, z0, pal); this.fill(x0, y0, z1, x1, y1, z1, pal); this.fill(x0, y0, z0, x0, y1, z1, pal); this.fill(x1, y0, z0, x1, y1, z1, pal); }
  merlons(x0, z0, x1, z1, y, id) { this.each(x0, z0, x1, z1, (x, z) => { if ((x === x0 || x === x1 || z === z0 || z === z1) && ((x + z) & 1) === 0) this.set(x, y, z, id); }); }
  disc(cx, y, cz, R, pal, inner = -1) { const k = R + 1; this.each(floor(cx - k), floor(cz - k), Math.ceil(cx + k), Math.ceil(cz + k), (x, z, wx, wz) => { const d = hypot(x - cx, z - cz); if (d <= R + 0.35 && d > inner) this.set(x, y, z, this.pick(pal, wx, y, wz)); }); }
  tube(cx, y0, cz, R, y1, pal, keep = false) { for (let y = y0; y <= y1; y++) { if (!keep) this.disc(cx, y, cz, R - 1, 0); this.disc(cx, y, cz, R, pal, R - 0.65); } }
  cone(cx, y, cz, R, H, pal) { for (let i = 0; i <= H; i++) { const rr = R * (1 - i / H); this.disc(cx, y + i, cz, rr, pal, rr - 1.7); } }
  // ground: fill the hollows underneath, clear everything above
  level(x0, z0, x1, z1, H, base, round = 0) {
    const turf = topOf(this.biome);
    this.each(x0, z0, x1, z1, (x, z) => { if (round && hypot(x - (x0 + x1) / 2, z - (z0 + z1) / 2) > round) return; this.foundation(this.gen, x, z, x, z, base); for (let y = 0; y <= H; y++) this.set(x, y, z, 0); if (this.get(x, -1, z) === B.dirt || this.get(x, -1, z) === B.stone) this.set(x, -1, z, turf); });
  }
  chest(x, y, z, loot, meta = 0) { this.set(x, y, z, B.chest, meta); if (this.inChunk(x, z)) { const [wx, wz] = this.w(x, z); this.out.push({ type: 'chest', x: wx, y: this.oy + y, z: wz, loot }); } }
  who(kind, x, y, z, n = 1, more = {}) { if (this.inChunk(x, z)) { const [wx, wz] = this.w(x, z); this.out.push(Object.assign({ type: 'mobs', kind, x: wx, y: this.oy + y, z: wz, n }, more)); } }
  npc(role, x, y, z) { if (this.inChunk(x, z)) { const [wx, wz] = this.w(x, z); this.out.push({ type: 'npc', role, x: wx, y: this.oy + y, z: wz, seed: (this.seed ^ (x * 73 + z * 179)) >>> 0 }); } }
  post(x, y0, z, y1, id) { for (let y = y0; y <= y1; y++) this.set(x, y, z, id); }
}
const topOf = (biome) => biome === BIOME.DESERT ? B.sand : biome === BIOME.BADLANDS ? B.red_sand : COLD.includes(biome) ? B.snowy_grass : B.grass;

export const LANDMARKS = {
  // =============================================================== castle
  castle(b, s) {
    const W = [[B.stone_bricks, 0.78], [B.cracked_stone_bricks, 0.11], [B.mossy_stone_bricks, 0.11]], H = 9, turf = topOf(s.biome), banner = [B.wool_red, B.wool_blue, B.wool_purple, B.wool_green][(s.seed >>> 3) & 3];
    b.level(-25, -25, 25, 25, 24, B.cobblestone);
    b.fill(-25, -1, -25, 25, -1, 25, turf); b.fill(-25, -2, -25, 25, -2, 25, B.dirt);
    const path = [[B.stone_tiles, 0.4], [B.cobblestone, 0.25], [B.gravel, 0.2], [B.stone_bricks, 0.15]];
    b.fill(-2, -1, -25, 2, -1, 4, path); b.fill(-13, -1, -9, 13, -1, -6, path);
    // curtain walls with a walkway along the top
    for (const k of [-21, 20]) { b.fill(-20, 0, k, 20, H - 1, k + 1, W); b.fill(k, 0, -20, k + 1, H - 1, 20, W); }
    for (const k of [-21, 21]) for (let i = -20; i <= 20; i++) if (i & 1) { b.set(i, H, k, B.stone_bricks); b.set(k, H, i, B.stone_bricks); } else { b.set(i, H, k, B.stone_brick_slab); b.set(k, H, i, B.stone_brick_slab); }
    // corner towers
    for (const cx of [-20, 20]) for (const cz of [-20, 20]) {
      const sx = Math.sign(cx), sz = Math.sign(cz);
      b.tube(cx, 0, cz, 4, 16, W);
      for (const y of [-1, H - 1, 14]) b.disc(cx, y, cz, 3, y < 0 ? B.stone_tiles : B.pine_planks);
      for (let y = 0; y < 2; y++) { b.set(cx - sx * 4, y, cz - sz, 0); b.set(cx - sx * 4, H + y, cz, 0); b.set(cx, H + y, cz - sz * 4, 0); }
      b.disc(cx, 17, cz, 5, B.stone_bricks, 3.6); b.cone(cx, 18, cz, 5, 8, B.slate_shingles); b.post(cx, 26, cz, 29, B.pine_fence);
      b.set(cx - sx, 28, cz, banner); b.set(cx - sx * 2, 28, cz, banner); b.set(cx - sx, 29, cz, banner); b.set(cx - sx * 2, 29, cz, banner); b.set(cx - sx * 3, 28, cz, banner);
      for (const y of [4, 11]) for (const [x, z] of [[cx + sx * 4, cz], [cx, cz + sz * 4]]) b.set(x, y, z, B.glass);
      for (let y = 0; y < 15; y++) b.set(cx + sx * 2, y, cz + sz * 2, B.ladder, sz > 0 ? 2 : 0), b.set(cx + sx * 2, y, cz + sz * 3, B.stone_bricks);
      b.set(cx, 5, cz, B.lantern, 0); b.set(cx, 4, cz, B.pine_fence); b.set(cx - sx * 2, H, cz - sz * 2, B.barrel); b.set(cx, 13, cz, B.lantern, 1);
      if (sx === sz) b.chest(cx - sx * 2, 15, cz, 'castle', 1); else b.who('bonewalker', cx, 15, cz, 1);
    }
    // gatehouse: two square towers, an arch and a raised portcullis
    for (const k of [-1, 1]) {
      const a = min(k * 3, k * 8), c = max(k * 3, k * 8);
      b.fill(a, 0, -24, c, 12, -18, W); b.fill(a, 13, -24, c, 13, -18, B.stone_bricks); b.merlons(a, -24, c, -18, 14, B.stone_bricks);
      for (let y = 5; y < 11; y++) { b.set(k * 5, y, -25, banner); b.set(k * 6, y, -25, y === 5 ? 0 : banner); }
      b.set(k * 3, 3, -25, B.torch, 3); b.set(k * 2, 4, -23, B.stone_brick_stairs, k > 0 ? 5 : 7);
    }
    b.fill(-2, 5, -23, 2, 10, -19, W); b.fill(-2, 0, -23, 2, 3, -19, 0); b.fill(-1, 4, -23, 1, 4, -19, 0); b.fill(-2, 4, -21, 2, 4, -21, B.pine_fence); b.fill(-2, 11, -23, 2, 11, -19, B.stone_brick_slab);
    // the keep
    b.fill(-10, 0, 4, 10, 13, 18, W); b.fill(-9, 0, 5, 9, 5, 17, 0); b.fill(-9, 7, 5, 9, 12, 17, 0); b.fill(-9, 6, 5, 9, 6, 17, B.oak_planks); b.fill(-9, 13, 5, 9, 13, 17, B.pine_planks); b.merlons(-10, 4, 10, 18, 14, B.stone_bricks);
    b.each(-9, 5, 9, 17, (x, z) => b.set(x, -1, z, (x + z) & 1 ? B.marble : B.polished_darkstone));
    for (const x of [-10, 10]) for (const z of [4, 18]) { b.fill(x - 1, 0, z - 1, x + 1, 17, z + 1, W); b.cone(x, 18, z, 2.4, 5, B.slate_shingles); }
    b.fill(-1, 0, 4, 1, 3, 4, 0); b.set(-1, 3, 4, B.stone_brick_stairs, 7); b.set(1, 3, 4, B.stone_brick_stairs, 5); b.set(-2, 3, 3, B.torch, 3); b.set(2, 3, 3, B.torch, 3);
    for (let y = 6; y < 12; y++) for (const x of [-1, 0, 1]) b.set(x, y, 3, y === 6 && x ? 0 : x ? banner : B.wool_yellow);
    const GL = [B.stained_glass_red, B.stained_glass_yellow, B.stained_glass_blue, B.stained_glass_green];
    [6, 9, 12, 15].forEach((z, i) => { for (const x of [-10, 10]) { for (let y = 2; y < 5; y++) b.set(x, y, z, GL[(i + y) & 3]); b.set(x, 9, z, B.glass); b.set(x, 10, z, B.glass); } });
    // great hall
    b.fill(0, 0, 5, 0, 0, 15, B.carpet_red); b.fill(-2, 0, 15, 2, 0, 17, B.marble_bricks); b.set(0, 0, 14, B.stone_brick_stairs, 2); b.set(0, 1, 16, B.sandstone_stairs, 2); b.fill(-1, 1, 17, 1, 1, 17, B.gold_block); b.post(0, 1, 17, 3, B.gold_block);
    for (const x of [-2, 2]) { b.set(x, 1, 17, B.gold_block); b.set(x, 2, 17, B.candle); for (let y = 2; y < 6; y++) b.set(x * 2, y, 17, banner); }
    for (const x of [-5, 5]) { for (let z = 7; z <= 13; z++) { b.set(x, 0, z, B.oak_table); b.set(x - 1, 0, z, B.oak_bench, 1); b.set(x + 1, 0, z, B.oak_bench, 3); if (z % 3 === 1) b.set(x, 1, z, B.candle); } b.set(x, 5, 10, B.lantern, 1); }
    for (const z of [7, 13]) b.set(0, 5, z, B.lantern, 1);
    for (let i = 0; i <= 6; i++) { b.set(-9, i, 6 + i, B.stone_brick_stairs, 2); if (i > 1) b.set(-9, 6, 4 + i, 0); if (i) b.fill(-9, 0, 6 + i, -9, i - 1, 6 + i, B.stone_bricks); }
    b.set(-9, 6, 11, 0); b.set(-9, 6, 12, B.stone_brick_stairs, 2);
    // royal rooms upstairs
    b.fill(2, 7, 5, 2, 11, 17, B.oak_planks); b.set(2, 7, 11, B.oak_door, 1); b.set(2, 8, 11, B.oak_door, 9);
    for (let z = 6; z <= 16; z++) for (let y = 7; y < 10; y++) if (z % 3) b.set(1, y, z === 11 ? 10 : z, z > 9 && z < 13 ? 0 : B.bookshelf);
    b.set(6, 7, 15, B.bed, 2); b.set(6, 7, 16, B.bed, 6); b.set(5, 7, 16, B.bookshelf); b.set(7, 7, 16, B.bookshelf); b.set(5, 8, 16, B.candle); b.set(7, 8, 16, B.candle); b.fill(4, 7, 8, 8, 7, 13, B.carpet_red);
    b.chest(9, 7, 6, 'castle', 3); b.chest(9, 7, 16, 'royal', 3); b.set(-4, 7, 16, B.runic_altar); b.set(-5, 7, 9, B.oak_table); b.set(-5, 7, 8, B.oak_chair, 2); b.set(-5, 8, 9, B.candle); b.set(-4, 12, 11, B.lantern, 1); b.set(6, 12, 11, B.lantern, 1);
    // courtyard: well, stable, forge corner, practice dummies, lamps
    b.disc(-12, 0, -13, 2, B.stone_bricks, 1.2); b.disc(-12, -1, -13, 1, B.water); b.disc(-12, -2, -13, 1, B.water); b.disc(-12, -3, -13, 2, B.stone_bricks);
    for (const [x, z] of [[-14, -13], [-10, -13]]) b.post(x, 1, z, 3, B.oak_fence); b.fill(-14, 4, -14, -10, 4, -12, B.clay_shingles); b.set(-12, 3, -13, B.lantern, 1);
    b.fill(9, 3, -17, 17, 3, -10, B.thatch); b.fill(9, 0, -17, 17, 2, -17, B.oak_planks); b.fill(17, 0, -17, 17, 2, -10, B.oak_planks);
    for (const x of [9, 13, 17]) b.post(x, 0, -10, 2, B.oak_log); b.fill(10, 0, -10, 12, 0, -10, B.oak_fence); b.fill(13, 0, -16, 13, 1, -11, B.oak_fence); b.set(15, 0, -16, B.hay_bale); b.set(16, 0, -16, B.hay_bale); b.set(16, 1, -16, B.hay_bale); b.set(11, 0, -16, B.hay_bale);
    b.who('horse', 11, 0, -13); b.who('horse', 15, 0, -12);
    b.fill(12, 3, 6, 17, 3, 12, B.slate_shingles); b.post(12, 0, 6, 2, B.oak_log); b.post(12, 0, 12, 2, B.oak_log); b.post(17, 0, 6, 2, B.oak_log); b.post(17, 0, 12, 2, B.oak_log);
    b.set(16, 0, 8, B.furnace, 3); b.set(16, 0, 9, B.furnace, 3); b.set(14, 0, 9, B.anvil, 1); b.set(16, 0, 11, B.barrel); b.set(16, 1, 11, B.barrel); b.chest(16, 0, 7, 'smithy', 3); b.set(14, 2, 9, B.lantern, 1);
    for (const [x, z] of [[-14, 8], [-14, 12], [-17, 10]]) { b.set(x, 0, z, B.oak_fence); b.set(x, 1, z, B.hay_bale); b.set(x, 2, z, B.pumpkin, 1); }
    for (const [x, z] of [[-4, -15], [4, -15], [-4, 0], [4, 0], [-13, 3], [13, 3]]) b.set(x, 0, z, B.lamp_post);
    b.each(-19, -19, 19, 19, (x, z, wx, wz) => { const v = b.h(wx, 99, wz); if (v < 0.1 && b.ctx.get(wx, s.y, wz) === 0 && b.ctx.get(wx, s.y - 1, wz) === turf) b.set(x, 0, z, v < 0.07 ? B.tall_grass : [B.flower_rosebell, B.flower_sunpetal, B.flower_skybloom][floor(v * 1e4) % 3]); });
    b.who('cursed_knight', 0, 1, 15); b.who('cursed_knight', -5, 0, -4); b.who('cursed_knight', 5, 0, -4); b.who('cursed_knight', -20, 9, 6); b.who('cursed_knight', 6, 7, 9); b.npc('ruler', 4, 7, 13); b.npc('stablehand', 14, 0, -8);
  },

  // =============================================================== pirate ship
  pirate_ship(b, s) {
    const P = [[B.oak_planks, 0.85], [B.pine_planks, 0.15]], sail = (s.seed & 1) ? B.wool_black : B.wool_red, half = (z) => z < -13 ? max(0, round((z + 21) * 0.62)) : z > 14 ? 4 : 5;
    b.each(-7, -21, 7, 19, (x, z, wx, wz) => {
      const h = half(z), ax = abs(x);
      for (let y = -3; y <= 3; y++) {
        const w = h - (y < -1 ? -1 - y : 0) + (y > 1 && z < -10 ? 1 : 0);
        if (ax > w || w <= 0) continue;
        const shell = ax === w || z === 19 || y === -3 || (z < -13 && ax >= w - 1) || z === -21;
        b.set(x, y, z, shell ? (y === 1 ? B.pine_planks : b.pick(P, wx, y, wz)) : y === 3 ? B.birch_planks : 0);
      }
      if (h > 0 && ax === h && z < 12) b.set(x, 4, z, z % 4 === 0 && z > -12 ? 0 : B.oak_fence);
      if (z >= 12) { // captain's cabin and the quarterdeck above it
        if (ax <= 4) { const wall = ax === 4 || z === 12 || z === 19; for (let y = 4; y < 7; y++) b.set(x, y, z, wall ? (y === 5 && (x & 1) === 0 && z !== 12 ? B.stained_glass_yellow : B.oak_planks) : 0); b.set(x, 7, z, B.birch_planks); if (ax === 4 || z === 19) b.set(x, 8, z, B.oak_fence); }
      }
    });
    b.set(0, 4, 12, B.oak_door, 0); b.set(0, 5, 12, B.oak_door, 8);
    for (let i = 0; i < 4; i++) { b.set(-3, 4 + i, 11, B.ladder, 2); }
    for (let k = 0; k < 7; k++) b.set(0, 4 + floor(k / 2), -22 - k + 1, B.oak_log, 2); // bowsprit
    // masts, yards, sails, crow's nest and the flag
    for (const [mz, H, wide] of [[-9, 19, 4], [3, 24, 6], [15, 17, 3]]) {
      b.post(0, mz > 12 ? 8 : 4, mz, H, B.oak_log);
      for (const [y0, y1, w] of mz === 3 ? [[8, 14, wide], [16, 21, wide - 2]] : mz < 0 ? [[7, 12, wide], [14, 17, wide - 1]] : [[11, 15, wide]]) {
        for (let x = -w; x <= w; x++) { b.set(x, y1 + 1, mz, B.stripped_oak_log, 1); for (let y = y0; y <= y1; y++) { const belly = y > y0 && y < y1 && abs(x) < w ? -2 : -1; b.set(x, y, mz + belly, mz === 3 && y0 === 8 && [[-1, 12], [0, 12], [1, 12], [-1, 11], [1, 11], [0, 10], [-2, 9], [2, 9], [0, 9]].some(q => q[0] === x && q[1] === y) ? B.wool_white : (y + (sail === B.wool_red ? 0 : 1)) % 3 && sail === B.wool_red ? B.wool_white : sail); } }
      }
    }
    b.disc(0, 22, 3, 2, B.oak_planks); b.disc(0, 23, 3, 2, B.oak_fence, 1.5); b.post(0, 22, 3, 27, B.oak_log); for (let y = 4; y < 23; y++) b.set(0, y, 4, B.ladder, 0); b.set(0, 23, 4, 0); b.set(1, 23, 3, B.lantern, 0);
    for (let x = 1; x < 5; x++) for (const y of [25, 26, 27]) b.set(x, y, 3, (x === 2 || x === 3) && y > 25 ? B.wool_white : B.wool_black);
    for (const k of [-1, 1]) { b.set(k * 5, 4, 2, 0); for (let y = -1; y <= 3; y++) b.set(k * 6, y, 2, B.ladder, k > 0 ? 3 : 1); } // rope ladders up both sides
    // deck: cannons, wheel, hatch, crates
    for (const z of [-8, -4, 0, 4, 8]) for (const k of [-1, 1]) { b.set(k * 4, 4, z, B.basalt, 1); b.set(k * 5, 4, z, B.basalt, 1); b.set(k * 3, 4, z, B.oak_slab); }
    b.set(0, 8, 13, B.oak_fence); b.set(0, 9, 13, B.barrel); b.set(-4, 9, 19, B.lantern, 0); b.set(4, 9, 19, B.lantern, 0); b.set(0, 9, 19, B.lantern, 0);
    b.set(2, 3, -2, 0); for (let y = -2; y <= 3; y++) b.set(2, y, -2, B.ladder, 0); b.fill(2, -2, -3, 2, 2, -3, B.oak_log);
    for (const [x, y, z, id] of [[-2, 4, -6, B.barrel], [-2, 4, -5, B.crate], [-3, 4, -6, B.crate], [-2, 5, -6, B.crate], [2, 4, 9, B.barrel], [3, 4, 10, B.barrel], [-3, -2, 8, B.barrel], [-3, -2, 9, B.barrel], [-3, -1, 9, B.barrel], [3, -2, 9, B.crate], [3, -1, 9, B.crate], [3, -2, 5, B.tnt], [3, -2, 6, B.tnt], [0, 2, -8, B.lantern], [0, 2, 6, B.lantern], [0, 2, 14, B.lantern]]) b.set(x, y, z, id, id === B.lantern ? 1 : 0);
    for (const z of [-10, -7]) { b.set(-2, -2, z, B.bed, 2); b.set(-2, -2, z + 1, B.bed, 6); }
    b.chest(0, -2, 16, 'pirate', 0); b.chest(-1, -2, 16, 'pirate', 0); b.fill(1, -2, 16, 2, -2, 17, B.gold_block); b.set(1, -1, 17, B.gold_block);
    b.set(-3, 4, 17, B.bed, 2); b.set(-3, 4, 18, B.bed, 6); b.set(0, 4, 16, B.oak_table); b.set(0, 5, 16, B.candle); b.set(0, 4, 17, B.oak_chair, 0); b.chest(3, 4, 17, 'pirate', 3); b.set(3, 4, 14, B.bookshelf); b.set(3, 5, 14, B.bookshelf); b.set(0, 6, 15, B.lantern, 1);
    b.who('pirate', 0, 4, 15, 1, { variant: 3 }); b.who('pirate', 1, 4, -4, 2, { variant: 0 }); b.who('pirate', -1, 4, 7, 1, { variant: 1 }); b.who('pirate', 0, 8, 17, 1, { variant: 2 }); b.who('pirate', 0, -2, 2, 1, { variant: 2 }); b.npc('castaway', 1, -2, -9);
  },

  // =============================================================== lighthouse
  lighthouse(b, s) {
    const red = (s.seed & 1) ? B.wool_red : B.wool_blue, H = 27;
    b.level(-8, -7, 7, 7, 32, B.cobblestone, 8.6);
    b.disc(0, -1, 0, 7, [[B.stone_tiles, 0.6], [B.cobblestone, 0.4]]);
    for (let y = 0; y < H; y++) { const R = y < 9 ? 5 : y < 19 ? 4 : 3; b.disc(0, y, 0, R - 1, 0); b.disc(0, y, 0, R, y < 2 ? B.stone_bricks : floor(y / 5) & 1 ? red : B.plaster_white, R - 0.75); }
    for (const [y, R] of [[-1, 4], [8, 4], [18, 3]]) b.disc(0, y, 0, R, B.pine_planks);
    for (let y = 0; y <= H; y++) { b.set(0, y, 1, B.oak_log); b.set(0, y, 0, B.ladder, 2); }
    for (const y of [5, 13, 22]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const R = y < 9 ? 5 : y < 19 ? 4 : 3; b.set(x * R, y, z * R, B.glass); }
    b.set(0, 0, -5, B.oak_door, 0); b.set(0, 1, -5, B.oak_door, 8); b.set(0, 0, -6, 0); b.set(1, 2, -6, B.torch, 3); b.set(0, -1, -6, B.stone_tiles);
    // gallery and lamp room
    b.disc(0, H, 0, 5, B.stone_bricks); b.set(0, H, 0, B.ladder, 2); b.disc(0, H + 1, 0, 5, B.pine_fence, 4.4);
    for (let y = H + 1; y < H + 4; y++) { b.disc(0, y, 0, 3, B.glass, 2.3); b.set(0, y, 1, 0); }
    b.set(0, H + 1, -3, 0); b.set(0, H + 2, -3, 0); b.set(1, H + 1, 1, B.sunstone_block); b.set(1, H + 2, 1, B.sunstone_block); b.set(-1, H + 1, 1, B.sunstone_block); b.set(-1, H + 2, 1, B.sunstone_block); b.set(0, H + 2, 1, B.sunstone_block); b.set(0, H + 1, 1, B.sunstone_block);
    b.disc(0, H + 4, 0, 4, B.stone_brick_slab, 2.6); b.cone(0, H + 4, 0, 3, 4, red); b.set(0, H + 9, 0, B.pine_fence);
    // the keeper's rooms
    b.set(-3, 0, 1, B.bed, 2); b.set(-3, 0, 2, B.bed, 6); b.set(3, 0, 0, B.furnace, 3); b.set(3, 0, 1, B.crafting_table); b.set(2, 0, 2, B.barrel); b.set(2, 3, -2, B.torch, 0); b.set(-2, 6, 0, B.lantern, 0); b.set(-2, 5, 0, B.oak_fence);
    b.chest(2, 9, 1, 'lighthouse', 3); b.set(-2, 9, 1, B.bookshelf); b.set(-2, 10, 1, B.bookshelf); b.set(2, 19, 0, B.barrel); b.set(-2, 12, 0, B.lantern, 0); b.set(-2, 11, 0, B.oak_fence); b.set(-2, 9, 0, B.oak_fence); b.set(-2, 10, 0, B.oak_fence);
    b.npc('keeper', 1, 0, -2);
  },

  // =============================================================== windmill
  windmill(b, s) {
    const wall = [B.plaster_cream, B.plaster_white, B.plaster_terracotta][(s.seed >>> 4) % 3];
    b.level(-9, -9, 9, 9, 24, B.dirt); b.fill(-9, -1, -9, 9, -1, 9, topOf(s.biome));
    // wheat around a yard
    b.each(-9, -9, 9, 9, (x, z, wx, wz) => { const d = max(abs(x), abs(z)); if (d < 6) { if (d === 5 || (abs(x) < 2 && z < 0)) b.set(x, -1, z, B.dirt_path); return; } if (d === 9) { if (!(abs(x) < 2 && z < 0)) b.set(x, 0, z, B.oak_fence); return; } if (abs(x) < 2 && z < 0) { b.set(x, -1, z, B.dirt_path); return; } if (d === 6 && (x + z) % 5 === 0) { b.set(x, -1, z, B.water); return; } b.set(x, -1, z, B.farmland, 7); b.set(x, 0, z, B.wheat, 5 + floor(b.h(wx, 1, wz) * 3)); });
    for (let y = 0; y < 14; y++) { const R = y < 4 ? 4 : y < 10 ? 3.5 : 3; b.disc(0, y, 0, R - 1, 0); b.disc(0, y, 0, R, y < 3 ? B.cobblestone : y % 5 === 4 ? B.timber_frame : wall, R - 1.1); }
    b.disc(0, -1, 0, 4, B.oak_planks); b.disc(0, 5, 0, 3, B.oak_planks); b.disc(0, 10, 0, 2, B.oak_planks);
    b.cone(0, 14, 0, 4.4, 6, B.clay_shingles); for (let y = 0; y < 11; y++) { b.set(0, y, 2, B.ladder, 2); b.set(0, y, 3, y < 3 ? B.cobblestone : wall); }
    b.set(0, 0, -4, B.oak_door, 0); b.set(0, 1, -4, B.oak_door, 8); b.fill(0, 0, -3, 0, 1, -3, 0); b.set(1, 2, -5, B.torch, 3); for (const x of [3, -3]) { b.set(x, 7, 0, B.glass); b.set(x + Math.sign(x), 7, 0, 0); } b.set(0, 4, 0, B.lantern, 1); b.set(0, 9, 0, B.lantern, 1);
    // four sails on a wooden cross
    b.set(0, 11, -4, B.oak_log, 2); b.set(0, 11, -5, B.stripped_oak_log, 2); b.set(0, 11, -3, B.oak_log, 2);
    for (let k = 1; k <= 8; k++) for (const [dx, dy, px, py] of [[1, 0, 0, 1], [-1, 0, 0, -1], [0, 1, -1, 0], [0, -1, 1, 0]]) { b.set(dx * k, 11 + dy * k, -5, B.oak_fence); if (k > 1) for (const q of [1, 2]) b.set(dx * k + px * q, 11 + dy * k + py * q, -5, k === 8 && q === 2 ? 0 : B.wool_white); }
    b.set(-2, 0, 1, B.hay_bale); b.set(-2, 1, 1, B.hay_bale); b.set(-2, 0, 0, B.hay_bale); b.set(2, 0, 1, B.barrel); b.set(2, 0, 0, B.crafting_table); b.chest(-2, 6, 0, 'village', 1); b.set(2, 6, 0, B.crate); b.who('chicken', 3, 0, -5, 3); b.who('cat', 0, 6, 0);
    b.npc('miller', 1, 0, -1);
  },

  // =============================================================== treehouse
  treehouse(b, s) {
    const jungle = s.biome === BIOME.JUNGLE, log = jungle ? B.teak_log : B.oak_log, pl = jungle ? B.teak_planks : B.oak_planks, lv = jungle ? B.teak_leaves : B.oak_leaves, H = 12;
    b.level(-3, -3, 3, 3, 8, B.dirt, 4); b.disc(0, -1, 0, 4, topOf(s.biome));
    for (const [cx, cy, cz, R] of [[0, H + 9, 0, 6], [5, H + 6, 4, 4], [-5, H + 7, 3, 4.4], [0, H + 6, -6, 3.6]]) for (let y = -R; y <= R; y++) b.disc(cx, round(cy + y * 0.8), cz, Math.sqrt(max(0, R * R - y * y)), lv);
    b.fill(-1, -1, -1, 1, H + 9, 1, log); for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [2, 1], [-1, -2]]) b.post(x, 0, z, 1 + ((x + z + 4) % 3), log);
    b.disc(0, H - 1, 0, 7, pl, 1.5); b.disc(0, H, 0, 7, B.oak_fence, 6.4); for (const [x, z] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) { b.set(x, H - 2, z, log, x ? 1 : 2); b.set(x / 5 * 4, H - 3, z / 5 * 4, log); b.set(x / 5 * 3, H - 3, z / 5 * 3, log); }
    // the hut wraps round the trunk
    b.fill(-4, H, -3, 4, H + 3, 4, 0); b.walls(-4, H, -3, 4, H + 2, 4, pl); for (const x of [-4, 4]) for (const z of [-3, 4]) b.post(x, H, z, H + 2, log);
    for (let i = 0; i < 6; i++) { b.fill(-5 + i, H + 3 + min(i, 3), -4, -5 + i, H + 3 + min(i, 3), 5, B.thatch); b.fill(5 - i, H + 3 + min(i, 3), -4, 5 - i, H + 3 + min(i, 3), 5, B.thatch); if (i) { b.fill(-5 + i, H + 3, -3, -5 + i, H + 2 + min(i, 3), -3, pl); b.fill(5 - i, H + 3, -3, 5 - i, H + 2 + min(i, 3), -3, pl); b.fill(-5 + i, H + 3, 4, -5 + i, H + 2 + min(i, 3), 4, pl); b.fill(5 - i, H + 3, 4, 5 - i, H + 2 + min(i, 3), 4, pl); } }
    b.fill(-1, H, -1, 1, H + 9, 1, log); b.set(3, H, -3, B.oak_door, 0); b.set(3, H + 1, -3, B.oak_door, 8); for (const [x, z] of [[-4, 0], [-4, 2], [4, 1], [0, 4], [-2, -3]]) b.set(x, H + 1, z, B.glass);
    for (let y = 0; y <= H; y++) b.set(0, y, -2, B.ladder, 2); b.set(0, H, -2, B.ladder, 2); b.set(0, H + 1, -2, 0); b.fill(-1, 0, -2, -1, 2, -2, 0); b.set(0, H, -3, 0); b.set(0, H + 1, -3, 0); b.set(0, H + 2, -3, pl); b.set(0, H - 1, -3, pl);
    b.set(-3, H, 2, B.bed, 2); b.set(-3, H, 3, B.bed, 6); b.chest(3, H, 3, 'treehouse', 3); b.set(2, H, 3, B.crafting_table); b.set(-3, H, -2, B.bookshelf); b.set(-3, H + 1, -2, B.flower_pot); b.set(2, H + 2, 2, B.lantern, 1); b.set(-2, H + 2, 2, B.lantern, 1);
    for (const [x, z] of [[6, 0], [-6, 0], [0, 6]]) b.set(x, H + 1, z, B.lantern, 0); for (const [x, y, z] of [[-3, H - 2, -3], [3, H - 2, 3], [4, H - 2, -2]]) { b.set(x, y, z, B.oak_fence); b.set(x, y - 1, z, B.lantern, 1); }
    if (jungle) b.who('monkey', 2, H, 2, 2); b.npc('hermit', -2, H, 0);
  },

  // =============================================================== jungle temple
  jungle_temple(b, s) {
    const M = [[B.mossy_cobblestone, 0.45], [B.mossy_stone_bricks, 0.35], [B.cobblestone, 0.12], [B.moss_block, 0.08]];
    b.level(-12, -13, 12, 12, 20, B.mossy_cobblestone); b.fill(-12, -1, -13, 12, -1, 12, [[B.grass, 0.6], [B.moss_block, 0.25], [B.mossy_cobblestone, 0.15]]);
    for (let i = 0; i < 5; i++) b.fill(-11 + i * 2, i * 3, -11 + i * 2, 11 - i * 2, i * 3 + 2, 11 - i * 2, M);
    for (let i = 0; i < 12; i++) for (const x of [-2, -1, 0, 1, 2]) { const z = -12 + round(i * 0.67); if (abs(x) === 2) b.set(x, i + 1, z, B.mossy_cobblestone); else if (i > 4) { b.set(x, i, z, B.cobblestone_stairs, 2); b.set(x, i + 1, z, 0); } }
    // shrine on top
    b.fill(-3, 15, -3, 3, 19, 3, 0); for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.post(x, 15, z, 18, B.ancient_bricks); b.fill(-4, 19, -4, 4, 19, 4, M); b.fill(-3, 20, -3, 3, 20, 3, M); b.fill(-1, 21, -1, 1, 21, 1, B.gold_block); b.set(0, 15, 0, B.gold_block); b.set(0, 16, 0, B.emerald_block); b.set(0, 18, 0, B.lantern, 1);
    // hall inside: a long nave with pillars, then the treasure room below
    b.fill(-6, 0, -11, 6, 4, 8, 0); b.fill(-2, 0, -12, 2, 3, -10, 0); b.fill(-6, 0, -11, -3, 4, -10, M); b.fill(3, 0, -11, 6, 4, -10, M); b.fill(-7, -1, -10, 7, -1, 9, [[B.ancient_bricks, 0.6], [B.mossy_ancient_bricks, 0.4]]);
    for (const z of [-7, -3, 1, 5]) for (const x of [-4, 4]) { b.post(x, 0, z, 4, B.ancient_bricks); b.set(x - Math.sign(x), 2, z, B.torch, x > 0 ? 2 : 4); }
    b.fill(-1, 0, 6, 1, 0, 8, B.gold_block); b.set(0, 1, 7, B.rune_stone); b.set(-1, 1, 7, B.candle); b.set(1, 1, 7, B.candle); b.chest(-5, 0, 7, 'jungle', 1); b.chest(5, 0, 7, 'jungle', 3);
    b.fill(-5, -6, -4, 5, -2, 6, 0); b.walls(-6, -7, -5, 6, -2, 7, M); b.fill(-6, -7, -5, 6, -7, 7, B.ancient_bricks); for (let y = -6; y <= 0; y++) { b.set(-5, y, 0, B.ladder, 3); b.set(-6, y, 0, B.mossy_cobblestone); } b.set(-5, 0, 0, 0);
    b.chest(4, -6, 0, 'temple', 3); b.chest(4, -6, 2, 'jungle', 3); b.set(4, -6, 1, B.emerald_block); b.set(0, -6, -3, B.lantern, 0); b.set(0, -6, 5, B.lantern, 0); b.fill(-1, -7, 0, 1, -7, 2, B.lava);
    b.each(-12, -12, 12, 12, (x, z, wx, wz) => { const v = b.h(wx, 55, wz); if (v < 0.16) for (let y = 14; y > 0; y--) { if (b.ctx.get(wx, s.y + y, wz) === 0 && b.ctx.get(wx, s.y + y - 1, wz) > 0 && BLOCKS[b.ctx.get(wx, s.y + y - 1, wz)].opaque && (x < -7 || x > 7 || z > 7)) { b.set(x, y, z, v < 0.06 ? B.fern : B.teak_leaves); break; } } });
    b.who('mummy', 0, 0, 2, 2); b.who('mummy', 2, -6, 4, 2); b.who('jaguar', 0, 0, -6); b.npc('explorer', 4, 0, -13);
  },

  // =============================================================== igloo
  igloo(b) {
    b.level(-6, -8, 6, 6, 8, B.snow_block, 7.4); for (let i = 0; i < 4; i++) b.level(-1, -9 - i, 1, -9 - i, 6, B.snow_block); b.disc(0, -1, 0, 6, B.snow_block);
    for (let y = 0; y < 6; y++) { const R = Math.sqrt(max(0, 30 - y * y * 1.05)); b.disc(0, y, 0, R, y === 2 ? [[B.snow_block, 0.8], [B.frost_ice, 0.2]] : B.snow_block); b.disc(0, y, 0, Math.sqrt(max(0, 18 - y * y * 1.1)), y > 4 ? B.snow_block : 0); }
    b.fill(-2, 0, -8, 2, 3, -5, B.snow_block); b.fill(-1, 0, -8, 1, 1, -4, 0); b.set(0, 2, -8, 0); b.set(0, 2, -7, 0); b.set(0, 2, -6, 0); b.set(0, 2, -5, 0);
    b.disc(0, -1, 0, 4, B.pine_planks); b.fill(-1, 0, -1, 1, 0, 1, B.carpet_white); b.set(0, 0, 0, B.campfire); b.set(3, 0, 1, B.bed, 2); b.set(3, 0, 2, B.bed, 6); b.set(-3, 0, 0, B.furnace, 1); b.set(-3, 0, 1, B.crafting_table); b.set(0, 4, 0, B.lantern, 1); b.chest(-2, 0, 3, 'igloo', 0);
    // under the rug: a frozen cellar
    b.fill(-3, -7, 0, 3, -3, 5, 0); b.walls(-4, -8, -1, 4, -3, 6, B.frost_bricks); b.fill(-4, -8, -1, 4, -8, 6, B.stone_bricks); b.fill(-4, -2, -1, 4, -2, 6, B.stone_bricks); for (let y = -7; y <= -1; y++) { b.set(1, y, 3, B.ladder, 2); b.set(1, y, 4, B.frost_bricks); } b.set(1, 0, 3, B.carpet_blue);
    b.chest(-3, -7, 5, 'igloo', 0); b.set(3, -7, 5, B.alchemy_table); b.set(3, -7, 1, B.frostite_block); b.set(-3, -7, 1, B.glow_lantern, 0); b.set(2, -7, 1, B.glow_lantern, 0);
    b.npc('icefisher', 2, 0, -1);
  },

  // =============================================================== bandit camp
  bandit_camp(b, s) {
    const cloth = [B.wool_brown, B.wool_green, B.wool_red], log = s.biome === BIOME.TAIGA ? B.pine_log : B.oak_log;
    b.level(-9, -9, 9, 9, 10, B.dirt, 10); b.disc(0, -1, 0, 9, [[topOf(s.biome), 0.55], [B.dirt_path, 0.3], [B.gravel, 0.15]]); b.disc(0, -1, 0, 4, [[B.dirt_path, 0.7], [B.gravel, 0.3]]);
    b.set(0, 0, 0, B.campfire); for (const [x, z, m] of [[-3, 0, 2], [3, 0, 2], [0, 3, 1]]) { b.set(x, 0, z, log, m); b.set(x + (m === 1 ? 1 : 0), 0, z + (m === 2 ? 1 : 0), log, m); }
    [[-6, 3], [5, 4], [5, -5]].forEach(([cx, cz], i) => { // A-frame tents
      for (let k = 0; k < 4; k++) { b.fill(cx - 3 + k, k, cz - 2, cx - 3 + k, k, cz + 2, cloth[i]); b.fill(cx + 3 - k, k, cz - 2, cx + 3 - k, k, cz + 2, cloth[i]); if (k) b.fill(cx - 3 + k, 0, cz + 2, cx - 3 + k, k - 1, cz + 2, cloth[i]), b.fill(cx + 3 - k, 0, cz + 2, cx + 3 - k, k - 1, cz + 2, cloth[i]); }
      b.post(cx, 0, cz - 2, 2, B.oak_fence); b.set(cx + 1, 0, cz, B.bed, 2); b.set(cx + 1, 0, cz + 1, B.bed, 6); if (i < 2) b.chest(cx - 1, 0, cz + 1, 'camp', 0); else b.set(cx - 1, 0, cz + 1, B.barrel); b.set(cx, 2, cz + 1, B.lantern, 1);
    });
    for (const [x, z, id] of [[-5, -4, B.crate], [-6, -4, B.crate], [-5, -5, B.barrel], [2, 7, B.barrel], [1, 7, B.hay_bale]]) b.set(x, 0, z, id); b.set(-5, 1, -4, B.crate);
    // lookout
    for (const [x, z] of [[-3, -8], [-1, -8], [-3, -6], [-1, -6]]) b.post(x, 0, z, 6, log); b.fill(-4, 5, -9, 0, 5, -5, B.oak_planks); b.walls(-4, 6, -9, 0, 6, -5, B.oak_fence); b.fill(-3, 5, -8, -1, 5, -6, B.oak_planks); b.fill(-4, 8, -9, 0, 8, -5, B.thatch); b.post(-3, 6, -8, 7, B.oak_fence); b.post(-1, 6, -8, 7, B.oak_fence); b.post(-3, 6, -6, 7, B.oak_fence); b.post(-1, 6, -6, 7, B.oak_fence);
    for (let y = 0; y <= 5; y++) b.set(-2, y, -5, B.ladder, 0), y < 5 && b.set(-2, y, -6, B.oak_planks); b.set(-2, 6, -5, 0); b.set(-2, 7, -7, B.lantern, 1);
    b.who('bandit', 0, 0, -2, 2); b.who('bandit', 3, 0, 2, 1, { variant: 2 }); b.who('bandit', -2, 6, -7, 1, { variant: 1 }); b.who('horse', 6, 0, 0); b.npc('tradesman', 5, 0, 3);
  },

  // =============================================================== stone circle
  stone_circle(b, s) {
    const S = [[B.stone, 0.4], [B.mossy_cobblestone, 0.35], [B.darkstone, 0.25]];
    b.level(-9, -9, 9, 9, 9, B.dirt, 10); b.disc(0, -1, 0, 9, topOf(s.biome)); b.disc(0, -1, 0, 7, [[B.moss_block, 0.55], [B.grass, 0.3], [B.stone_tiles, 0.15]]); b.disc(0, -1, 0, 3, B.ancient_bricks);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = round(Math.cos(a) * 8), z = round(Math.sin(a) * 8), h = 4 + ((s.seed >>> k) & 1), fallen = ((s.seed >>> (k + 8)) & 7) === 0; if (fallen) { b.fill(x, 0, z, x + 1, 0, z + 1, S); continue; } b.fill(x, 0, z, x + (abs(z) > abs(x) ? 1 : 0), h, z + (abs(z) > abs(x) ? 0 : 1), S); b.set(x, h - 1, z, B.rune_stone); }
    for (const [x, z, m] of [[0, 8, 0], [0, -8, 0], [8, 0, 1], [-8, 0, 1]]) { b.fill(x - (m ? 0 : 3), 6, z - (m ? 3 : 0), x + (m ? 0 : 3), 6, z + (m ? 3 : 0), S); for (const q of [-3, 3]) b.post(x + (m ? 0 : q), 0, z + (m ? q : 0), 5, B.mossy_cobblestone); }
    b.fill(-1, 0, -1, 1, 0, 1, B.marble_bricks); b.set(0, 1, 0, B.runic_altar); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.set(x, 1, z, B.candle); for (const [x, z] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) { b.set(x, 0, z, B.rune_stone); b.set(x, 1, z, B.glow_lantern, 0); }
    b.fill(-1, -4, -1, 1, -2, 1, 0); b.walls(-2, -5, -2, 2, -2, 2, B.ancient_bricks); b.fill(-2, -5, -2, 2, -5, 2, B.ancient_bricks); b.chest(0, -4, 0, 'ancient', 0); b.set(1, -4, -1, B.glowcap); b.fill(-1, -5, 3, 1, -2, 3, B.ancient_bricks); for (let y = -4; y < 0; y++) b.set(0, y, 2, B.ladder, 2); b.set(0, -1, 3, B.ancient_bricks); b.set(0, 0, 2, 0); b.who('glowmoth', 0, 3, 3, 4, { spread: 8 });
    b.npc('druid', 3, 0, -2);
  },

  // =============================================================== pagoda
  pagoda(b, s) {
    const roof = [B.teal_tiles, B.clay_shingles, B.blue_tiles][(s.seed >>> 2) % 3], post = B.cherry_log;
    b.level(-11, -11, 11, 11, 30, B.stone_bricks, 13.5); b.disc(0, -1, 0, 11, topOf(s.biome)); b.each(-11, -11, 11, 11, (x, z, wx, wz) => { if (hypot(x, z) < 11 && b.h(wx, 3, wz) < 0.3) b.set(x, 0, z, B.cherry_petals); });
    b.fill(-7, -1, -7, 7, -1, 7, B.stone_tiles); b.fill(-1, -1, -11, 1, -1, -7, B.stone_tiles); b.fill(-7, 0, -7, 7, 0, 7, B.marble_bricks); b.fill(-1, 0, -7, 1, 0, -7, B.stone_brick_stairs, 2);
    let y = 1;
    [[5, 5], [4, 4], [3, 4]].forEach(([R, h], t) => {
      b.fill(-R, y - (t ? 1 : 0), -R, R, y - (t ? 1 : 0), R, B.cherry_planks); if (!t) b.fill(-R, 0, -R, R, 0, R, B.cherry_planks); b.fill(-R, y, -R, R, y + h - 1, R, 0); b.walls(-R, y, -R, R, y + h - 1, R, B.plaster_white);
      for (const x of [-R, R]) for (const z of [-R, R]) b.post(x, y, z, y + h - 1, post); for (const q of [-2, 2]) for (const e of [-R, R]) { b.post(q, y, e, y + h - 1, post); b.post(e, y, q, y + h - 1, post); }
      for (const e of [-R, R]) for (const q of [-1, 0, 1]) { b.set(q, y + 1, e, B.glass); b.set(e, y + 1, q, B.glass); }
      if (!t) { b.fill(-1, y, -R, 1, y + 2, -R, 0); b.set(-1, y + 2, -R, B.cherry_stairs, 7); b.set(1, y + 2, -R, B.cherry_stairs, 5); }
      const top = y + h; // sweeping eaves, tipped up at the corners
      for (let i = 0; i < 3; i++) { const q = R + 2 - i; b.walls(-q, top + i - (i ? 0 : 0), -q, q, top + i, q, roof); if (!i) for (const x of [-q, q]) for (const z of [-q, q]) { b.set(x, top + 1, z, roof); b.set(x - Math.sign(x), top - 1, z - Math.sign(z), B.lantern, 1); } }
      b.fill(-R, top, -R, R, top, R, B.cherry_planks); b.set(0, top - 1, 0, B.lantern, 1); y = top + 1;
    });
    b.cone(0, y + 1, 0, 3, 3, roof); b.fill(-2, y, -2, 2, y + 1, 2, roof); b.post(0, y + 2, 0, y + 6, B.gold_block);
    for (let k = 1; k < 11; k++) { b.set(3, k, 2, B.ladder, 2); b.set(3, k, 3, B.cherry_planks); } b.set(3, 11, 2, 0);
    b.fill(-2, 1, 3, 2, 1, 4, B.marble_bricks); b.set(0, 2, 4, B.gold_block); b.set(0, 3, 4, B.candle); b.set(-2, 2, 4, B.flower_pot); b.set(2, 2, 4, B.flower_pot); b.fill(0, 1, -4, 0, 1, 2, B.carpet_red); b.chest(-4, 1, 3, 'shrine', 1); b.chest(0, 11, 2, 'shrine', 0); b.set(-3, 6, 3, B.bookshelf); b.set(-2, 6, 3, B.bookshelf);
    b.disc(8, -1, 6, 2, B.water); b.disc(8, -2, 6, 2, B.sand); b.set(8, 0, 6, B.lily_pad); for (const x of [-3, 3]) { b.post(x, 0, -9, 4, B.cherry_log); } b.fill(-4, 5, -9, 4, 5, -9, roof); b.fill(-3, 4, -9, 3, 4, -9, B.cherry_planks); b.fill(-1, 0, -9, 1, 3, -9, 0);
    b.who('red_panda', -6, 0, -8, 2); b.npc('master', 2, 1, 0);
  },

  // =============================================================== mushroom cottage
  mushroom_cottage(b, s) {
    const brown = (s.seed & 3) === 0;
    b.level(-6, -8, 6, 6, 14, B.dirt, 7.4); b.disc(0, -1, 0, 6, [[B.moss_block, 0.6], [topOf(s.biome), 0.4]]); b.fill(0, -1, -8, 0, -1, -4, B.dirt_path);
    b.tube(0, 0, 0, 4, 5, B.mushroom_stem); b.disc(0, -1, 0, 3, B.oak_planks); b.disc(0, 5, 0, 3, B.oak_planks);
    for (let y = 0; y < 6; y++) { const R = [7, 7, 6.6, 5.8, 4.4, 2.6][y]; b.disc(0, 5 + y, 0, R, brown ? B.thatch : B.mushroom_cap, y < 5 ? R - 1.7 : -1); } b.disc(0, 6, 0, 5, 0); b.disc(0, 5, 0, 3, B.oak_planks); b.disc(0, 5, 0, 6, B.mushroom_stem, 3.4); b.disc(0, 7, 0, 4.8, 0); b.disc(0, 8, 0, 3.8, 0);
    if (!brown) for (const [x, y, z] of [[5, 8, 2], [-4, 8, -4], [2, 9, -4], [-5, 7, 4], [0, 9, 4], [6, 6, -2], [-6, 6, -1]]) b.set(x, y, z, B.wool_white);
    b.set(0, 0, -4, B.oak_door, 0); b.set(0, 1, -4, B.oak_door, 8); b.set(0, 2, -4, B.mushroom_stem); b.set(0, 0, -5, 0); b.set(1, 2, -5, B.torch, 3); for (const x of [-4, 4]) for (const z of [0, 1]) b.set(x, 2, z, B.glass); b.set(-2, 7, -4, 0);
    for (let y = 0; y < 6; y++) { b.set(0, y, 3, B.ladder, 2); b.set(0, y, 4, B.mushroom_stem); } b.set(0, 6, 3, 0);
    b.set(-2, 0, 1, B.furnace, 1); b.set(-2, 0, 0, B.crafting_table); b.set(2, 0, 0, B.oak_table); b.set(2, 1, 0, B.candle); b.set(2, 0, 1, B.oak_chair, 0); b.set(-1, 4, 0, B.lantern, 1); b.set(-3, 6, 0, B.bed, 2); b.set(-3, 6, 1, B.bed, 6); b.chest(3, 6, 0, 'cottage', 3); b.set(3, 6, 1, B.bookshelf); b.set(1, 6, -2, B.lantern, 0); b.set(3, 0, -5, B.glowcap); b.set(-3, 0, -5, B.mushroom_red); b.set(-4, 0, -5, B.mushroom_brown); b.who('frog', 2, 0, -6, 2);
    b.npc('witch', 1, 0, -1);
  },

  // =============================================================== oasis
  oasis(b, s) {
    b.level(-10, -10, 10, 10, 6, B.sandstone, 11); b.each(-10, -10, 10, 10, (x, z, wx, wz) => { const d = hypot(x * 0.86, z) + b.h(wx, 0, wz) * 1.4 - 0.7; if (d > 10) return; b.set(x, -2, z, B.sandstone); if (d < 5) { b.set(x, -1, z, B.water); b.set(x, -2, z, d < 3.6 ? B.water : B.sand); b.set(x, -3, z, d < 3.6 ? B.sand : B.sandstone); if (d > 3 && b.h(wx, 7, wz) < 0.09) b.set(x, 0, z, B.lily_pad); return; } b.set(x, -1, z, d < 8 ? B.grass : B.sand); if (d < 8) { const v = b.h(wx, 5, wz); if (v < 0.42) b.set(x, 0, z, d < 6 && v < 0.16 ? B.reeds : v < 0.3 ? B.tall_grass : v < 0.34 ? B.flower_pinkmallow : B.fern); } });
    [[6, 2, 7], [-6, -3, 8], [-4, 6, 6], [3, -7, 7]].forEach(([x, z, h], i) => { b.set(x, -1, z, B.dirt); let px = x; for (let y = 0; y < h; y++) { if (y === 3 || y === 6) px += i & 1 ? 1 : -1; b.set(px, y, z, B.palm_log); } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let k = 1; k <= (dx && dz ? 2 : 4); k++) b.set(px + dx * k, h - (k > 2 ? k - 2 : 0), z + dz * k, B.palm_leaves); b.set(px, h, z, B.palm_leaves); });
    b.fill(6, 0, 5, 9, 0, 8, B.carpet_red); for (const [x, z] of [[6, 5], [9, 5], [6, 8], [9, 8]]) b.post(x, 0, z, 2, B.oak_fence); b.fill(5, 3, 4, 10, 3, 9, (s.seed & 1) ? B.wool_orange : B.wool_purple); b.fill(6, 4, 5, 9, 4, 8, B.wool_white); b.chest(9, 0, 7, 'camp', 3); b.set(8, 2, 7, B.lantern, 1); b.set(7, 0, 7, B.oak_stool); b.set(4, 0, 9, B.campfire);
    b.npc('nomad', 7, 0, 6);
  },

  // =============================================================== floating island
  sky_island(b, s) {
    const R = 13, green = [BIOME.DESERT, BIOME.BADLANDS, BIOME.SAVANNA, BIOME.SWAMP].includes(s.biome) ? B.moss_block : B.grass, top = s.biome === BIOME.CHERRY_GROVE || (s.seed & 1);
    b.each(-R - 2, -R - 2, R + 2, R + 2, (x, z, wx, wz) => {
      const w = Math.sin(x * 0.42 + s.seed % 7) * 1.3 + Math.cos(z * 0.38 + s.seed % 5) * 1.3, d = hypot(x, z) + w; if (d > R) return;
      const k = 1 - d / R, up = round(k * 2.2 + Math.sin(x * 0.3) * 0.4), dn = round(k * k * 15 + k * 5 + b.h(wx, 0, wz) * 2.2);
      for (let y = -dn; y < up; y++) b.set(x, y, z, y === up - 1 ? green : y > up - 4 ? B.dirt : b.h(wx, y, wz) < 0.05 ? [B.emerald_ore, B.gold_ore, B.diamond_ore, B.sunstone_ore][floor(b.h(wz, y, wx) * 4)] : B.stone);
      const v = b.h(wx, 9, wz); if (v < 0.34 && hypot(x, z) > 3) b.set(x, up, z, v < 0.2 ? B.tall_grass : [B.flower_starbloom, B.flower_lavender, B.flower_tulip, B.flower_skybloom][floor(v * 1000) & 3]);
    });
    // a tree of blossom or stars, a marble shrine and a spring that pours over the edge all the way down
    const log = top ? B.cherry_log : B.star_log, lv = top ? B.cherry_leaves : B.star_leaves; b.post(-5, 1, 4, 8, log); for (let y = -3; y <= 3; y++) b.disc(-5, 9 + y, 4, Math.sqrt(max(0, 17 - y * y * 1.5)), lv, y > -2 && y < 2 ? 1 : -1); b.post(-5, 1, 4, 9, log);
    b.disc(3, 1, 1, 4, B.marble_bricks); b.each(-1, -3, 7, 5, (x, z) => { if (hypot(x - 3, z - 1) < 4.4) for (let y = 2; y < 7; y++) b.set(x, y, z, 0); }); for (const [x, z] of [[0, -2], [6, -2], [0, 4], [6, 4]]) { b.post(x, 1, z, 5, B.marble); } b.walls(0, 6, -2, 6, 6, 4, B.marble_bricks); b.set(3, 2, 1, B.gold_block); b.chest(3, 3, 1, 'sky', 0); b.set(1, 2, 1, B.lantern, 0); b.set(5, 2, 1, B.lantern, 0);
    b.fill(-1, 1, -10, 1, 1, -6, B.water); b.fill(-2, 0, -11, 2, 0, -5, B.dirt); b.fill(-2, 1, -5, 2, 1, -5, green); b.fill(-2, 1, -10, -2, 1, -6, green); b.fill(2, 1, -10, 2, 1, -6, green);
    b.each(0, -14, 0, -11, (x, z, wx, wz) => { if (z > -14) { b.set(x, 1, z, B.water); b.set(x, 0, z, green); b.set(x, 2, z, 0); } else for (let y = 1; s.y + y > 1; y--) { const id = b.ctx.get(wx, s.y + y, wz); if (id > 0 && s.y + y <= s.ground + 24 && BLOCKS[id].solid && !BLOCKS[id].name.endsWith('_leaves')) break; b.set(x, y, z, B.water); } });
    b.who('butterfly', 0, 4, 4, 4, { spread: 9 }); b.who('rabbit', -2, 3, -2, 2); b.npc('sage', 3, 2, -1);
  },

  // =============================================================== dungeon
  dungeon(b, s) {
    const M = [[B.darkstone_bricks, 0.6], [B.mossy_cobblestone, 0.25], [B.cracked_stone_bricks, 0.15]], F = [[B.stone_tiles, 0.6], [B.mossy_cobblestone, 0.4]];
    const room = (x0, z0, x1, z1, h) => { b.fill(x0, -1, z0, x1, h, z1, M); b.fill(x0 + 1, 0, z0 + 1, x1 - 1, h - 1, z1 - 1, 0); b.fill(x0 + 1, -1, z0 + 1, x1 - 1, -1, z1 - 1, F); };
    room(-6, -6, 6, 6, 5); room(-15, -4, -8, 4, 4); room(8, -4, 15, 4, 4); room(-4, 8, 4, 15, 4);
    b.fill(-8, 0, -1, -6, 2, 1, 0); b.fill(6, 0, -1, 8, 2, 1, 0); b.fill(-1, 0, 6, 1, 2, 8, 0); b.fill(-7, -1, -1, -7, 3, 1, M); b.fill(7, -1, -1, 7, 3, 1, M); b.fill(-1, -1, 7, 1, 3, 7, M); b.fill(-7, 0, 0, -7, 1, 0, 0); b.fill(7, 0, 0, 7, 1, 0, 0); b.fill(0, 0, 7, 0, 1, 7, 0);
    for (const x of [-4, 4]) for (const z of [-4, 4]) { b.post(x, 0, z, 4, B.darkstone_bricks); b.set(x, 2, z + Math.sign(-z), B.torch, z > 0 ? 3 : 1); }
    b.fill(-1, 0, -1, 1, 0, 1, B.darkstone_bricks); b.set(0, 1, 0, B.campfire); b.each(-14, -14, 14, 14, (x, z, wx, wz) => { const v = b.h(wx, 17, wz); if (v < 0.05) { const h = max(abs(x), abs(z)) <= 5 ? 4 : 3; if (b.ctx.get(wx, s.y + h, wz) === 0) b.set(x, h, z, B.cobweb); } else if (v > 0.985 && b.ctx.get(wx, s.y, wz) === 0) b.set(x, 0, z, B.bone_block); });
    b.chest(-14, 0, 0, 'dungeon', 1); b.chest(14, 0, 0, 'dungeon', 3); b.chest(0, 0, 14, 'dungeon', 0); b.set(-14, 0, 2, B.barrel); b.set(-14, 0, -2, B.barrel); b.set(2, 0, 14, B.bookshelf); b.set(-2, 0, 14, B.bookshelf); b.set(-11, 3, 0, B.lantern, 1); b.set(11, 3, 0, B.lantern, 1); b.set(0, 3, 11, B.lantern, 1);
    b.who('bonewalker', 0, 0, 3, 2); b.who('bonewalker', -11, 0, 1, 1); b.who((s.seed & 1) ? 'cave_crawler' : 'shambler', 11, 0, 1, 2); b.who((s.seed & 6) ? 'shambler' : 'cursed_knight', 0, 0, 11, 1); b.npc('prisoner', -5, 0, -5);
  },
};
export function buildLandmark(gen, ctx, s, out) { LANDMARKS[s.type](new LB(gen, ctx, s, out), s); }
// these leave the ground above or below them alone
export const NO_CLEAR = new Set(['mineshaft', 'dungeon', 'brood_den', 'sky_island', 'pirate_ship']);
