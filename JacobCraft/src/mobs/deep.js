// What happens in the deep places (world/deep.js builds them): monster spawners, the Broodmother's den, and the traps
// and the voice of the Sunken Pyramid. The host's computer runs all of it, for whichever player is nearest.
import { createMob, Projectile } from './mobs.js';
import { B, BLOCKS, IS_LIQUID } from '../world/blocks.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const nums = (o, ...k) => k.every(n => Number.isFinite(o[n]));

// what a saved world remembers, checked before use
export function cleanDeep(d) {
  d = plain(d);
  const out = { spawners: {}, dens: {}, traps: [], pyramids: [] };
  for (const [k, s] of Object.entries(plain(d.spawners))) if (s && nums(s, 'x', 'y', 'z') && typeof s.mob === 'string') out.spawners[k] = { x: s.x, y: s.y, z: s.z, mob: s.mob, t: rnd(2, 6) };
  for (const [k, s] of Object.entries(plain(d.dens))) if (s && nums(s, 'x', 'y', 'z', 'r')) out.dens[k] = { id: k, x: s.x, y: s.y, z: s.z, r: s.r, defeated: !!s.defeated };
  if (Array.isArray(d.traps)) out.traps = d.traps.filter(s => s && nums(s, 'x', 'y', 'z') && (Array.isArray(s.cells) || Array.isArray(s.from)));
  if (Array.isArray(d.pyramids)) out.pyramids = d.pyramids.filter(s => s && nums(s, 'x', 'y', 'z'));
  return out;
}

