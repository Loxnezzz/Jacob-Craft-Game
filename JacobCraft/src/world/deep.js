// The deep and the buried places of newer worlds (ver 3): the Sunken Pyramid, the Broodmother's den, spawner rooms
// in the caves and pointed dripstone. Like every structure, a builder runs once per chunk it touches and may only
// depend on the plan. What happens in them during play is in mobs/deep.js and mobs/pyramid.js.
import { B, BLOCKS, IS_LIQUID } from './blocks.js';
import { BIOME } from './biomes.js';
import { SEA, HEIGHT, idx } from './constants.js';
import { RNG, hash2 } from '../core/noise.js';
import { SB } from './structureBuilder.js';

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const UNDER = new Set(['mineshaft', 'dungeon', 'brood_den']); // nothing of these shows above ground

// ---------------------------------------------------------------- where they go
export function planDeep(gen, rx0, rz0, REGION, list, touching) {
  const r = new RNG(hash2(rx0, rz0, gen.seed ^ 0x51ab7)), T = gen.terrain, col = (x, z) => T.column(x, z, {});
  const X0 = rx0 * REGION, Z0 = rz0 * REGION;
  const pick = (m) => [X0 + m + r.irange(0, REGION - 2 * m), Z0 + m + r.irange(0, REGION - 2 * m)];
  const clear = (bb, pad) => !list.some(q => !UNDER.has(q.type) && touching(bb, q.bbox, pad));
  // the Sunken Pyramid: rare, on a wide flat stretch of open desert
  if (r.next() < 0.6) for (let t = 0; t < 24; t++) {
    const [x, z] = pick(30), o = col(x, z);
    if (o.biome !== BIOME.DESERT || o.height <= SEA + 1 || o.river) continue;
    let mn = 999, mx = -999, ok = true;
    for (let k = 0; k < 16 && ok; k++) for (const rr of [12, 22]) {
      const a = k / 16 * Math.PI * 2, c = col(Math.round(x + Math.cos(a) * rr), Math.round(z + Math.sin(a) * rr));
      if ((c.biome !== BIOME.DESERT && c.biome !== BIOME.BADLANDS) || c.height <= SEA + 1) ok = false;
      mn = Math.min(mn, c.height); mx = Math.max(mx, c.height);
    }
    const bbox = [x - 22, z - 24, x + 22, z + 27];
    if (!ok || mx - mn > 8 || !clear(bbox, 10)) continue;
    list.push({ type: 'pyramid', x, z, y: Math.round((mn + mx) / 2), seed: r.nextInt(), bbox });
    break;
  }
  // a second, deeper mineshaft
  if (r.next() < 0.6) { const [x, z] = pick(60); list.push({ type: 'mineshaft', x, z, y: 14 + r.irange(0, 18), seed: r.nextInt(), deep: true, bbox: [x - 60, z - 60, x + 60, z + 60] }); }
  // the Broodmother's den, with a tunnel that comes up in open country
  if (r.next() < 0.45) for (let t = 0; t < 14; t++) {
    const [x, z] = pick(70), o = col(x, z);
    if (o.height < SEA + 2 || o.height > SEA + 42 || o.biome === BIOME.VOLCANIC) continue;
    const R = 22 + r.irange(0, 7), ry = 12 + r.irange(0, 4), y = 24 + r.irange(0, 8), seed = r.nextInt(), d0 = r.irange(0, 3), floorY = y - Math.round(ry * 0.45);
    let way = null;
    for (let k = 0; k < 4 && !way; k++) {
      const dir = (d0 + k) & 3, [dx, dz] = DIRS[dir];
      for (let q = 0; q < 170; q++) {
        const wx = x + dx * (R - 4 + q), wz = z + dz * (R - 4 + q), yy = floorY + (q >> 1), c = col(wx, wz);
        if (wx < X0 - 40 || wx > X0 + REGION + 40 || wz < Z0 - 40 || wz > Z0 + REGION + 40) break;
        if (c.height <= SEA + 1 && yy + 6 >= c.height) break; // never into a sea bed
        if (yy < c.height) continue;
        if (!c.river && c.height > SEA + 1 && T.surfaceY(wx, wz, c) <= c.height + 2 && clear([wx - 7, wz - 7, wx + 7, wz + 7], 2)) way = { dir, len: q, mouth: [wx, wz] };
        break;
      }
    }
    if (!way) continue;
    const [mx, mz] = way.mouth, k = R + 4;
    list.push(Object.assign({ type: 'brood_den', x, z, y, rx: R, ry, seed, bbox: [Math.min(x - k, mx - 8), Math.min(z - k, mz - 8), Math.max(x + k, mx + 8), Math.max(z + k, mz + 8)] }, way));
    list.push({ type: 'den_mouth', x: mx, z: mz, y: 0, bbox: [mx - 7, mz - 7, mx + 7, mz + 7] }); // keeps trees and houses off the entrance
    break;
  }
}

