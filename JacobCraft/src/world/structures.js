// Deterministic structure generation (runs in the generation worker).
// Structures are planned per 384x384 region, cached, and each chunk builds only the parts inside it.
import { B, BLOCKS } from './blocks.js';
import { BIOME } from './biomes.js';
import { SEA, HEIGHT } from './constants.js';
import { RNG, hash2 } from '../core/noise.js';
import { SB } from './structureBuilder.js';
import { planLandmarks, buildLandmark, LANDMARKS, NO_CLEAR } from './landmarks.js';
import { planDeep, DEEP } from './deep.js';

const REGION = 384;
// Plans are cached per generator: two worlds open in the same page (the title screen's and the player's) must never share them.
const caches = new WeakMap();
const cacheOf = (gen) => { let c = caches.get(gen); if (!c) caches.set(gen, c = { regions: new Map(), plans: new Map() }); return c; };
const touching = (a, b, pad = 0) => !(a[2] + pad < b[0] || a[0] - pad > b[2] || a[3] + pad < b[1] || a[1] - pad > b[3]);

// ---------------------------------------------------------------- styles
const STYLES = {
  plains: { floor: B.oak_planks, wall: B.oak_planks, frame: B.oak_log, base: B.cobblestone, stairs: B.oak_stairs, slab: B.oak_slab, door: B.oak_door, light: B.torch, path: B.dirt_path, accent: B.stripped_oak_log, fence: B.oak_fence, roofTop: B.oak_planks },
  taiga: { floor: B.pine_planks, wall: B.pine_planks, frame: B.pine_log, base: B.cobblestone, stairs: B.pine_stairs, slab: B.pine_slab, door: B.spruce_door, light: B.lantern, path: B.dirt_path, accent: B.pine_log, fence: B.oak_fence, roofTop: B.pine_planks },
  snowy: { floor: B.pine_planks, wall: B.pine_planks, frame: B.pine_log, base: B.stone_bricks, stairs: B.pine_stairs, slab: B.pine_slab, door: B.spruce_door, light: B.glow_lantern, path: B.gravel, accent: B.frost_bricks, fence: B.oak_fence, roofTop: B.snow_block, snow: true },
  desert: { floor: B.sandstone, wall: B.sandstone, frame: B.carved_sandstone, base: B.sandstone, stairs: B.sandstone_stairs, slab: B.sandstone_slab, door: B.oak_door, light: B.torch, path: B.sandstone, accent: B.baked_clay_orange, fence: B.oak_fence, roofTop: B.sandstone, flat: true },
  savanna: { floor: B.teak_planks, wall: B.teak_planks, frame: B.oak_log, base: B.cobblestone, stairs: B.teak_stairs, slab: B.teak_slab, door: B.oak_door, light: B.torch, path: B.dirt_path, accent: B.baked_clay_orange, fence: B.oak_fence, roofTop: B.teak_planks },
  blossom: { floor: B.cherry_planks, wall: B.plaster_white, frame: B.cherry_log, base: B.stone_bricks, stairs: B.cherry_stairs, slab: B.cherry_slab, door: B.oak_door, light: B.lantern, path: B.dirt_path, accent: B.cherry_planks, fence: B.birch_fence, roofTop: B.cherry_planks },
  jungle: { floor: B.teak_planks, wall: B.teak_planks, frame: B.teak_log, base: B.mossy_cobblestone, stairs: B.teak_stairs, slab: B.teak_slab, door: B.oak_door, light: B.lantern, path: B.dirt_path, accent: B.teak_log, fence: B.oak_fence, roofTop: B.teak_planks, vines: true },
};
const VILLAGE_STYLE = {
  [BIOME.PLAINS]: 'plains', [BIOME.FOREST]: 'plains', [BIOME.BIRCH_FOREST]: 'plains', [BIOME.TAIGA]: 'taiga', [BIOME.SNOWY_TAIGA]: 'snowy', [BIOME.TUNDRA]: 'snowy',
  [BIOME.DESERT]: 'desert', [BIOME.SAVANNA]: 'savanna', [BIOME.JUNGLE]: 'jungle', [BIOME.BADLANDS]: 'desert',
  [BIOME.CHERRY_GROVE]: 'blossom', [BIOME.FLOWER_MEADOW]: 'blossom', [BIOME.MAPLE_WOODS]: 'taiga', [BIOME.LAVENDER_FIELDS]: 'plains', [BIOME.MUSHROOM_GLADE]: 'plains', [BIOME.ICE_SPIKES]: 'snowy',
};

const JOBS = ['farmer', 'blacksmith', 'fisher', 'merchant', 'builder', 'hunter', 'librarian', 'healer', 'apprentice'];
const JOB_BLOCK = { farmer: B.hay_bale, blacksmith: B.anvil, fisher: B.barrel, merchant: B.chest, builder: B.crafting_table, hunter: B.barrel, librarian: B.bookshelf, healer: B.sunstone_block, apprentice: B.rune_stone };

// ---------------------------------------------------------------- region planning
function regionStructures(gen, rx, rz) {
  const regionCache = cacheOf(gen).regions;
  const key = rx + ',' + rz;
  let list = regionCache.get(key);
  if (list) return list;
  list = [];
  const T = gen.terrain;
  const r = new RNG(hash2(rx, rz, gen.seed ^ 0x57c1));
  const x0 = rx * REGION, z0 = rz * REGION;
  const pick = (m = 48) => [x0 + m + r.irange(0, REGION - 2 * m), z0 + m + r.irange(0, REGION - 2 * m)];
  const col = (x, z) => T.column(x, z, {});
  // village (several placement attempts per region)
  if (r.next() < 0.9) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const [vx, vz] = pick(70);
      const o = col(vx, vz);
      const style = VILLAGE_STYLE[o.biome];
      if (!style || o.height <= SEA || o.height > SEA + 45 || o.river) continue;
      let mn = 999, mx = -999, wet = 0;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2;
        const c = col(Math.round(vx + Math.cos(a) * 26), Math.round(vz + Math.sin(a) * 26));
        mn = Math.min(mn, c.height); mx = Math.max(mx, c.height);
        if (c.height < SEA) wet++;
      }
      if (mx - mn <= 12 && wet <= 3) { list.push({ type: 'village', x: vx, z: vz, y: o.height + 1, style, seed: r.nextInt(), bbox: [vx - 48, vz - 48, vx + 48, vz + 48] }); break; }
    }
  }
  // ruins
  const nr = r.irange(1, 3);
  for (let i = 0; i < nr; i++) {
    const [x, z] = pick(24);
    const o = col(x, z);
    if (o.height <= SEA || o.biome === BIOME.SNOWY_PEAKS || o.biome === BIOME.VOLCANIC) continue;
    const ancient = o.biome === BIOME.ANCIENT_FOREST;
    list.push({ type: ancient ? 'ancient_ruin' : 'ruin', x, z, y: o.height, seed: r.nextInt(), bbox: [x - 10, z - 10, x + 10, z + 10] });
  }
  // wizard tower
  if (r.next() < 0.38) {
    const [x, z] = pick(40);
    const o = col(x, z);
    const ok = [BIOME.FOREST, BIOME.TAIGA, BIOME.BIRCH_FOREST, BIOME.ANCIENT_FOREST, BIOME.SWAMP, BIOME.PLAINS, BIOME.MOUNTAINS, BIOME.SNOWY_TAIGA, BIOME.STARLIGHT_GROVE, BIOME.CHERRY_GROVE, BIOME.MAPLE_WOODS, BIOME.MUSHROOM_GLADE].includes(o.biome);
    if (ok && o.height > SEA + 1 && o.m < 0.5) list.push({ type: 'wizard_tower', x, z, y: o.height + 1, seed: r.nextInt(), bbox: [x - 6, z - 6, x + 6, z + 6] });
  }
  // shipwreck
  if (r.next() < 0.55) {
    const [x, z] = pick(30);
    const o = col(x, z);
    if (o.height < SEA - 6 && (o.biome === BIOME.OCEAN || o.biome === BIOME.DEEP_OCEAN)) list.push({ type: 'shipwreck', x, z, y: o.height + 1, rot: r.irange(0, 3), seed: r.nextInt(), bbox: [x - 12, z - 12, x + 12, z + 12] });
  }
  // mineshaft
  if (r.next() < 0.4) {
    const [x, z] = pick(60);
    list.push({ type: 'mineshaft', x, z, y: 18 + r.irange(0, 22), seed: r.nextInt(), bbox: [x - 60, z - 60, x + 60, z + 60] });
  }
  // desert temple with the Desert Titan
  if (r.next() < 0.35) {
    const [x, z] = pick(50);
    const o = col(x, z);
    if (o.biome === BIOME.DESERT && o.height > SEA + 1) list.push({ type: 'desert_temple', x, z, y: o.height, seed: r.nextInt(), bbox: [x - 20, z - 20, x + 20, z + 20] });
  }
  // frost spire (Frost Wyrm lair) on snowy peaks
  if (r.next() < 0.45) {
    for (let t = 0; t < 6; t++) {
      const [x, z] = pick(40);
      const o = col(x, z);
      if (o.biome === BIOME.SNOWY_PEAKS && o.height > SEA + 70) { list.push({ type: 'frost_spire', x, z, y: T.surfaceY(x, z, o), seed: r.nextInt(), bbox: [x - 14, z - 14, x + 14, z + 14] }); break; }
    }
  }
  // warden grove in ancient forests
  if (r.next() < 0.5) {
    for (let t = 0; t < 6; t++) {
      const [x, z] = pick(40);
      const o = col(x, z);
      if (o.biome === BIOME.ANCIENT_FOREST && o.height > SEA) { list.push({ type: 'warden_grove', x, z, y: o.height, seed: r.nextInt(), bbox: [x - 16, z - 16, x + 16, z + 16] }); break; }
    }
  }
  // behemoth caldera
  if (r.next() < 0.5) {
    for (let t = 0; t < 6; t++) {
      const [x, z] = pick(50);
      const o = col(x, z);
      if (o.biome === BIOME.VOLCANIC) { list.push({ type: 'caldera', x, z, y: o.height, seed: r.nextInt(), bbox: [x - 18, z - 18, x + 18, z + 18] }); break; }
    }
  }
  // mammoth valley
  if (r.next() < 0.45) {
    for (let t = 0; t < 6; t++) {
      const [x, z] = pick(50);
      const o = col(x, z);
      if ((o.biome === BIOME.TUNDRA || o.biome === BIOME.SNOWY_TAIGA) && o.height > SEA) { list.push({ type: 'mammoth_valley', x, z, y: o.height, seed: r.nextInt(), bbox: [x - 40, z - 40, x + 40, z + 40] }); break; }
    }
  }
  // dragon roost (very rare)
  if (r.next() < 0.12) {
    for (let t = 0; t < 8; t++) {
      const [x, z] = pick(40);
      const o = col(x, z);
      if ((o.biome === BIOME.MOUNTAINS || o.biome === BIOME.SNOWY_PEAKS || o.biome === BIOME.VOLCANIC) && o.height > SEA + 50) { list.push({ type: 'dragon_roost', x, z, y: T.surfaceY(x, z, o), seed: r.nextInt(), bbox: [x - 10, z - 10, x + 10, z + 10] }); break; }
    }
  }
  // airstrip with a hangar and a plane ready to fly
  if (r.next() < 0.62) {
    const open = [BIOME.PLAINS, BIOME.SAVANNA, BIOME.DESERT, BIOME.TUNDRA, BIOME.BADLANDS, BIOME.FOREST, BIOME.BIRCH_FOREST, BIOME.TAIGA, BIOME.SNOWY_TAIGA, BIOME.LAVENDER_FIELDS, BIOME.FLOWER_MEADOW, BIOME.CHERRY_GROVE, BIOME.MAPLE_WOODS, BIOME.ICE_SPIKES];
    for (let t = 0; t < 14; t++) {
      const [x, z] = pick(40), rot = r.irange(0, 3), seed = r.nextInt(), o = col(x, z);
      if (!open.includes(o.biome) || o.height <= SEA || o.height > SEA + 50 || o.river) continue;
      const hs = [], along = rot & 1 ? [1, 0] : [0, 1];
      let ok = true;
      for (let k = -24; k <= 24 && ok; k += 8) for (const w of [-5, 5, 17]) {
        const c = col(x + along[0] * k + (along[1] ? (rot === 2 ? -w : w) : 0), z + along[1] * k + (along[0] ? (rot === 3 ? -w : w) : 0));
        if (c.river || c.height <= SEA || Math.abs(c.height - o.height) > 5) { ok = false; break; }
        hs.push(c.height);
      }
      if (!ok) continue;
      hs.sort((a, b) => a - b);
      list.push({ type: 'airstrip', x, z, y: hs[hs.length >> 1] + 1, rot, seed, bbox: [x - 28, z - 28, x + 28, z + 28] });
      break;
    }
  }
  // a plane that came down in the wild
  if (r.next() < 0.6) {
    for (let t = 0; t < 5; t++) {
      const [x, z] = pick(24), rot = r.irange(0, 3), seed = r.nextInt(), o = col(x, z);
      if (o.height <= SEA + 1 || o.river || o.biome === BIOME.VOLCANIC || o.height > SEA + 70) continue;
      if (Math.abs(col(x + 5, z).height - o.height) > 3 || Math.abs(col(x, z + 5).height - o.height) > 3 || Math.abs(col(x - 5, z).height - o.height) > 3 || Math.abs(col(x, z - 5).height - o.height) > 3) continue;
      list.push({ type: 'plane_wreck', x, z, y: o.height + 1, rot, seed, bbox: [x - 11, z - 11, x + 11, z + 11] });
      break;
    }
  }
  // these two never share their ground with another landmark
  list = list.filter(s => !(s.type === 'airstrip' || s.type === 'plane_wreck') || !list.some(q => q !== s && q.type !== 'mineshaft' && q.type !== 'village' && (q.type !== 'plane_wreck' || s.type === 'plane_wreck') && touching(s.bbox, q.bbox)));
  // Nothing may be built on top of a village: small extras give way, and houses keep clear of the big landmarks.
  const village = list.find(s => s.type === 'village');
  if (village) {
    list = list.filter(s => !(['ruin', 'ancient_ruin', 'wizard_tower', 'airstrip', 'plane_wreck'].includes(s.type) && touching(s.bbox, village.bbox)));
    village.avoid = list.filter(s => s !== village && s.type !== 'mineshaft' && touching(s.bbox, village.bbox)).map(s => s.bbox);
  }
  if (gen.ver >= 3) planDeep(gen, rx, rz, REGION, list, touching);
  if (gen.ver >= 2) planLandmarks(gen, rx, rz, REGION, list, touching);
  const den = list.find(s => s.type === 'brood_den'); // its way in is long: other digging gives way to it
  if (den) list = list.filter(s => s.type !== 'dungeon' || !touching(s.bbox, den.bbox));
  regionCache.set(key, list);
  if (regionCache.size > 64) regionCache.delete(regionCache.keys().next().value);
  return list;
}