export function installDeep(game) {
  const D = () => game.deep || (game.deep = cleanDeep());
  const each = (fn) => { if (game.net) game.net.eachPlayer(fn); else fn(game.player); };
  const later = []; // [seconds left, what to do]: runs on game time, so pausing or leaving never fires one late
  const guest = () => game.net && game.net.client;

  const prevStruct = game.onStructures;
  game.onStructures = (c, fresh) => {
    if (prevStruct) prevStruct(c, fresh);
    if (!c.structures || guest()) return;
    const d = D();
    for (const s of c.structures) {
      if (s.type === 'spawner') { if (fresh) d.spawners[s.x + ',' + s.y + ',' + s.z] = { x: s.x, y: s.y, z: s.z, mob: s.mob, t: rnd(2, 6) }; }
      else if (s.type === 'den') { if (!d.dens[s.id]) d.dens[s.id] = { id: s.id, x: s.x, y: s.y, z: s.z, r: s.r, defeated: false }; }
      else if (s.type === 'trap') { if (!d.traps.some(t => t.id === s.id)) d.traps.push(Object.assign({ armed: true }, s)); }
      else if (s.type === 'pyramid') { if (!d.pyramids.some(q => q.id === s.id)) d.pyramids.push({ id: s.id, x: s.cx[0], y: s.cx[1], z: s.cx[2] }); }
    }
  };

  // ---------------------------------------------------------------- monster spawners
  let tick = 0;
  function spawners() {
    const S = D().spawners, w = game.world;
    for (const key in S) {
      const s = S[key];
      const far = game.net ? game.net.nearDist(s.x + 0.5, s.y + 0.5, s.z + 0.5) : Math.hypot(s.x + 0.5 - game.player.x, s.y + 0.5 - game.player.y, s.z + 0.5 - game.player.z);
      if (far > 40 || !w.isLoaded(s.x, s.z)) continue;
      if (w.getBlock(s.x, s.y, s.z) !== B.monster_spawner) { delete S[key]; continue; }
      if (far > 16) continue;
      // a lick of flame and smoke inside the cage while it is awake
      for (let k = 0; k < 2; k++) game.particles.add({ x: s.x + rnd(0.2, 0.8), y: s.y + rnd(0.2, 0.8), z: s.z + rnd(0.2, 0.8), vx: 0, vy: rnd(0.3, 0.8), vz: 0, size: rnd(0.05, 0.1), r: 1, g: rnd(0.4, 0.6), b: 0.15, a: 1, a0: 1, fade: true, layer: -2, life: rnd(0.3, 0.6), emis: 4, add: true });
      game.particles.add({ x: s.x + rnd(0.2, 0.8), y: s.y + 0.8, z: s.z + rnd(0.2, 0.8), vx: 0, vy: 0.6, vz: 0, size: 0.12, size0: 0.12, grow: 0.8, r: 0.12, g: 0.12, b: 0.12, a: 0.5, a0: 0.5, fade: true, layer: -1, life: 1.2, drag: 1, light: 0.3 });
      s.t -= 0.25;
      if (s.t > 0) continue;
      s.t = rnd(9, 18);
      let who = null, bd = 17;
      each(p => { const q = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y, s.z + 0.5 - p.z); if (!p.creative && !p.dead && q < bd) { bd = q; who = p; } });
      if (!who || game.difficulty === 'peaceful') continue;
      if (game.entities.count(e => e.kind === s.mob && !e.dead && Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) < 10) >= 4) continue;
      for (let i = 0, made = 0, n = 1 + Math.floor(Math.random() * 3); i < 12 && made < n; i++) {
        const x = Math.floor(s.x + rnd(-3.5, 4.5)), z = Math.floor(s.z + rnd(-3.5, 4.5));
        for (const y of [s.y, s.y + 1, s.y - 1]) {
          const fl = w.getBlock(x, y - 1, z), a = w.getBlock(x, y, z), b = w.getBlock(x, y + 1, z);
          if (!fl || !BLOCKS[fl].solid || IS_LIQUID[fl] || (a && BLOCKS[a].solid) || (b && BLOCKS[b].solid) || IS_LIQUID[a]) continue;
          const m = game.mobs.spawn(s.mob, x + 0.5, y + 0.05, z + 0.5);
          if (m) m.target = who;
          game.particles.poof(x + 0.5, y + 0.5, z + 0.5, 8);
          made++;
          break;
        }
      }
    }
  }

  // ---------------------------------------------------------------- the den: walk into it and its queen comes down
  let queen = null;
  function dens() {
    const w = game.world, all = D().dens;
    if (queen && (queen.dead || queen.deathT >= 0)) {
      const den = all[queen.denId];
      if (den && queen.hp <= 0) {
        den.defeated = true;
        game.ui.notice('The Broodmother is slain. The den falls silent.');
        const S = D().spawners; // her nests die with her
        for (const key in S) { const s = S[key]; if (Math.hypot(s.x - den.x, s.z - den.z) < den.r + 3 && Math.abs(s.y - den.y) < 6) { w.setBlock(s.x, s.y, s.z, 0, 0); delete S[key]; } }
      }
      queen = null;
    }
    if (queen) { if ((game.net ? game.net.nearDist(queen.x, queen.y, queen.z) : queen.distTo(game.player.x, game.player.y, game.player.z)) > 90) { queen.dead = true; queen = null; } return; } // she won't follow you out for long
    if (game.difficulty === 'peaceful') return;
    each(p => {
      if (queen || p.creative || p.dead) return;
      for (const id in all) {
        const q = all[id];
        if (q.defeated || Math.hypot(q.x - p.x, q.z - p.z) > q.r * 0.75 || Math.abs(p.y - q.y) > 10) continue;
        if (game.entities.list.some(e => e.isElite && !e.dead && e.deathT < 0 && Math.hypot(e.x - p.x, e.z - p.z) < 60)) return;
        const m = createMob(game, 'broodmother', q.x, q.y + 4, q.z, {});
        m.denId = id; m.target = p; m.vy = -2;
        game.entities.add(m); queen = m;
        game.ui.subtitle('The Broodmother', 'Queen of the deep tunnels', 4);
        game.audio.play('boss_sting'); game.audio.mob('hiss', m, 0.5);
        game.camShake = Math.max(game.camShake || 0, 0.5);
        for (let k = 0; k < 40; k++) game.particles.add({ x: q.x + rnd(-3, 3), y: q.y + rnd(6, 12), z: q.z + rnd(-3, 3), vx: 0, vy: -rnd(1, 3), vz: 0, size: rnd(0.05, 0.12), r: 0.5, g: 0.45, b: 0.4, a: 0.8, a0: 0.8, fade: true, layer: -1, life: rnd(1, 2.5), grav: 3, light: 0.4 });
        return;
      }
    });
  }

  // ---------------------------------------------------------------- the pyramid's traps, set off by whoever steps on them
  function traps(p) {
    if (p.dead || p.creative) return;
    const w = game.world, fx = Math.floor(p.x), fy = Math.floor(p.y + 0.05), fz = Math.floor(p.z);
    for (const t of D().traps) {
      if (Math.abs(t.x - p.x) > 24 || Math.abs(t.z - p.z) > 24) continue;
      const plate = fx === t.x && fz === t.z && fy === t.y && w.getBlock(t.x, t.y, t.z) === B.sandstone_plate; // dig up the plate and it is disarmed
      if (t.kind === 'darts') {
        if (t.cd > 0 || !plate) continue;
        t.cd = 2.2;
        game.audio.play('click', { x: t.x, y: t.y, z: t.z });
        later.push([0.12, () => {
          for (const [x, y, z, dx, dz] of t.from) {
            if (w.getBlock(Math.floor(x - dx * 0.5), Math.floor(y), Math.floor(z - dz * 0.5)) !== B.cursed_sandstone) continue; // the stone it shoots from is gone
            const pr = new Projectile(game, { x, y, z, type: 'trap', h: 0 }, x + dx * 0.2, y, z + dz * 0.2, dx * 26, 0.6, dz * 26, 'arrow', 3);
            pr.noPickup = true;
            game.entities.add(pr);
            game.audio.play('bow', { x, y, z }, 1.3);
          }
        }]);
      } else if (t.kind === 'collapse') {
        if (!t.armed || !t.cells.some(([x, y, z]) => fx === x && fz === z && Math.abs(p.y - (y + 1)) < 1)) continue;
        t.armed = false;
        game.audio.play('rumble', p);
        later.push([0.35, () => {
          for (const [x, y, z] of t.cells) { if (w.getBlock(x, y, z) !== B.sand) continue; game.particles.blockBreak(x, y, z, B.sand); w.setBlock(x, y, z, 0); }
          game.audio.blockSound(B.sand, 'break', t.x, t.y, t.z);
        }]);
      } else if (t.kind === 'sandfall') {
        if (!t.armed || !plate) continue;
        t.armed = false;
        game.audio.play('click', p); game.audio.play('rumble', p);
        game.camShake = Math.max(game.camShake || 0, 0.25);
        for (const [x, y, z] of t.cells) if (!w.getBlock(x, y, z)) w.setBlock(x, y, z, B.sand);
        const [cx, cy, cz] = t.cells[0];
        for (let i = 0; i < 40; i++) game.particles.add({ x: cx + Math.random(), y: cy + 1 + Math.random(), z: cz + Math.random(), vx: 0, vy: -rnd(1, 3), vz: 0, size: 0.1, r: 0.86, g: 0.76, b: 0.5, a: 0.8, a0: 0.8, fade: true, layer: -1, life: 1.2, grav: 8, light: 0.5 });
        game.ui.notice('The way back is sealed with sand. Dig!');
      }
    }
  }

  // ---------------------------------------------------------------- the pyramid's voice: wind in the passages, trickling sand, a low hum near the tomb
  let ambT = 0, sandT = 0;
  function voice(p, dt) {
    ambT -= dt; sandT -= dt;
    if (ambT > 0 && sandT > 0) return;
    const w = game.world;
    for (const q of D().pyramids) {
      if (Math.abs(p.x - q.x) > 17 || Math.abs(p.z - q.z) > 26 || p.y > q.y + 14 || p.y < q.y - 14 || w.skyLight(p.x, p.eyeY, p.z) >= 6) continue;
      if (sandT <= 0) {
        sandT = rnd(0.4, 1.4);
        const x = p.x + rnd(-6, 6), z = p.z + rnd(-6, 6);
        let cy = Math.floor(p.y) + 1; while (cy < p.y + 8 && !w.getBlock(Math.floor(x), cy, Math.floor(z))) cy++;
        if (w.getBlock(Math.floor(x), cy, Math.floor(z))) for (let i = 0; i < 6; i++) game.particles.add({ x: x + rnd(-0.1, 0.1), y: cy - 0.05, z: z + rnd(-0.1, 0.1), vx: 0, vy: -rnd(0.5, 1.5), vz: 0, size: 0.03, r: 0.86, g: 0.76, b: 0.5, a: 0.9, a0: 0.9, layer: -1, life: 1.5, grav: 10, collide: true, light: 0.6 });
      }
      if (ambT <= 0) { ambT = rnd(5, 11); game.audio.play(p.y < q.y - 4 ? 'tomb_hum' : 'tomb_wind', p); }
      return;
    }
  }

  let denT = 0;
  const prev = game.extUpdate;
  game.extUpdate = (dt) => {
    if (prev) prev(dt);
    const p = game.player;
    if (!p || guest()) return;
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    if ((tick -= dt) <= 0) { tick = 0.25; spawners(); }
    if ((denT -= dt) <= 0) { denT = 1; dens(); }
    const d = D();
    if (d.traps.length) { for (const t of d.traps) if (t.cd > 0) t.cd -= dt; each(traps); }
    if (d.pyramids.length && !p.dead) voice(p, dt);
  };
}