// ---------------------------------------------------------------- the Broodmother's den
// A vast domed cavern deep underground. Its flat floor is strewn with webs, bones and glowing caps, stone pillars
// give cover to fight around, cave crawler nests line the walls, and a sloping tunnel climbs to a ruined arch at the
// surface so the den can be found.
function buildBroodDen(gen, ctx, s, out) {
  const { rx, ry } = s, cy = s.y, floorY = cy - Math.round(ry * 0.45);
  const N = gen.nCaveA;
  const inC = (x, z) => x >= ctx.x0 && x < ctx.x0 + 16 && z >= ctx.z0 && z < ctx.z0 + 16;
  // everything random about the layout comes from the plan seed, so neighbouring chunks agree
  const pr = new RNG(s.seed ^ 0x77);
  const pillars = [];
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + pr.next(); const d = rx * (0.35 + pr.next() * 0.3); pillars.push([Math.round(s.x + Math.cos(a) * d), Math.round(s.z + Math.sin(a) * d), 1 + pr.irange(0, 1)]); }
  const nests = [];
  for (let k = 0; k < 3; k++) { const a = pr.next() * 0.6 + k * 2.1, d = rx * 0.78; nests.push([Math.round(s.x + Math.cos(a) * d), Math.round(s.z + Math.sin(a) * d)]); }
  const x0 = Math.max(ctx.x0, s.x - rx - 2), x1 = Math.min(ctx.x0 + 15, s.x + rx + 2);
  const z0 = Math.max(ctx.z0, s.z - rx - 2), z1 = Math.min(ctx.z0 + 15, s.z + rx + 2);
  const cell = (x, y, z, salt) => hash2(x * 31 + y, z * 17 - y, s.seed ^ salt) / 4294967296;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const dx = (x - s.x) / rx, dz = (z - s.z) / rx;
    const flat = dx * dx + dz * dz;
    if (flat > 1.3) continue;
    let carvedAny = false;
    for (let y = floorY - 3; y <= cy + ry + 3; y++) {
      const dy = (y - cy) / ry;
      const wob = N.noise3(x / 11, y / 9, z / 11) * 0.22;
      const inside = flat + dy * dy < 1 + wob && y >= floorY;
      const pil = pillars.some(([px, pz, prr]) => Math.hypot(x - px, z - pz) <= prr + (y > cy + 4 ? 1 : 0));
      if (inside && !pil) { ctx.force(x, y, z, 0, 0); carvedAny = true; }
      else if (inside && pil) ctx.force(x, y, z, cell(x, y, z, 1) < 0.3 ? B.dripstone : B.darkstone, 0);
      else if (y < floorY && flat < 1 + wob) {
        // solid ground under the arena (fills any cave or lava below it)
        const c = cell(x, y, z, 2);
        ctx.force(x, y, z, y === floorY - 1 ? (c < 0.2 ? B.gravel : c < 0.4 ? B.dripstone : B.darkstone) : B.darkstone, 0);
      }
    }
    if (!carvedAny) continue;
    // dressing on the floor
    const fr = cell(x, 0, z, 3);
    if (fr < 0.035) ctx.force(x, floorY, z, B.cobweb, 0);
    else if (fr < 0.065) ctx.force(x, floorY, z, B.glowcap, 0);
    else if (fr < 0.08) ctx.force(x, floorY, z, B.bone_block, 0);
    else if (fr < 0.095) ctx.force(x, floorY, z, B.cave_spike, 0);
    // webs strung across the ceiling
    if (cell(x, 1, z, 4) < 0.05) {
      let y = cy + ry + 3; while (y > floorY + 4 && ctx.get(x, y, z) !== 0) y--;
      if (y > floorY + 6) ctx.force(x, y, z, B.cobweb, 0);
    }
  }
  // crawler nests against the walls
  for (const [x, z] of nests) {
    if (!inC(x, z)) continue;
    ctx.force(x, floorY, z, B.monster_spawner, 0);
    out.push({ type: 'spawner', x, y: floorY, z, mob: 'cave_crawler' });
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inC(x + ox, z + oz)) ctx.force(x + ox, floorY + 1, z + oz, B.cobweb, 0);
  }
  // the tunnel up to the surface: a block up for every two along, ending under a ruined arch
  const [tdx, tdz] = DIRS[s.dir], pdx = tdz, pdz = tdx;
  for (let t = 0; t <= s.len + 5; t++) {
    const x = s.x + tdx * (rx - 4 + t), z = s.z + tdz * (rx - 4 + t), out2 = t > s.len, y = floorY + (Math.min(t, s.len) >> 1);
    for (let w = -1; w <= 1; w++) {
      const wx = x + pdx * w, wz = z + pdz * w;
      if (!inC(wx, wz)) continue;
      for (let h = 0; h < (out2 ? 7 : 4); h++) ctx.force(wx, y + h, wz, 0, 0);
      const below = ctx.get(wx, y - 1, wz);
      if (below === 0 || below === B.water || below === B.lava || (below > 0 && !BLOCKS[below].solid)) ctx.force(wx, y - 1, wz, B.cobblestone, 0);
      if (!out2 && t < s.len - 6) { const top = ctx.get(wx, y + 4, wz); if (top === 0 || top === B.water || top === B.lava || top === B.sand || top === B.gravel) ctx.force(wx, y + 4, wz, B.cobblestone, 0); }
      if (t % 9 === 4 && w === 0 && t < s.len - 6) { ctx.force(wx, y + 4, wz, B.mossy_cobblestone, 0); ctx.force(wx, y + 3, wz, B.lantern, 1); }
      if (!out2 && w !== 0 && cell(wx, 7, wz, 6) < 0.05) ctx.force(wx, y + 2, wz, B.cobweb, 0);
    }
    // sand, water or lava beside the way in is held back
    if (t < s.len - 4) for (const w of [-2, 2]) { const wx = x + pdx * w, wz = z + pdz * w; if (inC(wx, wz)) for (let h = 0; h < 4; h++) { const b = ctx.get(wx, y + h, wz); if (b === B.water || b === B.lava || b === B.sand) ctx.force(wx, y + h, wz, B.cobblestone, 0); } }
    if (t === s.len) { // the arch over the entrance
      for (const side of [2, -2]) { const ax = x + pdx * side, az = z + pdz * side; if (inC(ax, az)) for (let h = -2; h < 5; h++) ctx.force(ax, y + h, az, cell(ax, h, az, 5) < 0.5 ? B.mossy_cobblestone : B.cobblestone, 0); }
      for (let w = -1; w <= 1; w++) { const ax = x + pdx * w, az = z + pdz * w; if (inC(ax, az)) { ctx.force(ax, y + 4, az, B.mossy_cobblestone, 0); if (w === 0) ctx.force(ax, y + 3, az, B.cobweb, 0); } }
    }
  }
  if (inC(Math.floor(s.x), Math.floor(s.z))) out.push({ type: 'den', id: 'den' + s.x + ',' + s.z, x: s.x + 0.5, y: floorY, z: s.z + 0.5, r: rx });
}