function nearbyStructures(gen, x0, z0, x1, z1) {
  const out = [];
  const rx0 = Math.floor((x0 - 64) / REGION), rx1 = Math.floor((x1 + 64) / REGION);
  const rz0 = Math.floor((z0 - 64) / REGION), rz1 = Math.floor((z1 + 64) / REGION);
  for (let rz = rz0; rz <= rz1; rz++) for (let rx = rx0; rx <= rx1; rx++) {
    for (const s of regionStructures(gen, rx, rz)) {
      const b = s.bbox;
      if (b[2] < x0 || b[0] > x1 || b[3] < z0 || b[1] > z1) continue;
      out.push(s);
    }
  }
  return out;
}

export function structureExclusion(gen, x, z) {
  for (const s of nearbyStructures(gen, x, z, x, z)) {
    if (s.type === 'village') {
      const plan = villagePlan(gen, s);
      for (const p of plan.pieces) if (x >= p.bb[0] - 2 && x <= p.bb[2] + 2 && z >= p.bb[1] - 2 && z <= p.bb[3] + 2) return true;
      if (!gen.oldVillages) for (const q of plan.roads) if (x >= q[0] - 1 && x <= q[2] + 1 && z >= q[1] - 1 && z <= q[3] + 1) return true;
    } else if (s.type === 'mammoth_valley' || s.type === 'warden_grove') {
      const r = s.type === 'mammoth_valley' ? 26 : 13;
      if (Math.hypot(x - s.x, z - s.z) < r) return true;
    } else if (!NO_CLEAR.has(s.type)) {
      const b = s.bbox;
      if (x >= b[0] + 2 && x <= b[2] - 2 && z >= b[1] + 2 && z <= b[3] - 2) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- villages
const NAME_A = ['Ar', 'Bel', 'Cor', 'Da', 'El', 'Fen', 'Gar', 'Hal', 'Isa', 'Jor', 'Kel', 'Lin', 'Mar', 'Nel', 'Or', 'Pem', 'Quin', 'Ros', 'Sel', 'Tam', 'Ul', 'Ves', 'Wil', 'Yor', 'Zan', 'Bro', 'Cal', 'Edd', 'Fia', 'Gwen'];
const NAME_B = ['wen', 'ric', 'a', 'den', 'iel', 'ora', 'tho', 'ka', 'mund', 'ette', 'is', 'van', 'ley', 'ro', 'na', 'bert', 'lo', 'mira', 'ton', 'sy', 'dric', 'ina'];
export function villagerName(r) { return r.pick(NAME_A) + r.pick(NAME_B); }

// Roofs and streets. A house picks one roof from its style's list; the eaves and the ridge stay in the style's own wood.
const ROOFS = {
  plains: [B.slate_shingle_stairs, B.clay_shingle_stairs], taiga: [B.slate_shingle_stairs, B.darkstone_brick_stairs], snowy: [B.slate_shingle_stairs, B.darkstone_brick_stairs],
  blossom: [B.slate_shingle_stairs, B.cherry_stairs], savanna: [B.clay_shingle_stairs, B.brick_stairs], jungle: [B.clay_shingle_stairs, B.palm_stairs], desert: [B.blue_tiles, B.teal_tiles, B.clay_shingles],
};
const HEARTH = new Set(['snowy', 'taiga']);
const RUGS = { plains: [B.carpet_red, B.carpet_blue], taiga: [B.carpet_green, B.carpet_red], snowy: [B.carpet_red, B.carpet_blue], blossom: [B.carpet_white], savanna: [B.carpet_red], jungle: [B.carpet_green] };
const FLOWERS = [B.flower_sunpetal, B.flower_rosebell, B.flower_skybloom, B.flower_pinkmallow, B.flower_frostlily];
// [middle lane, edges], both as [block, weight]; lamp: what the street lights stand on
const STREETS = {
  plains: [[[B.dirt_path, 6], [B.gravel, 2]], [[B.cobblestone, 5], [B.mossy_cobblestone, 2], [B.dirt_path, 3]]],
  taiga: [[[B.dirt_path, 5], [B.gravel, 3]], [[B.mossy_cobblestone, 4], [B.cobblestone, 3], [B.dirt_path, 3]]],
  snowy: [[[B.gravel, 5], [B.stone_bricks, 2]], [[B.stone_bricks, 5], [B.cracked_stone_bricks, 2], [B.cobblestone, 2]]],
  desert: [[[B.sandstone, 5], [B.sandstone_bricks, 4]], [[B.sandstone_bricks, 6], [B.carved_sandstone, 1]]],
  savanna: [[[B.dirt_path, 6], [B.gravel, 1]], [[B.mud_bricks, 5], [B.dirt_path, 3]]],
  blossom: [[[B.dirt_path, 4], [B.stone_tiles, 2], [B.gravel, 1]], [[B.stone_bricks, 5], [B.mossy_stone_bricks, 2], [B.dirt_path, 1]]],
  jungle: [[[B.dirt_path, 4], [B.gravel, 2]], [[B.mossy_stone_bricks, 5], [B.mossy_cobblestone, 3], [B.dirt_path, 2]]],
};
const h01 = (x, z, s) => hash2(x, z, s) / 4294967296;
function pickMix(list, v) { let t = 0; for (const q of list) t += q[1]; v *= t; for (const q of list) { if (v < q[1]) return q[0]; v -= q[1]; } return list[0][0]; }
const streetBlock = (gen, name, x, z, edge) => pickMix((STREETS[name] || STREETS.plains)[edge ? 1 : 0], h01(x, z, gen.seed ^ 0x57ee7));

// How high a street runs along its length: the smoothed ground, pulled towards the doorsteps on both sides, climbing at
// most one block per step.
function streetLevel(road, [dx, dz, len], square, ground, houses) {
  const raw = [], prof = [], pins = [[3, square]];
  for (let t = 0; t <= len + 4; t++) raw.push(ground(t));
  for (let t = 0; t <= len; t++) { let sum = 0, n = 0; for (let q = Math.max(0, t - 4); q <= t + 4; q++) { sum += raw[q]; n++; } prof.push(sum / n); }
  for (const t of [...new Set(houses.map(p => p.t))].sort((a, b) => a - b)) { const at = houses.filter(p => p.t === t).map(p => p.y - 1); pins.push([t, (Math.min(...at) + Math.max(...at)) / 2]); }
  const off = pins.map(([t, y]) => y - prof[t]);
  for (let t = len, k = pins.length - 1; t >= 0; t--) {
    while (k > 0 && t < pins[k][0]) k--;
    const n = pins[k + 1], u = n ? Math.max(0, (t - pins[k][0]) / (n[0] - pins[k][0])) : 0;
    prof[t] = t < 4 ? square : Math.max(SEA, Math.round(prof[t] + (n ? off[k] + (off[k + 1] - off[k]) * u : off[k])));
  }
  for (let t = 4; t <= len; t++) prof[t] = Math.max(prof[t - 1] - 1, Math.min(prof[t - 1] + 1, prof[t]));
  Object.assign(road, { dx, dz, len, prof });
  for (const p of houses) p.street = prof[p.t];
}

function villagePlan(gen, s) {
  const planCache = cacheOf(gen).plans;
  const key = s.x + ',' + s.z;
  let plan = planCache.get(key);
  if (plan) return plan;
  const T = gen.terrain;
  const r = new RNG(s.seed);
  const hAt = (x, z) => T.column(x, z, {}).height;
  const pieces = [];
  const roads = [];
  const overl = (bb) => pieces.some(p => !(bb[2] < p.bb[0] - 1 || bb[0] > p.bb[2] + 1 || bb[3] < p.bb[1] - 1 || bb[1] > p.bb[3] + 1)) ||
    roads.some(rd => !(bb[2] < rd[0] || bb[0] > rd[2] || bb[3] < rd[1] || bb[1] > rd[3]));
  // well / plaza in the middle
  const cy = hAt(s.x, s.z) + 1;
  pieces.push({ kind: 'well', x: s.x - 2, z: s.z - 2, y: cy, rot: 0, w: 5, d: 5, bb: [s.x - 2, s.z - 2, s.x + 2, s.z + 2] });
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const order = [0, 1, 2, 3].sort(() => r.next() - 0.5);
  const nRoads = 3 + (r.next() < 0.5 ? 1 : 0);
  const residents = [];
  const jobs = JOBS.slice().sort(() => r.next() - 0.5);
  let jobIdx = 0;
  const kinds = ['small', 'small', 'medium', 'medium', 'large', 'farm', 'farm', 'smithy', 'library', 'hall', 'storage', 'tower'];
  for (let k = 0; k < nRoads; k++) {
    const [dx, dz] = dirs[order[k]];
    const len = 22 + r.irange(0, 16);
    const sx = s.x + dx * 3, sz = s.z + dz * 3;
    const ex = s.x + dx * len, ez = s.z + dz * len;
    const road = [Math.min(sx, ex) - (dz ? 1 : 0), Math.min(sz, ez) - (dx ? 1 : 0), Math.max(sx, ex) + (dz ? 1 : 0), Math.max(sz, ez) + (dx ? 1 : 0)];
    roads.push(road);
    // lots along both sides
    for (let t = 6; t < len - 3; t += 9 + r.irange(0, 3)) {
      for (const side of [-1, 1]) {
        if (r.next() < 0.18) continue;
        const kind = kinds[r.irange(0, kinds.length - 1)];
        const [w, d] = kind === 'small' ? [5, 5] : kind === 'medium' ? [7, 6] : kind === 'large' ? [9, 7] : kind === 'farm' ? [9, 9] : kind === 'smithy' ? [7, 7] : kind === 'library' ? [7, 8] : kind === 'hall' ? [9, 9] : kind === 'storage' ? [7, 6] : [3, 3];
        // perpendicular offset from road
        const px = dz !== 0 ? side : 0, pz = dx !== 0 ? side : 0;
        const along = [s.x + dx * t, s.z + dz * t];
        // front-left corner such that the front faces the road
        const off = 3;
        let ox, oz, rot;
        // rot: front (local -z) must point toward the road (direction -px,-pz)
        if (px === 1) { rot = 3; ox = along[0] + off; oz = along[1] + Math.floor(w / 2); }
        else if (px === -1) { rot = 1; ox = along[0] - off; oz = along[1] - Math.floor(w / 2); }
        else if (pz === 1) { rot = 0; ox = along[0] - Math.floor(w / 2); oz = along[1] + off; }
        else { rot = 2; ox = along[0] + Math.floor(w / 2); oz = along[1] - off; }
        // compute bbox in world
        const pts = [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]].map(([lx, lz]) => {
          switch (rot) { case 0: return [ox + lx, oz + lz]; case 1: return [ox - lz, oz + lx]; case 2: return [ox - lx, oz - lz]; default: return [ox + lz, oz - lx]; }
        });
        const bb = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
        if (overl(bb) || (s.avoid && s.avoid.some(a => touching(bb, a, 2)))) continue;
        // terrain check
        const hc = hAt(Math.round((bb[0] + bb[2]) / 2), Math.round((bb[1] + bb[3]) / 2));
        if (hc < SEA) continue;
        let job = null;
        if (kind === 'farm') job = 'farmer';
        else if (kind === 'smithy') job = 'blacksmith';
        else if (kind === 'library') job = 'librarian';
        else if (kind !== 'tower' && kind !== 'storage' && kind !== 'hall') { job = jobs[jobIdx % jobs.length]; jobIdx++; }
        const piece = { kind, x: ox, z: oz, y: hc + 1, rot, w, d, bb, job, seed: r.nextInt(), t, road };
        pieces.push(piece);
        if (['small', 'medium', 'large', 'library', 'smithy'].includes(kind)) {
          const beds = kind === 'large' ? 2 : 1;
          for (let b = 0; b < beds; b++) {
            const rr = new RNG(piece.seed + b);
            residents.push({ job: job || 'merchant', name: villagerName(rr), house: pieces.length - 1, bed: b, gender: rr.next() < 0.5 ? 0 : 1, look: rr.nextInt() });
          }
        }
      }
    }
    streetLevel(road, [dx, dz, len], cy - 1, (t) => Math.max(SEA, hAt(s.x + dx * t, s.z + dz * t)), pieces.filter(p => p.road === road));
  }
  plan = { s, pieces, roads, residents, cy };
  planCache.set(key, plan);
  if (planCache.size > 32) planCache.delete(planCache.keys().next().value);
  return plan;
}

function buildRoadCell(gen, ctx, x, z, style) {
  if (x < ctx.x0 || x >= ctx.x0 + 16 || z < ctx.z0 || z >= ctx.z0 + 16) return;
  const T = gen.terrain;
  const h = T.column(x, z, {}).height;
  if (h < SEA) { // bridge
    ctx.force(x, SEA, z, style.floor, 0);
    for (let y = SEA + 1; y < SEA + 3; y++) ctx.force(x, y, z, 0, 0);
    return;
  }
  let top = h;
  while (top < HEIGHT - 2 && ctx.get(x, top + 1, z) > 0 && BLOCKS[ctx.get(x, top + 1, z)].solid && top < h + 3) top++;
  ctx.force(x, top, z, style.path, 0);
  for (let y = top + 1; y < top + 4; y++) { const c = ctx.get(x, y, z); if (c > 0 && !BLOCKS[c].name.endsWith('_log')) ctx.force(x, y, z, 0, 0); }
}

// A village street: a worn middle lane between stone edges on one smooth level, bridges with railings over water, lamp
// posts and flowers along both sides.
function buildStreet(gen, ctx, s, plan, rd, style) {
  const { dx, dz, len, prof } = rd, T = gen.terrain, name = s.style;
  const taken = (x, z) => plan.pieces.some(p => x >= p.bb[0] - 1 && x <= p.bb[2] + 1 && z >= p.bb[1] - 1 && z <= p.bb[3] + 1) || plan.roads.some(q => x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3])
    || (s.avoid && s.avoid.some(a => x >= a[0] && x <= a[2] && z >= a[1] && z <= a[3]));
  for (let t = 3; t <= len; t++) for (let c = -2; c <= 2; c++) {
    const x = s.x + dx * t + (dz ? c : 0), z = s.z + dz * t + (dx ? c : 0);
    if (x < ctx.x0 || x >= ctx.x0 + 16 || z < ctx.z0 || z >= ctx.z0 + 16) continue;
    const y = prof[t], h = T.column(x, z, {}).height;
    if (c === -2 || c === 2) {
      if (taken(x, z) || h < SEA || Math.abs(h - y) > 2) continue;
      const g = ctx.get(x, h, z), soil = g === B.grass || g === B.snowy_grass || g === B.dirt || g === B.sand || g === B.moss_block || g === B.forest_floor;
      if (!soil || ctx.get(x, h + 1, z) > 0) continue;
      if (t % 8 === 5 && (t >> 3) % 2 === (c > 0 ? 1 : 0)) {
        ctx.force(x, h + 1, z, style.base, 0); ctx.force(x, h + 2, z, style.fence, 0); ctx.force(x, h + 3, z, style.fence, 0); ctx.force(x, h + 4, z, name === 'snowy' ? B.glow_lantern : B.lantern, 0);
        ctx.clear[((z - ctx.z0) << 4) | (x - ctx.x0)] = 1;
      } else if (g === B.grass && h01(x, z, gen.seed ^ 0xf10) < 0.34) ctx.force(x, h + 1, z, FLOWERS[Math.floor(h01(x, z, gen.seed ^ 0xf11) * FLOWERS.length)], 0);
      continue;
    }
    ctx.clear[((z - ctx.z0) << 4) | (x - ctx.x0)] = 1;
    for (let yy = y + 1; yy <= Math.max(y + 4, Math.min(h + 1, y + 9)); yy++) { const id = ctx.get(x, yy, z); if (id > 0 && !BLOCKS[id].name.endsWith('_leaves')) ctx.force(x, yy, z, 0, 0); }
    if (h < SEA - 1) { // bridge
      ctx.force(x, y, z, style.floor, 0);
      if (c) { ctx.force(x, y + 1, z, style.fence, 0); if (t % 6 === 0) ctx.force(x, y + 2, z, B.lantern, 0); }
      continue;
    }
    ctx.force(x, y, z, streetBlock(gen, name, x, z, c !== 0), 0);
    for (let yy = y - 1; yy > y - 14 && yy > 1; yy--) { const id = ctx.get(x, yy, z); if (id > 0 && BLOCKS[id].solid) { if (id === B.grass || id === B.snowy_grass) ctx.force(x, yy, z, B.dirt, 0); break; } ctx.force(x, yy, z, name === 'desert' ? B.sandstone : B.dirt, 0); }
  }
}

function buildHouse(gen, ctx, p, style, out, plan, pieceIndex, clearOnly) {
  const sb = new SB(ctx, p.x, p.y, p.z, p.rot);
  const { w, d } = p;
  const r = new RNG(p.seed), cosy = gen.ver >= 3 && !gen.oldVillages; // newer worlds: hearths, rugs and shelves
  const H = p.kind === 'large' || p.kind === 'hall' ? 5 : 4;
  const name = plan.s.style, neat = !gen.oldVillages, roofs = ROOFS[name] || ROOFS.plains, roof = cosy && name === 'snowy' && (p.seed >>> 5) % 3 ? B.snowy_pine_stairs : roofs[(p.seed >>> 5) % roofs.length];
  if (neat && gen.ver >= 2 && name !== 'desert') { // newer worlds: every house has its own walls
    const walls = name === 'plains' ? [style.wall, B.plaster_cream, B.timber_frame, B.plaster_white] : name === 'taiga' ? [style.wall, style.wall, B.timber_frame] : name === 'savanna' ? [style.wall, B.plaster_terracotta, B.plaster_cream] : name === 'jungle' ? [style.wall, B.plaster_sage] : [style.wall, B.timber_frame];
    style = Object.assign({}, style, { wall: walls[(p.seed >>> 9) % walls.length] });
  }
  // all the ground is cleared before any house goes up, so that nobody's building work takes a bite out of the roof next door
  if (clearOnly || !neat) { sb.foundation(gen, -1, -1, w, d, style.base); sb.fill(-1, 0, -1, w, H + Math.ceil(w / 2) + 2, d, 0); }
  if (clearOnly) return;
  // floor
  sb.fill(0, -1, 0, w - 1, -1, d - 1, style.floor);
  // walls
  for (let y = 0; y < H; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const edgeX = x === 0 || x === w - 1, edgeZ = z === 0 || z === d - 1;
    if (!edgeX && !edgeZ) continue;
    const corner = edgeX && edgeZ;
    let id = corner ? style.frame : style.wall;
    if (y === 0 && !corner) id = style.base === B.sandstone ? style.wall : style.base;
    // windows
    if (!corner && y === 2 && ((edgeX && z % 2 === 1 && z > 0 && z < d - 1) || (edgeZ && z === d - 1 && x % 2 === 1))) id = B.glass;
    sb.set(x, y, z, id, corner ? 0 : 0);
  }
  // door
  const dx = Math.floor(w / 2);
  sb.set(dx, 0, 0, style.door, 0);
  sb.set(dx, 1, 0, style.door, 8);
  if (H > 4) sb.set(dx, 2, 0, style.wall);
  sb.set(dx, -1, -1, style.path === B.sandstone ? B.sandstone : style.path);
  sb.set(dx, -1, -2, style.path === B.sandstone ? B.sandstone : style.path);
  sb.set(dx, 0, -1, 0); sb.set(dx, 1, -1, 0);
  if (neat) { // the doorstep, and a step up or down to the street
    const step = Math.max(-1, Math.min(1, (p.street ?? p.y - 1) - (p.y - 1)));
    for (const [lz, dy] of [[-1, 0], [-2, step]]) {
      const [wx, wz] = sb.w(dx, lz);
      sb.set(dx, -1 + dy, lz, streetBlock(gen, name, wx, wz, false));
      for (let y = dy; y < 3 + dy; y++) if (y >= 0 || dy < 0) sb.set(dx, y, lz, 0);
      const id = ctx.get(wx, p.y - 2 + dy, wz); if (id === 0 || (id > 0 && (!BLOCKS[id].solid || id === B.grass || id === B.snowy_grass))) sb.set(dx, -2 + dy, lz, name === 'desert' ? B.sandstone : B.dirt);
      if (wx >= ctx.x0 && wx < ctx.x0 + 16 && wz >= ctx.z0 && wz < ctx.z0 + 16) ctx.clear[((wz - ctx.z0) << 4) | (wx - ctx.x0)] = 1;
    }
  }
  // light outside door
  sb.set(dx + 1, 2, -1, B.torch, 1 + 2);
  // roof
  if (style.flat) {
    // stepped adobe roof: a wide ledge, a solid tier on top of it and a raised cap, so it reads as a roof from every side
    sb.fill(-1, H, -1, w, H, d, style.wall);
    sb.fill(0, H + 1, 0, w - 1, H + 1, d - 1, style.wall);
    sb.fill(1, H + 2, 1, w - 2, H + 2, d - 2, neat ? roof : style.slab);
    for (const [x, z] of [[-1, -1], [w, -1], [-1, d], [w, d]]) sb.set(x, H + 1, z, style.slab);
    for (const [x, z] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) { sb.set(x, H + 1, z, style.frame); sb.set(x, H + 2, z, style.slab); }
  } else {
    const half = Math.ceil(w / 2);
    for (let i = 0; i <= half; i++) {
      const y = H + i;
      const xl = -1 + i, xr = w - i;
      if (xl > xr) break;
      for (let z = -1; z <= d; z++) {
        if (xl === xr) { sb.set(xl, y, z, style.slab); continue; }
        const tile = neat && z >= 0 && z < d ? roof : style.stairs;
        sb.set(xl, y, z, tile, 1);
        sb.set(xr, y, z, tile, 3);
        if (style.snow && r.next() < 0.45) { sb.set(xl, y + 1, z, B.snow_layer); }
        if (style.snow && r.next() < 0.45) { sb.set(xr, y + 1, z, B.snow_layer); }
      }
      // gable walls
      if (i > 0 || neat) for (let x = xl + 1; x < xr; x++) { sb.set(x, y, 0, style.wall); sb.set(x, y, d - 1, style.wall); }
      if (xr - xl === 1) for (let z = -1; z <= d; z++) sb.set(xl, y + 1, z, style.slab), sb.set(xr, y + 1, z, style.slab);
    }
    if (neat && w >= 7 && !(cosy && HEARTH.has(name))) for (let y = H + 2; y <= H + 4; y++) sb.set(w - 2, y, d - 2, y === H + 4 ? B.cobblestone_slab : style.base === B.cobblestone ? B.bricks : style.base); // chimney
  }
  if (style.vines) for (let k = 0; k < 6; k++) { const z = r.irange(0, d - 1); sb.setIfAir(-1, r.irange(0, H - 1), z, B.vines, 1); }
  // interior
  const job = p.job;
  // bed against back wall
  const beds = p.kind === 'large' ? 2 : 1;
  const bedPos = [];
  for (let b = 0; b < beds; b++) {
    const bx = 1 + b * 2;
    if (bx >= w - 1) break;
    sb.set(bx, 0, d - 2, B.bed, 2 | 4);
    sb.set(bx, 0, d - 3, B.bed, 2);
    bedPos.push(sb.w(bx, d - 3).concat([p.y]));
  }
  const jb = JOB_BLOCK[job];
  if (jb) {
    sb.set(w - 2, 0, d - 2, jb, 2);
    if (job === 'blacksmith') sb.set(w - 2, 0, d - 3, B.furnace, 3);
    if (job === 'librarian') { for (let z = 1; z < d - 1; z++) sb.set(w - 2, 0, z, B.bookshelf), sb.set(w - 2, 1, z, B.bookshelf); }
  }
  if (w >= 7) sb.set(1, 0, 1, B.crafting_table, 0);
  // chest with loot
  if (r.next() < 0.6) {
    sb.set(w - 2, 0, 1, B.chest, 2);
    const [cx, cz] = sb.w(w - 2, 1);
    if (cx >= ctx.x0 && cx < ctx.x0 + 16 && cz >= ctx.z0 && cz < ctx.z0 + 16) out.push({ type: 'chest', x: cx, y: p.y, z: cz, loot: job === 'blacksmith' ? 'smithy' : job ? 'village_' + job : 'village' });
  }
  // light inside
  sb.set(Math.floor(w / 2), H - 1, Math.floor(d / 2), style.light === B.torch ? B.lantern : style.light, 1);
  if (cosy && !style.flat) {
    // cold country: a stone hearth on the side wall, its brick chimney running up through the roof
    if (HEARTH.has(name)) {
      const hz = [Math.floor(d / 2), 1, 2].find(z => z >= 1 && z < d - 3 && !(z === 1 && w >= 7));
      if (hz) {
        sb.set(1, 0, hz, B.hearth, 1);
        for (let y = 0; y <= H + 2; y++) sb.set(0, y, hz, B.bricks);
        sb.set(-1, H, hz, B.bricks); sb.set(-1, H + 1, hz, B.bricks); sb.set(0, H + 3, hz, B.chimney);
      }
    }
    const rug = RUGS[name] || RUGS.plains;
    for (let x = 2; x <= w - 3; x++) for (let z = 2; z <= Math.max(2, d - 4); z++) if (sb.inChunk(x, z)) sb.setIfAir(x, 0, z, rug[(p.seed >>> 3) % rug.length]);
    if (w >= 7) sb.setIfAir(w - 2, 2, Math.floor(d / 2), B.wall_shelf, 3);
  }
  p.beds = bedPos;
  void plan; void pieceIndex;
}

function buildFarm(gen, ctx, p, style) {
  const sb = new SB(ctx, p.x, p.y, p.z, p.rot);
  const r = new RNG(p.seed);
  sb.foundation(gen, -1, -1, p.w, p.d, B.dirt);
  sb.fill(-1, 0, -1, p.w, 3, p.d, 0);
  const crop = [B.wheat, B.wheat, B.wheat, B.potatoes, B.corn_crop, B.tomatoes, B.carrots, B.carrots][(r.next() * 8) | 0];
  for (let z = 0; z < p.d; z++) for (let x = 0; x < p.w; x++) {
    const border = x === 0 || x === p.w - 1 || z === 0 || z === p.d - 1;
    if (border) { sb.set(x, -1, z, style.frame === B.carved_sandstone ? B.sandstone : B.oak_log, x === 0 || x === p.w - 1 ? 2 : 1); continue; }
    if (x === Math.floor(p.w / 2)) { sb.set(x, -1, z, B.water); continue; }
    sb.set(x, -1, z, B.farmland, 1);
    sb.set(x, 0, z, crop, r.irange(2, 7));
  }
  sb.set(0, 0, 0, B.torch); sb.set(p.w - 1, 0, 0, B.torch);
  sb.set(0, 0, p.d - 1, B.hay_bale); sb.set(p.w - 1, 0, p.d - 1, B.hay_bale);
  p.work = sb.w(Math.floor(p.w / 2) - 1, 1).concat([p.y]);
}

function buildWell(gen, ctx, p, style, plan) {
  const sb = new SB(ctx, p.x, p.y, p.z, 0);
  sb.foundation(gen, -1, -1, 5, 5, style.base);
  sb.fill(-1, 0, -1, 5, 5, 5, 0);
  sb.fill(-1, -1, -1, 5, -1, 5, style.path === B.sandstone ? B.sandstone : B.cobblestone);
  sb.fill(1, -1, 1, 3, 0, 3, style.base);
  sb.fill(2, -3, 2, 2, -1, 2, B.water);
  sb.set(2, 0, 2, B.water);
  sb.set(2, -1, 2, B.water);
  for (const [x, z] of [[1, 1], [3, 1], [1, 3], [3, 3]]) { sb.set(x, 1, z, style.fence); sb.set(x, 2, z, style.fence); }
  sb.fill(1, 3, 1, 3, 3, 3, style.slab);
  if (!gen.oldVillages) { // a paved square with a tiled roof over the well
    const name = plan.s.style, t = ROOFS[name] || ROOFS.plains, tile = t[(plan.s.seed >>> 5) % t.length];
    for (let z = -1; z <= 5; z++) for (let x = -1; x <= 5; x++) {
      const [wx, wz] = sb.w(x, z), rim = x === -1 || z === -1 || x === 5 || z === 5;
      if (wx >= ctx.x0 && wx < ctx.x0 + 16 && wz >= ctx.z0 && wz < ctx.z0 + 16) ctx.clear[((wz - ctx.z0) << 4) | (wx - ctx.x0)] = 1;
      if (x >= 1 && x <= 3 && z >= 1 && z <= 3) continue;
      sb.set(x, -1, z, name === 'desert' ? (rim ? B.sandstone_bricks : B.sandstone) : rim ? B.stone_bricks : pickMix([[B.cobblestone, 5], [B.mossy_cobblestone, 2], [B.gravel, 2]], h01(wx, wz, 77)));
    }
    if (BLOCKS[tile].shape === 4) { for (let q = 0; q <= 4; q++) { sb.set(0, 3, q, tile, 1); sb.set(4, 3, q, tile, 3); sb.set(1, 4, q, tile, 1); sb.set(3, 4, q, tile, 3); sb.set(2, 4, q, style.floor); sb.set(2, 5, q, style.slab); } } else sb.fill(1, 4, 1, 3, 4, 3, tile);
  }
  sb.set(2, 2, 2, B.lantern, 1);
  for (const [x, z] of [[-1, -1], [5, -1], [-1, 5], [5, 5]]) { sb.set(x, 0, z, style.fence); sb.set(x, 1, z, B.lantern); }
}

function buildTower(gen, ctx, p, style) {
  const sb = new SB(ctx, p.x, p.y, p.z, p.rot);
  sb.foundation(gen, 0, 0, 2, 2, style.base);
  sb.fill(0, 0, 0, 2, 9, 2, 0);
  for (const [x, z] of [[0, 0], [2, 0], [0, 2], [2, 2]]) sb.fill(x, 0, z, x, 7, z, style.frame);
  sb.fill(1, 0, 2, 1, 7, 2, style.wall);
  for (let y = 0; y < 8; y++) sb.set(1, y, 1, B.ladder, 0);
  sb.fill(-1, 8, -1, 3, 8, 3, style.floor);
  sb.set(1, 8, 1, 0);
  for (let x = -1; x <= 3; x++) { sb.set(x, 9, -1, style.fence); sb.set(x, 9, 3, style.fence); }
  for (let z = 0; z <= 2; z++) { sb.set(-1, 9, z, style.fence); sb.set(3, 9, z, style.fence); }
  sb.set(-1, 10, -1, B.torch); sb.set(3, 10, 3, B.torch);
}

function buildVillage(gen, ctx, s, out) {
  const plan = villagePlan(gen, s);
  const style = STYLES[s.style];
  const x0 = ctx.x0, z0 = ctx.z0, x1 = x0 + 15, z1 = z0 + 15;
  // roads
  for (const rd of plan.roads) {
    if (rd[2] + 1 < x0 || rd[0] - 1 > x1 || rd[3] + 1 < z0 || rd[1] - 1 > z1) continue;
    if (!gen.oldVillages) { buildStreet(gen, ctx, s, plan, rd, style); continue; }
    for (let z = Math.max(rd[1], z0); z <= Math.min(rd[3], z1); z++) for (let x = Math.max(rd[0], x0); x <= Math.min(rd[2], x1); x++) buildRoadCell(gen, ctx, x, z, style);
  }
  if (!gen.oldVillages) for (const p of plan.pieces) if (!['well', 'farm', 'tower'].includes(p.kind) && !(p.bb[2] + 3 < x0 || p.bb[0] - 3 > x1 || p.bb[3] + 3 < z0 || p.bb[1] - 3 > z1)) buildHouse(gen, ctx, p, style, out, plan, 0, true);
  plan.pieces.forEach((p, i) => {
    const b = p.bb;
    if (b[2] + 3 < x0 || b[0] - 3 > x1 || b[3] + 3 < z0 || b[1] - 3 > z1) {
      // still compute beds for resident data (house geometry) in center chunk
      if (!p.beds && ['small', 'medium', 'large', 'library', 'smithy'].includes(p.kind)) {
        const sb = new SB({ x0: 1e9, z0: 1e9 }, p.x, p.y, p.z, p.rot);
        p.beds = [];
        for (let k = 0; k < (p.kind === 'large' ? 2 : 1); k++) p.beds.push(sb.w(1 + k * 2, p.d - 3).concat([p.y]));
        p.door = sb.w(Math.floor(p.w / 2), -2).concat([p.y]);
      }
      return;
    }
    if (p.kind === 'well') buildWell(gen, ctx, p, style, plan);
    else if (p.kind === 'farm') buildFarm(gen, ctx, p, style);
    else if (p.kind === 'tower') buildTower(gen, ctx, p, style);
    else {
      buildHouse(gen, ctx, p, style, out, plan, i);
      const sb = new SB({ x0: 1e9, z0: 1e9 }, p.x, p.y, p.z, p.rot);
      p.door = sb.w(Math.floor(p.w / 2), -2).concat([p.y]);
    }
  });
  // village record goes with the chunk containing the centre
  if (s.x >= x0 && s.x <= x1 && s.z >= z0 && s.z <= z1) {
    const res = plan.residents.map(rz => {
      const house = plan.pieces[rz.house];
      if (!house.beds) {
        const sb = new SB({ x0: 1e9, z0: 1e9 }, house.x, house.y, house.z, house.rot);
        house.beds = []; for (let k = 0; k < (house.kind === 'large' ? 2 : 1); k++) house.beds.push(sb.w(1 + k * 2, house.d - 3).concat([house.y]));
        house.door = sb.w(Math.floor(house.w / 2), -2).concat([house.y]);
      }
      const bed = house.beds[rz.bed] || house.beds[0];
      const farm = rz.job === 'farmer' ? plan.pieces.find(pp => pp.kind === 'farm') : null;
      const work = farm ? [farm.bb[0] + 2, farm.y, farm.bb[1] + 2] : [Math.round((house.bb[0] + house.bb[2]) / 2), house.y, Math.round((house.bb[1] + house.bb[3]) / 2)];
      return { name: rz.name, job: rz.job, bed: [bed[0], bed[2], bed[1]], door: house.door ? [house.door[0], house.door[2], house.door[1]] : null, work, gender: rz.gender, look: rz.look };
    });
    out.push({ type: 'village', id: s.x + ',' + s.z, x: s.x, y: plan.cy, z: s.z, style: s.style, residents: res, meet: [s.x + 4, plan.cy, s.z] });
  }
}

// ---------------------------------------------------------------- other structures
function buildRuin(gen, ctx, s, out, ancient) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x - 5, s.y, s.z - 5, r.irange(0, 3));
  const wall = ancient ? [B.ancient_bricks, B.mossy_ancient_bricks, B.mossy_ancient_bricks] : [B.stone_bricks, B.cracked_stone_bricks, B.mossy_stone_bricks, B.mossy_cobblestone];
  const w = 9 + r.irange(0, 3), d = 7 + r.irange(0, 3);
  sb.foundation(gen, 0, 0, w - 1, d - 1, ancient ? B.ancient_bricks : B.cobblestone);
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1;
    sb.set(x, -1, z, r.pick(wall));
    if (!edge) { sb.fill(x, 0, z, x, 4, z, 0); if (r.next() < 0.15) sb.set(x, 0, z, r.pick(wall)); continue; }
    const hgt = Math.floor(r.next() * (ancient ? 6 : 4));
    for (let y = 0; y < hgt; y++) sb.set(x, y, z, r.pick(wall));
    for (let y = hgt; y < 6; y++) sb.set(x, y, z, 0);
    if (r.next() < 0.1) sb.setIfAir(x, hgt, z, B.vines, 4);
  }
  if (ancient) {
    sb.set(Math.floor(w / 2), 0, Math.floor(d / 2), B.rune_stone);
    for (const [x, z] of [[1, 1], [w - 2, 1], [1, d - 2], [w - 2, d - 2]]) for (let y = 0; y < 5; y++) sb.set(x, y, z, y === 4 ? B.rune_stone : B.ancient_bricks);
  }
  if (r.next() < 0.75) {
    sb.set(Math.floor(w / 2) + 1, 0, Math.floor(d / 2), B.chest, 0);
    const [cx, cz] = sb.w(Math.floor(w / 2) + 1, Math.floor(d / 2));
    if (cx >= ctx.x0 && cx < ctx.x0 + 16 && cz >= ctx.z0 && cz < ctx.z0 + 16) out.push({ type: 'chest', x: cx, y: s.y, z: cz, loot: ancient ? 'ancient' : 'ruins' });
  }
}