// ---------------------------------------------------------------- the Sunken Pyramid
// Local frame: x 0..32 across, z 0..32 front to back, the entrance faces -z. The tomb lies beneath, a little south.
function buildPyramid(gen, ctx, s, out) {
  const sb = new SB(ctx, s.x - 16, s.y, s.z - 16, 0);
  const N = 32;
  const rec = (x, y, z, o) => { const [wx, wz] = sb.w(x, z); if (wx >= ctx.x0 && wx < ctx.x0 + 16 && wz >= ctx.z0 && wz < ctx.z0 + 16) out.push(Object.assign({ x: wx, y: s.y + y, z: wz }, o)); };
  const W = (x, y, z) => { const [wx, wz] = sb.w(x, z); return [wx, s.y + y, wz]; };
  const id = 'pyr' + s.x + ',' + s.z;
  // ---- ground: a sandstone plaza and foundation; dunes over the footprint are cleared
  sb.foundation(gen, -4, -6, N + 4, N + 4, B.sandstone);
  sb.fill(-4, 0, -6, N + 4, 0, N + 4, B.sandstone);
  sb.fill(-4, 1, -6, N + 4, 22, N + 4, 0);
  for (let z = -6; z <= -1; z++) for (let x = 9; x <= 23; x++) sb.set(x, 0, z, (x + z) % 2 ? B.sandstone_bricks : B.sandstone);
  // ---- the stepped body
  for (let i = 0; i <= 15; i++) {
    const a = i, b2 = N - i;
    for (let z = a; z <= b2; z++) for (let x = a; x <= b2; x++) {
      const edge = x === a || z === a || x === b2 || z === b2;
      sb.set(x, i, z, edge ? (i % 4 === 3 ? B.carved_sandstone : B.sandstone) : B.sandstone_bricks);
    }
  }
  sb.set(16, 16, 16, B.gold_block);
  // obelisks and braziers either side of the approach
  for (const ox of [10, 22]) {
    for (let y = 1; y <= 6; y++) sb.set(ox, y, -4, y === 6 ? B.gold_block : y % 3 === 0 ? B.carved_sandstone : B.sandstone);
    sb.set(ox + (ox < 16 ? 2 : -2), 1, -2, B.brazier);
  }
  // ---- underground shell (tomb, stairwell, pit) so caves cannot breach it
  sb.fill(3, -12, 11, 29, -1, 41, B.sandstone_bricks);
  // ---- entrance corridor with a dart trap
  sb.fill(15, 1, 0, 17, 3, 9, 0);
  for (let y = 1; y <= 4; y++) { sb.set(14, y, 0, B.carved_sandstone); sb.set(18, y, 0, B.carved_sandstone); }
  for (let x = 14; x <= 18; x++) sb.set(x, 4, 0, B.carved_sandstone);
  sb.set(16, 5, 0, B.gold_block);
  for (let z = 1; z <= 9; z++) for (let x = 15; x <= 17; x++) sb.set(x, 0, z, B.sandstone_bricks);
  for (const z of [4, 7]) {
    sb.set(16, 1, z, B.sandstone_plate);
    sb.set(14, 2, z, B.cursed_sandstone); sb.set(18, 2, z, B.cursed_sandstone);
    const [ax, ay, az] = W(14, 2, z), [bx, by, bz] = W(18, 2, z);
    rec(16, 1, z, { type: 'trap', kind: 'darts', id: id + ':dart' + z, from: [[ax + 1, ay + 0.5, az + 0.5, 1, 0], [bx, by + 0.5, bz + 0.5, -1, 0]] });
  }
  sb.set(14, 3, 2, B.wall_sconce, 1); sb.set(18, 3, 2, B.wall_sconce, 3);
  // ---- the grand hall
  sb.fill(8, 1, 10, 24, 6, 24, 0);
  for (let z = 10; z <= 24; z++) for (let x = 8; x <= 24; x++) sb.set(x, 0, z, x >= 15 && x <= 17 ? B.blue_tiles : (x + z) % 2 ? B.sandstone_bricks : B.sandstone);
  for (const px of [11, 21]) for (const pz of [13, 17, 21]) for (let y = 1; y <= 6; y++) sb.set(px, y, pz, y === 4 ? B.sandstone : y === 6 ? B.gold_block : B.carved_sandstone);
  for (let x = 9; x <= 23; x++) if (x % 3 === 0) sb.set(x, 3, 25, B.cursed_sandstone);
  for (let z = 11; z <= 23; z++) if (z % 3 === 0) { sb.set(7, 3, z, B.cursed_sandstone); sb.set(25, 3, z, B.cursed_sandstone); }
  // mural on the back wall: a gold sun disc on azure, with rays
  for (let y = 2; y <= 5; y++) for (let x = 13; x <= 19; x++) sb.set(x, y, 25, B.blue_tiles);
  for (const [x, y] of [[16, 4], [15, 4], [17, 4], [16, 5], [16, 3]]) sb.set(x, y, 25, B.gold_block);
  for (const [x, y] of [[14, 2], [18, 2], [14, 5], [18, 5]]) sb.set(x, y, 25, B.baked_clay_yellow);
  // braziers in the corners, sconces on the walls
  for (const [x, z] of [[9, 11], [23, 11], [9, 23], [23, 23]]) sb.set(x, 1, z, B.brazier);
  for (const z of [14, 20]) { sb.set(8, 4, z, B.wall_sconce, 1); sb.set(24, 4, z, B.wall_sconce, 3); }
  for (const [x, z] of [[12, 15], [20, 15], [12, 21], [20, 21], [16, 24]]) sb.set(x, 6, z, B.lantern, 1);
  // guardian statues flanking the way down
  for (const x of [13, 19]) { sb.set(x, 1, 12, B.carved_sandstone); sb.set(x, 2, 12, B.sandstone_bricks); sb.set(x, 3, 12, B.gold_block); sb.set(x, 1, 11, B.clay_urn); }
  // ---- stairwell down to the tomb (3 wide, one block per step)
  for (let k = 0; k <= 10; k++) {
    const z = 12 + k, y = -k;
    for (let x = 14; x <= 18; x++) {
      if (x === 14 || x === 18) { for (let yy = y - 1; yy <= Math.min(y + 4, 0); yy++) sb.set(x, yy, z, B.sandstone_bricks); continue; }
      sb.set(x, y, z, B.sandstone_stairs, 0);
      for (let yy = y + 1; yy <= y + 4; yy++) if (yy <= 6) sb.set(x, yy, z, 0);
      sb.set(x, y - 1, z, B.sandstone_bricks);
    }
  }
  for (let z = 12; z <= 22; z++) { sb.set(14, 1, z, B.sandstone_slab); sb.set(18, 1, z, B.sandstone_slab); }   // low parapet round the opening
  sb.set(14, -4, 17, B.wall_sconce, 1); sb.set(18, -4, 17, B.wall_sconce, 3);
  // ---- the tomb: an arena under the sands
  const T0 = -10, T1 = -3;
  sb.fill(6, T0, 23, 26, T1, 39, 0);
  for (let z = 23; z <= 39; z++) for (let x = 6; x <= 26; x++) sb.set(x, T0 - 1, z, (x + z) % 2 ? B.sandstone_bricks : B.carved_sandstone);
  for (let z = 23; z <= 39; z++) for (let x = 6; x <= 26; x++) if ((x + z) % 4 === 0) sb.set(x, T1 + 1, z, B.blue_tiles);
  for (const px of [9, 23]) for (const pz of [26, 31, 36]) for (let y = T0; y <= T1; y++) sb.set(px, y, pz, y === T0 + 3 ? B.cursed_sandstone : B.carved_sandstone);
  for (const [x, z] of [[7, 24], [25, 24], [7, 38], [25, 38]]) sb.set(x, T0, z, B.brazier);
  for (const z of [27, 35]) { sb.set(6, T0 + 3, z, B.wall_sconce, 1); sb.set(26, T0 + 3, z, B.wall_sconce, 3); }
  // the king's dais and sarcophagus
  sb.fill(12, T0, 31, 20, T0, 37, B.sandstone_bricks);
  sb.fill(14, T0 + 1, 32, 18, T0 + 1, 36, B.carved_sandstone);
  for (const [x, z] of [[14, 32], [18, 32], [14, 36], [18, 36]]) { sb.set(x, T0 + 1, z, B.gold_block); sb.set(x, T0 + 2, z, B.oil_lamp); }
  for (const [x, z] of [[16, 28], [16, 38], [11, 34], [21, 34]]) sb.set(x, T1, z, B.lantern, 1);
  for (const [x, z] of [[12, 31], [20, 31]]) sb.set(x, T0 + 1, z, B.clay_urn);
  for (const x of [11, 21]) sb.set(x, T0, 29, B.brazier);   // firelight on the king's face
  // treasure behind the dais
  for (const x of [11, 21]) {
    sb.set(x, T0, 38, B.chest, 2);
    rec(x, T0, 38, { type: 'chest', loot: 'pyramid_tomb' });
  }
  for (const x of [13, 19]) sb.set(x, T0, 39, B.gold_block);
  for (const x of [15, 16, 17]) sb.set(x, T0, 39, B.clay_urn);
  rec(16, T0 + 2, 34, { type: 'boss', kind: 'husk_king', id: 'husk' + s.x + ',' + s.z });
  // ---- west: the treasure room, with a floor that gives way
  sb.fill(4, 1, 13, 6, 3, 21, 0);
  for (let z = 16; z <= 17; z++) for (let y = 1; y <= 2; y++) sb.set(7, y, z, 0);
  for (const z of [14, 20]) { sb.set(4, 1, z, B.chest, 1); rec(4, 1, z, { type: 'chest', loot: 'pyramid' }); }
  sb.set(6, 1, 13, B.clay_urn); sb.set(6, 1, 21, B.clay_urn); sb.set(4, 1, 17, B.gold_block); sb.set(4, 2, 17, B.oil_lamp);
  // the pit under the doorway
  sb.fill(5, -4, 16, 6, -1, 17, 0);
  for (let z = 15; z <= 18; z++) for (let x = 4; x <= 7; x++) { sb.set(x, -5, z, B.sandstone_bricks); if (x === 4 || x === 7 || z === 15 || z === 18) for (let y = -4; y <= -1; y++) sb.set(x, y, z, B.sandstone_bricks); }
  sb.set(5, -4, 16, B.bone_block); sb.set(6, -4, 17, B.bone_block);
  for (let y = -4; y <= 0; y++) sb.set(5, y, 17, 0);
  for (let y = -4; y <= -1; y++) sb.set(4, y, 16, B.ladder, 1);
  const collapse = [];
  for (let z = 16; z <= 17; z++) for (let x = 5; x <= 6; x++) { sb.set(x, 0, z, B.sand); collapse.push(W(x, 0, z)); }
  rec(5, 0, 16, { type: 'trap', kind: 'collapse', id: id + ':pit', cells: collapse });
  // ---- east: the offering room and a hidden way through its south wall
  sb.fill(26, 1, 13, 28, 3, 21, 0);
  for (let z = 16; z <= 17; z++) for (let y = 1; y <= 2; y++) sb.set(25, y, z, 0);
  sb.set(28, 1, 17, B.chest, 3); rec(28, 1, 17, { type: 'chest', loot: 'pyramid' });
  for (const z of [13, 15, 19, 21]) sb.set(28, 1, z, B.clay_urn);
  sb.set(27, 1, 13, B.candle); sb.set(27, 1, 21, B.candle);
  sb.set(27, 1, 22, B.sandstone); sb.set(27, 2, 22, B.sandstone); sb.set(27, 3, 22, B.cursed_sandstone);   // the odd stones out
  sb.fill(27, 1, 23, 27, 2, 25, 0);
  sb.set(27, 1, 24, B.sandstone_plate);
  rec(27, 1, 24, { type: 'trap', kind: 'sandfall', id: id + ':sand', cells: [W(27, 2, 23), W(27, 1, 23)] });
  // the secret chamber
  sb.fill(24, 1, 26, 28, 2, 28, 0);
  sb.set(26, 1, 28, B.chest, 0); rec(26, 1, 28, { type: 'chest', loot: 'pyramid_secret' });
  sb.set(24, 1, 26, B.gold_block); sb.set(28, 1, 26, B.gold_block); sb.set(24, 1, 28, B.candle); sb.set(28, 1, 28, B.candle);
  for (let x = 24; x <= 28; x++) sb.set(x, 2, 29, B.cursed_sandstone);
  // the record that tells the game where the pyramid is (ambience, discovery)
  rec(16, 0, 16, { type: 'pyramid', id, cx: W(16, 0, 16), tomb: W(16, T0, 31) });
}

export const DEEP = { brood_den: buildBroodDen, pyramid: buildPyramid, den_mouth() {} };

// ---------------------------------------------------------------- small finds in the caves
// A mossy cobblestone room with a monster spawner and a chest or two, buried where a cave runs through so it can be
// found. It fits inside one chunk, so it is built (and recorded) entirely here.
export function spawnerRoom(gen, ctx, cx, cz, surfaceY, out, natural) {
  const r = new RNG(hash2(cx, cz, gen.seed ^ 0xd0d6e));
  if (r.next() > 0.085) return;
  const x = r.irange(4, 11), z = r.irange(4, 11), y = r.irange(12, 50);
  if (y > surfaceY[z * 16 + x] - 12) return;
  const blocks = ctx.blocks, meta = ctx.meta;
  let air = 0, wet = 0;
  for (let dy = -1; dy <= 4; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const b = blocks[idx(x + dx, y + dy, z + dz)]; if (b !== 0 && !natural(b)) return; } // somebody built here already
  for (let dy = 0; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const b = blocks[idx(x + dx, y + dy, z + dz)];
    if (b === 0) air++; else if (IS_LIQUID[b]) wet++;
  }
  if (air < 4 || wet > 0) return;
  const wx = ctx.x0 + x, wz = ctx.z0 + z;
  for (let dy = -1; dy <= 4; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const i = idx(x + dx, y + dy, z + dz);
    const shell = Math.abs(dx) === 3 || Math.abs(dz) === 3 || dy === -1 || dy === 4;
    if (shell) {
      // keep the cave openings that cut through the walls, so the room is reachable
      if (blocks[i] === 0 && dy > -1 && dy < 4 && r.next() < 0.7) continue;
      blocks[i] = dy === -1 ? (r.next() < 0.6 ? B.mossy_cobblestone : B.cobblestone) : (r.next() < 0.45 ? B.mossy_cobblestone : B.cobblestone);
    } else blocks[i] = 0;
    meta[i] = 0;
  }
  const mob = ['shambler', 'bonewalker', 'cave_crawler', 'bonewalker', 'shambler', 'boomcap'][r.irange(0, 5)];
  blocks[idx(x, y, z)] = B.monster_spawner;
  out.push({ type: 'spawner', x: wx, y, z: wz, mob });
  for (let k = 0; k < 4; k++) if (r.next() < 0.6) { const dx = r.irange(-2, 2), dz = r.irange(-2, 2); if (dx || dz) blocks[idx(x + dx, y + 3, z + dz)] = B.cobweb; }
  const spots = [[-2, 0, 1], [2, 0, 3], [0, -2, 0], [0, 2, 2]];
  for (let k = 0, n = r.irange(1, 2); k < n; k++) {
    const [dx, dz, f] = spots.splice(r.irange(0, spots.length - 1), 1)[0];
    blocks[idx(x + dx, y, z + dz)] = B.chest; meta[idx(x + dx, y, z + dz)] = f;
    out.push({ type: 'chest', x: wx + dx, y, z: wz + dz, loot: 'dungeon' });
  }
}