// local x runs from the runway (0) towards the hangar, local z along the runway
function buildAirstrip(gen, ctx, s, out) {
  const r = new RNG(s.seed), sb = new SB(ctx, s.x, s.y, s.z, s.rot), here = (x, z) => sb.inChunk(x, z);
  const L = 24, turf = (x, z) => { const [wx, wz] = sb.w(x, z); return gen.terrain.column(wx, wz, {}); };
  const own = [B.grass, B.sand, B.red_sand, B.snowy_grass, B.dirt, B.gravel, B.forest_floor, B.moss_block];
  // level the ground, keeping its own top layer around the edges
  for (let z = -L - 2; z <= L + 2; z++) for (let x = -6; x <= 21; x++) {
    if (!here(x, z) || (x > 5 && Math.abs(z) > 11)) continue;
    const [wx, wz] = sb.w(x, z);
    let top = B.dirt;
    for (let y = s.y + 9; y > s.y - 9; y--) { const id = ctx.get(wx, y, wz); if (own.includes(id)) { top = id; break; } }
    sb.foundation(gen, x, z, x, z, top === B.sand || top === B.red_sand ? top : B.dirt);
    for (let y = 0; y < 13; y++) sb.set(x, y, z, 0);
    const edge = Math.abs(x) === 4 && Math.abs(z) <= L, road = Math.abs(x) <= 3 && Math.abs(z) <= L, apron = x >= 4 && x <= 9 && Math.abs(z) <= 5;
    let id = top;
    if (road) {
      id = B.polished_darkstone;
      if (x === 0 && ((z + 60) % 5) < 3 && Math.abs(z) < L - 5) id = B.plaster_white;
      else if (Math.abs(z) >= L - 3 && Math.abs(z) < L && (x & 1)) id = B.plaster_white;
    } else if (edge) id = B.gravel; else if (apron) id = B.stone_tiles;
    sb.set(x, -1, z, id);
    if (edge && ((z + 60) % 8) === 0) sb.set(x, 0, z, B.lantern, 4);
  }
  // hangar: open towards the runway, with a round roof
  const X0 = 9, X1 = 19, H = 5;
  for (let z = -7; z <= 7; z++) for (let x = X0; x <= X1; x++) {
    if (!here(x, z)) continue;
    const side = Math.abs(z) === 7, back = x === X1, rise = Math.abs(z) <= 2 ? 3 : Math.abs(z) <= 4 ? 2 : Math.abs(z) <= 6 ? 1 : 0;
    sb.set(x, -1, z, (x + z) & 1 ? B.stone_tiles : B.smooth_stone);
    if (side || back) for (let y = 0; y < H + (back ? rise : 0); y++) sb.set(x, y, z, side && (x - X0) % 5 === 0 ? B.oak_log : y === 2 && ((side && (x - X0) % 5 !== 0 && x < X1) || (back && Math.abs(z) % 3 === 1)) ? B.glass : y === 0 ? B.bricks : B.timber_frame);
    sb.set(x, H + rise, z, B.slate_shingles);
    if (rise && [2, 4, 6].includes(Math.abs(z))) sb.set(x, H + rise - 1, z, B.slate_shingles);
    if (x === X0 && Math.abs(z) < 7) sb.set(x, H + rise, z, Math.abs(z) < 2 ? B.wool_yellow : B.wool_red);
    if (x === X0 + 5 && z === 0) { sb.set(x, H + rise - 1, z, B.oak_fence); sb.set(x, H + rise - 2, z, B.lantern, 0); }
  }
  for (const [x, y, z, id] of [[X1 - 1, 0, -6, B.barrel], [X1 - 1, 1, -6, B.barrel], [X1 - 2, 0, -6, B.barrel], [X1 - 1, 0, -5, B.crate], [X1 - 1, 0, 6, B.crafting_table], [X1 - 1, 0, 4, B.anvil], [X0 + 2, 0, 6, B.crate], [X0 + 2, 1, 6, B.crate], [X0 + 3, 0, 6, B.barrel], [X0 + 1, 2, -6, B.torch], [X0 + 1, 2, 6, B.torch]]) if (here(x, z)) sb.set(x, y, z, id, id === B.torch ? 0 : 1);
  for (const z of [-6, 6]) if (here(X0 + 1, z)) { sb.set(X0 + 1, 0, z, B.oak_fence); sb.set(X0 + 1, 1, z, B.oak_fence); }
  // windsock
  if (here(7, -9)) { for (let y = 0; y < 5; y++) sb.set(7, y, -9, B.oak_fence); }
  for (let k = 0; k < 4; k++) if (here(7, -10 - k)) sb.set(7, 4, -10 - k, k & 1 ? B.wool_white : B.wool_orange);
  if (here(X1 - 1, 5)) { sb.set(X1 - 1, 0, 5, B.chest, 1); const [cx, cz] = sb.w(X1 - 1, 5); out.push({ type: 'chest', x: cx, y: s.y, z: cz, loot: 'airstrip' }); }
  if (here(8, 4)) { const [nx, nz] = sb.w(8, 4); out.push({ type: 'npc', role: 'pilot', x: nx, y: s.y, z: nz, seed: s.seed >>> 0 }); }
  if (here(13, 0)) { const [px, pz] = sb.w(13, 0); out.push({ type: 'plane', kind: r.next() < 0.45 ? 'warbird' : 'biplane', x: px + 0.5, y: s.y, z: pz + 0.5, yaw: Math.PI / 2 - s.rot * Math.PI / 2, paint: r.pick(['red', 'blue', 'yellow', 'green', 'orange', 'white', 'purple', 'black']) }); }
}