// pointed dripstone on the floors, dripstone under and over the tall caves
const HOST = new Set([B.stone, B.darkstone, B.granite, B.marble]);
export function dripstone(gen, cx, cz, blocks, surfaceY) {
  const r = new RNG(hash2(cx, cz, gen.seed ^ 0xca7e5));
  for (let a = 0; a < 60; a++) {
    const x = r.irange(0, 15), z = r.irange(0, 15);
    let y = r.irange(11, 62);
    if (y > surfaceY[z * 16 + x] - 8 || blocks[idx(x, y, z)] !== 0) continue;
    while (y > 11 && blocks[idx(x, y - 1, z)] === 0) y--;
    if (!HOST.has(blocks[idx(x, y - 1, z)])) continue;
    let h = 0; while (h < 24 && y + h < HEIGHT - 1 && blocks[idx(x, y + h, z)] === 0) h++;
    if (r.next() > 0.5 || h < 3 || h >= 24) continue;
    blocks[idx(x, y, z)] = B.cave_spike;
    if (h > 6) for (let k = 0; k < 4; k++) { const X = x + r.irange(-1, 1), Z = z + r.irange(-1, 1); if (X >= 0 && X < 16 && Z >= 0 && Z < 16 && HOST.has(blocks[idx(X, y - 1, Z)])) blocks[idx(X, y - 1, Z)] = B.dripstone; }
    // a column hanging from the ceiling of the big rooms
    if (h > 8 && r.next() < 0.5 && HOST.has(blocks[idx(x, y + h, z)])) for (let k = 0, n = r.irange(1, 3); k <= n; k++) blocks[idx(x, y + h - k, z)] = B.dripstone;
  }
}