function buildPlaneWreck(gen, ctx, s, out) {
  const r = new RNG(s.seed), sb = new SB(ctx, s.x, s.y, s.z, s.rot), here = (x, z) => sb.inChunk(x, z);
  // a scorched bowl with a furrow ploughed behind it
  for (let z = -6; z <= 11; z++) for (let x = -6; x <= 6; x++) {
    if (!here(x, z)) continue;
    const d = Math.hypot(x, z), trench = z > 0 && Math.abs(x) <= 1, n = r.next();
    if (d > 5.6 + ((x * 7 + z * 13) & 3) * 0.3 && !trench) continue;
    sb.foundation(gen, x, z, x, z, B.dirt);
    for (let y = 0; y < 7; y++) sb.set(x, y, z, 0);
    if (d < 4 || trench) sb.set(x, -1, z, 0);
    const m = (x * 31 + z * 17 + (n * 5 | 0)) & 7;
    sb.set(x, d < 4 || trench ? -2 : -1, z, m < 2 ? B.scorched_stone : m < 4 ? B.ash : m === 4 ? B.gravel : B.dirt);
  }
  for (const [x, y, z, id] of [[4, -1, 1, B.oak_planks], [-3, -1, 4, B.oak_slab], [5, 0, -1, B.wool_red], [-5, 0, 2, B.oak_fence], [1, -1, 8, B.wool_white], [-1, -1, 6, B.oak_slab], [3, -1, -3, B.campfire]]) if (here(x, z)) sb.set(x, y, z, id, 0);
  if (here(-4, -1)) { sb.set(-4, 0, -1, B.chest, 0); sb.set(-4, -1, -1, B.dirt); const [cx, cz] = sb.w(-4, -1); out.push({ type: 'chest', x: cx, y: s.y, z: cz, loot: 'plane_wreck' }); }
  if (here(0, 0)) { const [px, pz] = sb.w(0, 0); out.push({ type: 'plane', kind: (s.seed >>> 4) % 4 === 0 ? 'warbird' : 'biplane', x: px + 0.5, y: s.y - 1, z: pz + 0.5, yaw: -s.rot * Math.PI / 2, paint: ['red', 'blue', 'yellow', 'green', 'gray', 'brown'][(s.seed >>> 8) % 6], broken: true }); }
}

function buildWizardTower(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x - 3, s.y, s.z - 3, r.irange(0, 3));
  const H = 22 + r.irange(0, 6);
  const W = 7;
  sb.foundation(gen, -1, -1, W, W, B.stone_bricks);
  for (let y = 0; y < H; y++) for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const cornerCut = (x === 0 || x === W - 1) && (z === 0 || z === W - 1);
    if (cornerCut) continue;
    const edge = x === 0 || z === 0 || x === W - 1 || z === W - 1;
    if (!edge) { sb.set(x, y, z, 0); continue; }
    let id = r.next() < 0.15 ? B.mossy_stone_bricks : (y % 6 === 5 ? B.marble_bricks : B.stone_bricks);
    if (y % 6 === 2 && (x === 3 || z === 3)) id = B.glass;
    sb.set(x, y, z, id);
  }
  // floors every 6 with ladder hole
  for (let f = 0; f * 6 < H; f++) {
    const y = f * 6 - 1;
    for (let z = 1; z < W - 1; z++) for (let x = 1; x < W - 1; x++) sb.set(x, y, z, f === 0 ? B.marble : B.oak_planks);
    sb.set(1, y, 1, f === 0 ? B.marble : 0);
    for (let k = 0; k < 6 && y + k + 1 < H; k++) if (f * 6 + k < H - 1) sb.set(1, y + 1 + k, 1, B.ladder, 0);
    sb.set(3, y + 4, 3, B.lantern, 1);
    if (f > 0) { sb.set(5, y + 1, 5, B.bookshelf); sb.set(5, y + 2, 5, B.bookshelf); sb.set(4, y + 1, 5, B.bookshelf); }
  }
  // entrance
  sb.set(3, 0, 0, B.oak_door, 0); sb.set(3, 1, 0, B.oak_door, 8);
  sb.set(3, -1, -1, B.dirt_path);
  // roof cone
  for (let i = 0; i < 6; i++) {
    const rr = 4 - Math.floor(i * 0.7);
    for (let z = 3 - rr; z <= 3 + rr; z++) for (let x = 3 - rr; x <= 3 + rr; x++) {
      if (Math.abs(x - 3) + Math.abs(z - 3) > rr + 1) continue;
      if (Math.abs(x - 3) === rr || Math.abs(z - 3) === rr || Math.abs(x - 3) + Math.abs(z - 3) >= rr) sb.set(x, H + i, z, B.purple_wool_roof);
    }
  }
  sb.set(3, H + 4, 3, B.purple_wool_roof); sb.set(3, H + 5, 3, B.purple_wool_roof);
  sb.set(3, H + 6, 3, B.rune_stone); sb.set(3, H + 7, 3, B.glow_lantern);
  // top room: wizard's study
  const top = Math.floor((H - 1) / 6) * 6;
  sb.set(5, top, 1, B.rune_stone); sb.set(4, top, 1, B.chest, 0);
  const [cx, cz] = sb.w(4, 1);
  if (cx >= ctx.x0 && cx < ctx.x0 + 16 && cz >= ctx.z0 && cz < ctx.z0 + 16) out.push({ type: 'chest', x: cx, y: s.y + top, z: cz, loot: 'wizard' });
  const [wx, wz] = sb.w(3, 3);
  if (wx >= ctx.x0 && wx < ctx.x0 + 16 && wz >= ctx.z0 && wz < ctx.z0 + 16) out.push({ type: 'wizard', x: wx + 0.5, y: s.y + top, z: wz + 0.5, id: 'wiz' + s.x + ',' + s.z, seed: s.seed });
}

function buildShipwreck(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x - 3, s.y, s.z - 8, s.rot);
  const L = 17;
  sb.foundation(gen, 0, 0, 6, L - 1, B.sand);
  for (let z = 0; z < L; z++) {
    const t = z / (L - 1);
    const half = Math.round(3 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)));
    for (let x = 3 - half; x <= 3 + half; x++) {
      const broken = r.next() < 0.18;
      if (!broken) sb.set(x, 0, z, B.oak_planks);
      if (x === 3 - half || x === 3 + half) for (let y = 1; y <= 2 + (half > 2 ? 1 : 0); y++) if (r.next() > 0.25) sb.set(x, y, z, y === 1 ? B.oak_log : B.oak_planks, 2);
    }
  }
  for (let y = 1; y < 6 + r.irange(0, 4); y++) sb.set(3, y, 7, B.oak_log);
  sb.set(3, 1, 12, B.chest, 0);
  const [cx, cz] = sb.w(3, 12);
  if (cx >= ctx.x0 && cx < ctx.x0 + 16 && cz >= ctx.z0 && cz < ctx.z0 + 16) out.push({ type: 'chest', x: cx, y: s.y + 1, z: cz, loot: 'shipwreck' });
  void gen;
}

function buildMineshaft(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  // corridors: a cross with branches, built procedurally as segments
  const segs = [];
  const walk = (x, z, dx, dz, len, depth) => {
    for (let i = 0; i < len; i++) {
      segs.push([x, z, dx, dz, i]);
      x += dx; z += dz;
    }
    if (depth < 3) {
      for (let k = 0; k < 2; k++) if (r.next() < 0.6) {
        const nd = r.next() < 0.5 ? [dz, dx] : [-dz, -dx];
        walk(x - dx * r.irange(2, len - 2), z - dz * r.irange(2, len - 2), nd[0], nd[1], r.irange(12, 30), depth + 1);
      }
    }
  };
  walk(s.x, s.z, 1, 0, r.irange(20, 40), 0);
  walk(s.x, s.z, -1, 0, r.irange(20, 40), 0);
  walk(s.x, s.z, 0, 1, r.irange(20, 40), 0);
  const y = s.y;
  const T = gen.terrain;
  const late = gen.ver >= 3; // newer worlds: rails, props under the walkways, and a crawler nest or two wrapped in webs
  const sr = new RNG(s.seed ^ 0x5a5a), nests = [], mine = (x, z) => x >= ctx.x0 && x < ctx.x0 + 16 && z >= ctx.z0 && z < ctx.z0 + 16;
  if (late) { nests.push(sr.irange(12, Math.max(13, segs.length - 1))); if (segs.length > 60 && sr.next() < 0.6) nests.push(sr.irange(12, segs.length - 1)); }
  let si = -1;
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16 && T.column(s.x, s.z, {}).height > Math.max(y + 7, SEA)) out.push({ type: 'npc', role: 'oldminer', x: s.x, y, z: s.z, seed: s.seed >>> 0 });
  for (const [x, z, dx, dz, i] of segs) {
    si++;
    if (x < ctx.x0 - 2 || x > ctx.x0 + 17 || z < ctx.z0 - 2 || z > ctx.z0 + 17) continue;
    const surf = T.column(x, z, {}).height;
    if (y + 7 >= surf || surf < SEA) continue;
    const px = dz, pz = dx; // perpendicular
    for (let w = -1; w <= 1; w++) for (let h = 0; h < 3; h++) ctx.force(x + px * w, y + h, z + pz * w, 0, 0);
    for (let w = -1; w <= 1; w++) { const b = ctx.get(x + px * w, y - 1, z + pz * w); if (b === 0 || b === B.lava || b === B.water) { ctx.force(x + px * w, y - 1, z + pz * w, B.oak_planks, 0);
      if (late && w !== 0 && i % 5 === 0) for (let k = 2; k < 30; k++) { const c = ctx.get(x + px * w, y - k, z + pz * w); if (c === -1 || (c !== 0 && c !== B.water && c !== B.lava && BLOCKS[c].solid)) break; ctx.force(x + px * w, y - k, z + pz * w, B.oak_fence, 0); } } }
    if (late && i > 1 && sr.next() < 0.8) ctx.force(x, y, z, B.rail, dx !== 0 ? 1 : 0); // with gaps where they have rotted away
    if (i % 5 === 0) {
      ctx.force(x + px, y, z + pz, B.oak_fence, 0); ctx.force(x + px, y + 1, z + pz, B.oak_fence, 0);
      ctx.force(x - px, y, z - pz, B.oak_fence, 0); ctx.force(x - px, y + 1, z - pz, B.oak_fence, 0);
      for (let w = -1; w <= 1; w++) ctx.force(x + px * w, y + 2, z + pz * w, B.oak_planks, 0);
      if (r.next() < 0.3) { if (late) ctx.force(x, y + 1, z, B.lantern, 1); else ctx.force(x, y + 1, z, B.torch, 0); }
    }
    if (nests.includes(si) && mine(x, z)) { ctx.force(x, y, z, B.monster_spawner, 0); out.push({ type: 'spawner', x, y, z, mob: 'cave_crawler' }); }
    if (nests.some(k => k !== si && Math.abs(k - si) < 6) && sr.next() < 0.5) ctx.force(x + px * sr.irange(-1, 1), y + sr.irange(0, 2), z + pz * sr.irange(-1, 1), B.cobweb, 0);
    if (r.next() < 0.04) ctx.force(x + px * (r.next() < 0.5 ? 1 : -1), y + 2, z + pz, B.cobweb, 0);
    if (r.next() < 0.012 && x >= ctx.x0 && x < ctx.x0 + 16 && z >= ctx.z0 && z < ctx.z0 + 16) {
      ctx.force(x + px, y, z + pz, B.chest, 0);
      if (x + px >= ctx.x0 && x + px < ctx.x0 + 16 && z + pz >= ctx.z0 && z + pz < ctx.z0 + 16) out.push({ type: 'chest', x: x + px, y, z: z + pz, loot: 'mineshaft' });
    }
  }
}

function buildDesertTemple(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x - 10, s.y - 2, s.z - 10, 0);
  sb.foundation(gen, 0, 0, 20, 20, B.sandstone);
  // pyramid (partially buried)
  for (let i = 0; i < 10; i++) {
    for (let z = i; z <= 20 - i; z++) for (let x = i; x <= 20 - i; x++) {
      const edge = x === i || z === i || x === 20 - i || z === 20 - i;
      if (edge) sb.set(x, i, z, (x + z + i) % 7 === 0 ? B.cursed_sandstone : (i % 3 === 0 ? B.carved_sandstone : B.sandstone));
      else if (i < 9) sb.set(x, i, z, 0);
    }
  }
  sb.set(10, 10, 10, B.cursed_sandstone);
  // entrance tunnel on the north side
  for (let z = -2; z <= 1; z++) for (let y = 2; y < 5; y++) for (let x = 9; x <= 11; x++) sb.set(x, y, z, 0);
  for (let x = 8; x <= 12; x++) { sb.set(x, 5, -2, B.carved_sandstone); }
  // hall floor
  for (let z = 1; z < 20; z++) for (let x = 1; x < 20; x++) sb.set(x, 1, z, (x + z) % 2 ? B.sandstone : B.carved_sandstone);
  sb.set(10, 1, 10, 0);
  // stair shaft down to the titan's chamber
  for (let k = 0; k < 14; k++) { sb.set(10, 1 - k, 10, 0); sb.set(10, 1 - k, 11, B.ladder, 0); }
  // underground chamber (arena)
  const cy = -16;
  for (let y = cy; y < cy + 12; y++) for (let z = -2; z <= 22; z++) for (let x = -2; x <= 22; x++) {
    const dx = x - 10, dz = z - 10;
    const d = Math.hypot(dx, dz);
    if (d > 12.5) continue;
    const shell = d > 11.5 || y === cy || y === cy + 11;
    sb.set(x, y, z, shell ? (r.next() < 0.1 ? B.cursed_sandstone : B.sandstone) : 0);
  }
  for (const [x, z] of [[4, 4], [16, 4], [4, 16], [16, 16]]) for (let y = cy + 1; y < cy + 11; y++) sb.set(x, y, z, y % 3 === 0 ? B.cursed_sandstone : B.carved_sandstone);
  for (const [x, z] of [[10, 2], [2, 10], [18, 10], [10, 18]]) sb.set(x, cy + 3, z, B.torch);
  for (const [x, z] of [[8, 18], [12, 18]]) {
    sb.set(x, cy + 1, z, B.chest, 0);
    const [cx, cz] = sb.w(x, z);
    if (cx >= ctx.x0 && cx < ctx.x0 + 16 && cz >= ctx.z0 && cz < ctx.z0 + 16) out.push({ type: 'chest', x: cx, y: s.y - 2 + cy + 1, z: cz, loot: 'temple' });
  }
  const [bx, bz] = sb.w(10, 12);
  if (bx >= ctx.x0 && bx < ctx.x0 + 16 && bz >= ctx.z0 && bz < ctx.z0 + 16) out.push({ type: 'boss', kind: 'desert_titan', x: bx + 0.5, y: s.y - 2 + cy + 1, z: bz + 0.5, id: 'titan' + s.x + ',' + s.z });
}

function buildFrostSpire(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x, s.y, s.z, 0);
  // ring of tall ice spikes and an icy platform
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + r.next() * 0.3;
    const rad = 9 + r.next() * 3;
    const x = Math.round(Math.cos(a) * rad), z = Math.round(Math.sin(a) * rad);
    const h = 8 + r.irange(0, 14);
    sb.foundation(gen, x - 2, z - 2, x + 2, z + 2, B.frost_ice);
    for (let y = -2; y < h; y++) {
      const w = Math.max(0, Math.floor((1 - y / h) * 2.2));
      for (let dz = -w; dz <= w; dz++) for (let dx = -w; dx <= w; dx++) if (Math.abs(dx) + Math.abs(dz) <= w) sb.set(x + dx, y, z + dz, y > h - 3 ? B.ice_spike : B.frost_ice);
    }
  }
  sb.foundation(gen, -7, -7, 7, 7, B.packed_snow || B.snow_block);
  for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) if (x * x + z * z < 52) { sb.set(x, -1, z, B.frost_bricks); for (let y = 0; y < 8; y++) sb.set(x, y, z, 0); }
  sb.set(0, 0, 0, B.glow_lantern);
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16) out.push({ type: 'boss', kind: 'frost_wyrm', x: s.x + 0.5, y: s.y + 1, z: s.z + 0.5, id: 'wyrm' + s.x + ',' + s.z });
}

function buildWardenGrove(gen, ctx, s, out) {
  const r = new RNG(s.seed);
  const sb = new SB(ctx, s.x, s.y + 1, s.z, 0);
  // circle of standing stones and a heartwood shrine
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2;
    const x = Math.round(Math.cos(a) * 12), z = Math.round(Math.sin(a) * 12);
    sb.foundation(gen, x, z, x, z, B.mossy_ancient_bricks);
    for (let y = -1; y < 4 + (k % 3); y++) sb.set(x, y, z, y === 3 + (k % 3) - 1 ? B.rune_stone : B.mossy_ancient_bricks);
  }
  for (let z = -10; z <= 10; z++) for (let x = -10; x <= 10; x++) if (x * x + z * z < 100) { sb.set(x, -1, z, r.next() < 0.6 ? B.moss_block : B.forest_floor); for (let y = 0; y < 3; y++) { const c = [x, z]; void c; } }
  for (let y = -1; y < 3; y++) sb.set(0, y, 0, B.heartwood, 0);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sb.setIfAir(x, 0, z, B.glowcap);
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16) out.push({ type: 'boss', kind: 'forest_warden', x: s.x + 0.5, y: s.y + 1, z: s.z + 3.5, id: 'warden' + s.x + ',' + s.z });
}

function buildCaldera(gen, ctx, s, out) {
  const sb = new SB(ctx, s.x, s.y, s.z, 0);
  sb.foundation(gen, -16, -16, 16, 16, B.basalt);
  for (let z = -16; z <= 16; z++) for (let x = -16; x <= 16; x++) {
    const d = Math.hypot(x, z);
    if (d > 16) continue;
    if (d > 13) { for (let y = 0; y < 4 + Math.round((d - 13) * 2); y++) sb.set(x, y, z, B.volcanic_bricks); continue; }
    sb.set(x, -1, z, d < 4 ? B.lava : (d < 6 ? B.magma : B.basalt));
    for (let y = 0; y < 14; y++) sb.set(x, y, z, 0);
  }
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16) out.push({ type: 'boss', kind: 'volcanic_behemoth', x: s.x + 8.5, y: s.y, z: s.z + 0.5, id: 'behemoth' + s.x + ',' + s.z });
}

function buildMammothValley(gen, ctx, s, out) {
  // giant footprints leading toward the den, plus old bones
  const r = new RNG(s.seed);
  const T = gen.terrain;
  const a = r.next() * Math.PI * 2;
  for (let k = 3; k < 14; k++) {
    const px = Math.round(s.x + Math.cos(a) * k * 3 + (k % 2 ? 1.5 : -1.5) * Math.sin(a));
    const pz = Math.round(s.z + Math.sin(a) * k * 3 - (k % 2 ? 1.5 : -1.5) * Math.cos(a));
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = px + dx, z = pz + dz;
      if (x < ctx.x0 || x >= ctx.x0 + 16 || z < ctx.z0 || z >= ctx.z0 + 16) continue;
      const h = T.column(x, z, {}).height;
      ctx.force(x, h, z, B.mammoth_trail, 0);
      if (ctx.get(x, h + 1, z) === B.snow_layer) ctx.force(x, h + 1, z, 0, 0);
    }
  }
  // an ancient half-buried skeleton (spine + ribs), all from one base height so nothing floats
  const bx = s.x + 6, bz = s.z - 5;
  let base = 999;
  for (let i = 0; i < 9; i++) for (let dz = -3; dz <= 3; dz++) base = Math.min(base, T.column(bx + i, bz + dz, {}).height);
  const put = (x, y, z) => {
    if (x < ctx.x0 || x >= ctx.x0 + 16 || z < ctx.z0 || z >= ctx.z0 + 16) return;
    ctx.force(x, y, z, B.bone_block, 0);
  };
  for (let i = 0; i < 9; i++) put(bx + i, base + 3, bz);
  // ribs: continuous arcs from the spine down to the ground on both sides (every block shares a face with the next)
  for (let i = 1; i < 8; i += 2) {
    let prev = base;
    for (let dz = -3; dz <= 3; dz++) {
      const y = base + Math.round(Math.sqrt(Math.max(0, 9.5 - dz * dz)));
      for (let yy = Math.min(prev, y); yy <= Math.max(prev, y); yy++) put(bx + i, yy, bz + dz);
      prev = y;
    }
  }
  // skull and tusks
  for (let x = bx - 2; x <= bx - 1; x++) for (let y = base + 1; y <= base + 3; y++) for (let dz = -1; dz <= 1; dz++) if (!(dz !== 0 && y === base + 3)) put(x, y, bz + dz);
  for (const dz of [-1, 1]) { put(bx - 3, base + 1, bz + dz); put(bx - 4, base + 1, bz + dz); put(bx - 4, base + 2, bz + dz); }
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16) out.push({ type: 'boss', kind: 'woolly_mammoth', x: s.x + 0.5, y: s.y + 1, z: s.z + 0.5, id: 'mammoth' + s.x + ',' + s.z });
}

function buildDragonRoost(gen, ctx, s, out) {
  const sb = new SB(ctx, s.x, s.y + 1, s.z, 0);
  sb.foundation(gen, -5, -5, 5, 5, B.scorched_stone);
  for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) {
    const d = Math.hypot(x, z);
    if (d > 5) continue;
    sb.set(x, -1, z, B.dragon_nest);
    if (d > 3.5) sb.set(x, 0, z, B.bone_block);
    for (let y = d > 3.5 ? 1 : 0; y < 6; y++) sb.set(x, y, z, 0);
  }
  if (s.x >= ctx.x0 && s.x < ctx.x0 + 16 && s.z >= ctx.z0 && s.z < ctx.z0 + 16) out.push({ type: 'dragon', x: s.x + 0.5, y: s.y + 1, z: s.z + 0.5, id: 'dragon' + s.x + ',' + s.z, seed: s.seed });
}

// ---------------------------------------------------------------- entry
export function placeStructures(gen, ctx, cx, cz) {
  const out = [];
  const x0 = cx * 16, z0 = cz * 16;
  ctx.clear = new Uint8Array(256); // columns that snow must not cover
  // structure builders need unrestricted writes inside the chunk
  ctx.force = (wx, wy, wz, id, m) => {
    const lx = wx - x0, lz = wz - z0;
    if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || wy < 1 || wy >= HEIGHT) return;
    const i = (wy << 8) | (lz << 4) | lx;
    ctx.blocks[i] = id; ctx.meta[i] = m || 0;
  };
  for (const s of nearbyStructures(gen, x0, z0, x0 + 15, z0 + 15)) {
    try {
      switch (s.type) {
        case 'village': buildVillage(gen, ctx, s, out); break;
        case 'ruin': buildRuin(gen, ctx, s, out, false); break;
        case 'ancient_ruin': buildRuin(gen, ctx, s, out, true); break;
        case 'wizard_tower': buildWizardTower(gen, ctx, s, out); break;
        case 'shipwreck': buildShipwreck(gen, ctx, s, out); break;
        case 'mineshaft': buildMineshaft(gen, ctx, s, out); break;
        case 'desert_temple': buildDesertTemple(gen, ctx, s, out); break;
        case 'frost_spire': buildFrostSpire(gen, ctx, s, out); break;
        case 'warden_grove': buildWardenGrove(gen, ctx, s, out); break;
        case 'caldera': buildCaldera(gen, ctx, s, out); break;
        case 'mammoth_valley': buildMammothValley(gen, ctx, s, out); break;
        case 'dragon_roost': buildDragonRoost(gen, ctx, s, out); break;
        case 'airstrip': buildAirstrip(gen, ctx, s, out); break;
        case 'plane_wreck': buildPlaneWreck(gen, ctx, s, out); break;
        default: if (DEEP[s.type]) DEEP[s.type](gen, ctx, s, out); else if (LANDMARKS[s.type]) buildLandmark(gen, ctx, s, out);
      }
    } catch (e) { console.error('structure build failed', s.type, e); }
  }
  return out;
}

export function villageAt(gen, x, z) { const s = nearbyStructures(gen, x, z, x, z).find(q => q.type === 'village'); return s && villagePlan(gen, s); }
export function villageNear(gen, cx, cz) { return nearbyStructures(gen, cx * 16 - 2, cz * 16 - 2, cx * 16 + 17, cz * 16 + 17).some(s => s.type === 'village'); }

export function landmarksNear(gen, x, z, radius) { return nearbyStructures(gen, x - radius, z - radius, x + radius, z + radius); }
// Working out what stands in a patch of land takes a moment. This does one patch per call and says true once everything in
// reach is known, so whoever asks often (the journal) never has to wait for several at once.
export function planAhead(gen, x, z, radius) {
  const known = cacheOf(gen).regions, a = Math.floor((x - radius - 64) / REGION), b = Math.floor((x + radius + 64) / REGION), c = Math.floor((z - radius - 64) / REGION), d = Math.floor((z + radius + 64) / REGION);
  for (let rz = c; rz <= d; rz++) for (let rx = a; rx <= b; rx++) if (!known.has(rx + ',' + rz)) { regionStructures(gen, rx, rz); return false; }
  return true;
}
// For /locate: list structures near a position
export function locateStructures(gen, x, z, radius) {
  return nearbyStructures(gen, x - radius, z - radius, x + radius, z + radius).filter(s => s.type !== 'den_mouth').map(s => ({ type: s.type, x: s.mouth ? s.mouth[0] : s.x, z: s.mouth ? s.mouth[1] : s.z }));
}
