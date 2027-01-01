// Phase 7 modern firearms: the full-auto Ironstorm AR and the Skybreaker RPG. Left click fires, right click (or C)
// aims, R reloads. The rounds left in the magazine live on the item stack as `ammo`. Also: tracers, bullet marks,
// hit markers, headshots, weak points and kill streaks.
import { ITEMS, I, enchLevel } from './items.js';
import { BLOCKS, IS_LIQUID } from '../world/blocks.js';
import { Entity } from './entities.js';
import { mat4 } from '../core/math.js';
import { PAT } from '../mobs/models.js';
import { rocketModel, pushHeldModel } from '../gfx/heldModels.js';
import { jitter } from './combat.js';

function rnd(a, b) { return a + Math.random() * (b - a); }
const IDENT = mat4.create();
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// ---------------------------------------------------------------- tracers and bullet marks
class ShotLayer extends Entity {
  constructor(game) { super(game, 0, 0, 0); this.type = 'decor'; this.tracers = []; this.marks = []; }
  tracer(a, b, col) { if (this.tracers.length > 40) this.tracers.shift(); this.tracers.push({ a, b, col, t: 0 }); }
  mark(b, x, y, z) {
    if (this.marks.length > 90) this.marks.shift();
    const n = FACE_N[b.face]; if (!n) return;
    this.marks.push({ n, x, y, z, b: [b.x, b.y, b.z], id: b.id, t: 0, s: rnd(0.05, 0.085) });
  }
  update(dt) {
    let j = 0;
    for (const t of this.tracers) { t.t += dt; if (t.t < 0.07) this.tracers[j++] = t; }
    this.tracers.length = j;
    j = 0;
    for (const m of this.marks) { m.t += dt; if (m.t < 12 && this.game.world.getBlock(m.b[0], m.b[1], m.b[2]) === m.id) this.marks[j++] = m; }
    this.marks.length = j;
  }
  render(er, F) {
    const cam = F.camPos;
    for (const t of this.tracers) {
      // a short bright streak racing from the muzzle to the impact point
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], dz = t.b[2] - t.a[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1.5) continue;
      const k = t.t / 0.07, head = Math.min(1, k * 1.3 + 0.25), tail = Math.max(0, head - Math.min(0.5, 14 / len));
      const M = mat4.create();
      mat4.translate(M, M, t.a[0] + dx * tail - cam[0], t.a[1] + dy * tail - cam[1], t.a[2] + dz * tail - cam[2]);
      mat4.rotateY(M, M, Math.atan2(-dx, -dz)); mat4.rotateX(M, M, Math.atan2(dy, Math.hypot(dx, dz)));
      const l = len * (head - tail), w = 0.018;
      mat4.translate(M, M, -w / 2, -w / 2, -l);
      mat4.scale(M, M, w, w, l);
      er.pushBox(M, t.col, PAT.glow, t.col, 0, 1, 1, 8, 3, [1, 1, 0, 5]);
    }
    for (const m of this.marks) {
      const l = this.game.world.getLight(Math.floor(m.x + m.n[0] * 0.3), Math.floor(m.y + m.n[1] * 0.3), Math.floor(m.z + m.n[2] * 0.3));
      const s = m.s * Math.min(1, (12 - m.t) / 2), e = 0.006;
      const sx = m.n[0] ? e : s, sy = m.n[1] ? e : s, sz = m.n[2] ? e : s;
      const M = mat4.create();
      mat4.translate(M, M, m.x - sx / 2 - cam[0], m.y - sy / 2 - cam[1], m.z - sz / 2 - cam[2]);
      mat4.scale(M, M, sx, sy, sz);
      const hot = m.t < 0.5 ? (0.5 - m.t) * 5 : 0;
      er.pushBox(M, hot > 0.2 ? [1, 0.5, 0.15] : [0.07, 0.065, 0.06], hot > 0.2 ? PAT.glow : PAT.flat, [0.07, 0.065, 0.06], 0, 1, 1, 1, 3, [(l >> 4) / 15, (l & 15) / 15, 0, hot]);
    }
  }
}

// ---------------------------------------------------------------- rocket in flight
export class Rocket extends Entity {
  constructor(game, owner, x, y, z, d, dmg) {
    super(game, x, y, z);
    this.type = 'rocket'; this.owner = owner; this.d = d; this.dmg = dmg;
    this.speed = 24; this.life = 6; this.hw = 0.12; this.h = 0.24; this.hum = 0;
    this._yaw = Math.atan2(-d[0], -d[2]); this._pitch = Math.asin(Math.max(-1, Math.min(1, d[1])));
  }
  update(dt) {
    const g = this.game, d = this.d;
    this.age += dt; this.life -= dt;
    this.speed = Math.min(52, this.speed + dt * 70); // the motor kicks in after launch
    if (this.life <= 0) { this.boom(null); return; }
    const dist = this.speed * dt, steps = Math.max(1, Math.ceil(dist / 0.4));
    for (let s = 0; s < steps; s++) {
      const nx = this.x + d[0] * dist / steps, ny = this.y + d[1] * dist / steps, nz = this.z + d[2] * dist / steps;
      if (!g.world.isLoaded(nx + d[0] * 17, nz + d[2] * 17)) { this.dead = true; return; } // left the loaded world
      for (const e of g.entities.list) {
        if (e === this || e.dead || !e.hittable || e === this.owner.riding || e.deathT >= 0) continue;
        const wp = e.weakPoint && e.weakPoint();
        if (wp && Math.hypot(nx - wp.x, ny - wp.y, nz - wp.z) < wp.r + 0.3) { this.boom(e, true); return; }
        const hw = e.hw + 0.2;
        if (nx > e.x - hw && nx < e.x + hw && ny > e.y - 0.15 && ny < e.y + e.h + 0.15 && nz > e.z - hw && nz < e.z + hw) { this.boom(e); return; }
      }
      const id = g.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (id && BLOCKS[id].solid) { this.boom(null); return; }
      this.x = nx; this.y = ny; this.z = nz;
      const P = g.particles, wet = IS_LIQUID[id] === 1;
      if (s % 2 === 0) P.add({ x: nx - d[0] * 0.3, y: ny - d[1] * 0.3, z: nz - d[2] * 0.3, vx: rnd(-0.3, 0.3), vy: rnd(0, 0.5), vz: rnd(-0.3, 0.3), size: 0.16, size0: 0.16, grow: 3.4, r: 0.74, g: 0.73, b: 0.71, a: 0.55, a0: 0.55, fade: true, layer: -1, life: rnd(0.9, 1.7), drag: 1, light: 1 });
      if (!wet) P.add({ x: nx - d[0] * 0.25, y: ny - d[1] * 0.25, z: nz - d[2] * 0.25, vx: -d[0] * 4, vy: -d[1] * 4, vz: -d[2] * 4, size: 0.15, size0: 0.15, grow: -0.7, r: 1, g: 0.6, b: 0.2, a: 1, a0: 1, fade: true, layer: -1, life: 0.12, emis: 7, add: true });
    }
    this.hum -= dt;
    if (this.hum <= 0) { this.hum = 0.16; g.audio.play('rocket_fly', this); }
  }
  boom(e, weak) {
    if (this.dead) return;
    this.dead = true;
    const g = this.game;
    // step back out of whatever was hit so the crater opens on the surface
    const x = this.x - this.d[0] * 0.2, y = this.y - this.d[1] * 0.2, z = this.z - this.d[2] * 0.2;
    if (e && e.hurt) {
      const src = { type: 'explosion', entity: this.owner, dir: this.d, knock: 1.2, weapon: 'rocket' };
      e.hurtT = 0;
      const dmg = this.dmg * (weak ? 2 : 1);
      if (weak && e.weakHit) e.weakHit(dmg, src);
      e.hurt(dmg, src);
    }
    g.explode(x, y, z, 4.2, { source: this, owner: this.owner, mobMul: 1.6 });
  }
  render(er, F) {
    const M = mat4.create();
    mat4.translate(M, M, this.x - F.camPos[0], this.y - F.camPos[1], this.z - F.camPos[2]);
    mat4.rotateY(M, M, this._yaw); mat4.rotateX(M, M, this._pitch); mat4.rotateZ(M, M, this.age * 9);
    mat4.scale(M, M, 1.5, 1.5, 1.5);
    const [sky, blk] = this.lightAt();
    pushHeldModel(er, rocketModel(0.2, true), M, IDENT, [Math.max(sky, 0.4), Math.max(blk, 0.8), 0, 0]);
  }
}

// nearest point on a ray to a sphere; returns distance along the ray or -1
function raySphere(ox, oy, oz, d, s) {
  const lx = s.x - ox, ly = s.y - oy, lz = s.z - oz;
  const t = lx * d[0] + ly * d[1] + lz * d[2];
  if (t < 0) return -1;
  const q = (lx * lx + ly * ly + lz * lz) - t * t;
  return q > s.r * s.r ? -1 : t - Math.sqrt(s.r * s.r - q);
}

export function installFirearms(game) {
  const ui = game.ui;
  const W = game.firearms = { aim: 0, zoomK: 0, aimHeld: false, cd: 0, reloadT: 0, reloadDur: 0, stage: 0, key: null, bloom: 0, rec: 0, engaged: false, noAim: false, tool: null, held: null, warned: 0 };

  const layer = () => {
    if (!game.shots || !game.entities.list.includes(game.shots)) { game.shots = new ShotLayer(game); game.entities.add(game.shots); }
    return game.shots;
  };
  const reserve = (tool) => game.player.creative ? Infinity : game.player.inventory.count(I[tool.ammo]);

  // ------------------------------------------------------------ reloading
  function startReload(held, tool) {
    if (W.reloadT > 0 || (held.ammo | 0) >= tool.mag) return;
    if (reserve(tool) <= 0) {
      if (W.warned <= 0) { ui.actionText(`Out of ${ITEMS[I[tool.ammo]].label}${tool.ammo === 'rocket' ? 's' : ''}! Craft more in the Combat tab.`, 2.4); W.warned = 1.5; }
      return;
    }
    W.reloadDur = W.reloadT = tool.reload / (1 + 0.25 * enchLevel(held, 'quickload'));
    W.stage = 0;
    W.key = game.player.selected + ':' + held.id;
  }
  const STAGES = { rifle: [[0.1, 'mag_out'], [0.52, 'mag_in'], [0.82, 'gun_bolt']], launcher: [[0.05, 'mag_out'], [0.5, 'rocket_load'], [0.88, 'gun_bolt']] };
  function tickReload(dt, held, tool) {
    if (W.reloadT <= 0) return;
    if (!held || W.key !== game.player.selected + ':' + held.id) { W.reloadT = 0; return; }
    W.reloadT -= dt;
    const k = 1 - W.reloadT / W.reloadDur, st = STAGES[tool.gun];
    while (W.stage < st.length && k >= st[W.stage][0]) game.audio.play(st[W.stage++][1]);
    if (W.reloadT <= 0) {
      W.reloadT = 0;
      const p = game.player, n = Math.min(tool.mag - (held.ammo | 0), reserve(tool));
      if (n <= 0) return;
      if (!p.creative) p.inventory.remove(I[tool.ammo], n);
      held.ammo = (held.ammo | 0) + n;
      p.inventory.changed();
    }
  }

  // ------------------------------------------------------------ shooting
  // bullets and rockets fly through grass and flowers and only stop on solid blocks
  const solidSel = () => { const sel = game.interaction.selectFn(false); return (id, ...a) => BLOCKS[id].solid ? sel(id, ...a) : null; };
  function trace(ox, oy, oz, d, range) {
    const p = game.player;
    let best = null;
    const eh = game.entities.raycast(ox, oy, oz, d[0], d[1], d[2], range, (e) => e !== p && e !== p.riding && (e.type === 'mob' || e.isPlayer) && !(e.deathT >= 0));
    if (eh) best = { entity: eh.e, t: eh.t };
    for (const e of game.entities.list) {
      if (!e.weakPoint || e.dead || e.deathT >= 0) continue;
      const wp = e.weakPoint(); if (!wp) continue;
      const t = raySphere(ox, oy, oz, d, wp);
      if (t >= 0 && t < range && (!best || best.entity === e || t < best.t)) best = { entity: e, t, weak: true };
    }
    const bh = game.world.raycast(ox, oy, oz, d[0], d[1], d[2], best ? Math.min(range, best.t) : range, solidSel());
    if (bh && (!best || bh.dist < best.t)) return { block: bh, t: bh.dist };
    return best || { t: range };
  }

  function muzzle(d) {
    const p = game.player, a = W.aim;
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), side = 0.17 * (1 - a);
    return [p.x + d[0] * 1.0 + rx * side, p.eyeY + d[1] * 1.0 - 0.1 - 0.02 * a, p.z + d[2] * 1.0 + rz * side];
  }

  // what a bullet does where it lands: r is a trace() result, m where the tracer starts
  function impact(r, ox, oy, oz, d, dmg, m, col) {
    const p = game.player, P = game.particles;
    const hx = ox + d[0] * r.t, hy = oy + d[1] * r.t, hz = oz + d[2] * r.t;
    if (r.entity) {
      const e = r.entity;
      const head = !r.weak && !e.isBoss && e.h > 1.2 && hy > e.y + e.h * 0.78;
      if (r.weak) dmg *= 2.2; else if (head) dmg *= 1.7;
      const src = { type: 'proj', entity: p, dir: d, knock: 0.16, weapon: 'rifle', crit: r.weak || head };
      const vy = e.vy;
      e.hurtT = 0;
      if (r.weak && e.weakHit) e.weakHit(dmg, src);
      e.hurt(dmg, src);
      e.vy = vy; // bullets sting, they don't launch
      if (!(e.deathT >= 0)) e.hurtT = Math.min(e.hurtT || 0, 0.2);
      if (r.weak || head) P.crit(hx, hy, hz);
    } else if (r.block) {
      const b = r.block, bd = BLOCKS[b.id], n = FACE_N[b.face] || [0, 1, 0];
      P.blockHit(b.x, b.y, b.z, b.id, b.face);
      layer().mark(b, hx + n[0] * 0.004, hy + n[1] * 0.004, hz + n[2] * 0.004);
      for (let k = 0; k < 3; k++) P.add({ x: hx, y: hy, z: hz, vx: n[0] * 3 + rnd(-2, 2), vy: n[1] * 3 + rnd(0, 3), vz: n[2] * 3 + rnd(-2, 2), size: 0.025, r: 1, g: 0.8, b: 0.4, a: 1, a0: 1, fade: true, layer: -2, life: 0.22, emis: 6, add: true, grav: 12 });
      P.add({ x: hx, y: hy, z: hz, vx: n[0] * 0.8, vy: n[1] * 0.8 + 0.3, vz: n[2] * 0.8, size: 0.1, size0: 0.1, grow: 2.5, r: 0.7, g: 0.68, b: 0.64, a: 0.4, a0: 0.4, fade: true, layer: -1, life: 0.6, drag: 2, light: P.lightAt(hx + n[0] * 0.5, hy + n[1] * 0.5, hz + n[2] * 0.5) });
      if (Math.random() < 0.25) game.audio.play('ricochet', { x: hx, y: hy, z: hz });
      if (bd.sound === 'glass' && bd.hardness <= 0.5) { P.blockBreak(b.x, b.y, b.z, b.id); game.audio.blockSound(b.id, 'break', b.x, b.y, b.z); game.world.breakBlock(b.x, b.y, b.z, false); }
      else if (bd.name === 'tnt') game.primeTNT(b.x, b.y, b.z, 0.15);
    }
    layer().tracer(m, [hx, hy, hz], col);
    if (game.net) game.net.tracer(m, [hx, hy, hz], col);
  }
  // somebody else's shot
  W.show = (a, b, col) => layer().tracer(a.slice(0, 3), b.slice(0, 3), Array.isArray(col) && col.length === 3 ? col.map(v => Math.max(0, Math.min(4, +v || 0))) : [1, 0.82, 0.45]);
  // machine guns fixed to a plane
  W.burst = (m, look, dmg) => {
    const P = game.particles, d = jitter(look, 0.012), r = trace(m[0], m[1], m[2], d, 170);
    impact(r, m[0], m[1], m[2], d, dmg, m, [1, 0.75, 0.35]);
    for (let k = 0; k < 2; k++) P.add({ x: m[0] + look[0] * k * 0.2, y: m[1] + look[1] * k * 0.2, z: m[2] + look[2] * k * 0.2, vx: look[0] * 6, vy: look[1] * 6, vz: look[2] * 6, size: 0.26 - k * 0.07, size0: 0.26 - k * 0.07, grow: -0.9, r: 1, g: 0.8, b: 0.4, a: 1, a0: 1, fade: true, layer: -1, life: 0.05, light: [1, 1] });
    game.audio.play('rifle');
    game.camShake = Math.max(game.camShake || 0, 0.03);
  };

  function fireRifle(held, tool) {
    const p = game.player, P = game.particles, look = p.lookDir();
    const moving = Math.min(1, Math.hypot(p.vx, p.vz) / 6), air = p.onGround || p.flying ? 0 : 0.02;
    const spread = (0.012 + W.bloom * 0.03 + moving * 0.012 + air) * (1 - 0.82 * W.aim);
    const d = jitter(look, spread);
    const ox = p.x, oy = p.eyeY, oz = p.z;
    const m = muzzle(look), col = tool.reef ? [0.35, 1, 0.85] : [1, 0.82, 0.45];
    const r = trace(ox, oy, oz, d, 110);
    impact(r, ox, oy, oz, d, tool.dmg * (1 + 0.2 * enchLevel(held, 'power')) * (r.t > 40 ? Math.max(0.5, 1 - (r.t - 40) / 100) : 1), m, col);
    // muzzle flash, a wisp of smoke, and a spent casing flicked out to the right
    for (let k = 0; k < 4; k++) P.add({ x: m[0] + look[0] * k * 0.06, y: m[1] + look[1] * k * 0.06, z: m[2] + look[2] * k * 0.06, vx: look[0] * 4, vy: look[1] * 4, vz: look[2] * 4, size: 0.12 - k * 0.022, size0: 0.12 - k * 0.022, grow: -0.6, r: col[0], g: col[1], b: col[2], a: 1, a0: 1, fade: true, layer: -1, life: 0.045, emis: 7, add: true });
    if (Math.random() < 0.6) P.add({ x: m[0], y: m[1], z: m[2], vx: look[0] * 0.9 + rnd(-0.2, 0.2), vy: 0.35, vz: look[2] * 0.9 + rnd(-0.2, 0.2), size: 0.07, size0: 0.07, grow: 3, r: 0.75, g: 0.75, b: 0.75, a: 0.25, a0: 0.25, fade: true, layer: -1, life: 0.8, drag: 1.4, light: P.lightAt(m[0], m[1], m[2]) });
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    P.add({ x: p.x + look[0] * 0.5 + rx * 0.16, y: p.eyeY - 0.12, z: p.z + look[2] * 0.5 + rz * 0.16, vx: rx * rnd(1.6, 2.6) + p.vx * 0.5, vy: rnd(1.6, 2.6), vz: rz * rnd(1.6, 2.6) + p.vz * 0.5, size: 0.022, r: 0.92, g: 0.68, b: 0.24, a: 1, a0: 1, layer: -3, life: 1.1, grav: 16, drag: 0.4, collide: true, rot: Math.random() * 6, spinv: 14, light: P.lightAt(p.x, p.eyeY, p.z) });
    game.audio.play(tool.reef ? 'rifle_reef' : 'rifle');
    const kick = rnd(0.0075, 0.0115) * (1 - 0.35 * W.aim);
    p.pitch = Math.min(1.5, p.pitch + kick); W.rec += kick * 0.75;
    p.yaw += rnd(-0.0055, 0.0055) * (1 - 0.4 * W.aim);
    W.bloom = Math.min(1, W.bloom + 0.13);
    if (game.hands) game.hands.kick = Math.min(0.75, game.hands.kick + 0.42);
    game.camShake = Math.max(game.camShake || 0, 0.045);
  }

  function fireRocket(held, tool) {
    const p = game.player, P = game.particles, d = p.lookDir();
    const m = muzzle(d);
    // never start the rocket inside a wall the player is leaning on
    const bh = game.world.raycast(p.x, p.eyeY, p.z, d[0], d[1], d[2], 1.3, solidSel());
    const s = bh ? [p.x + d[0] * 0.2, p.eyeY, p.z + d[2] * 0.2] : m;
    // aim the rocket at whatever the crosshair is on, even though it leaves from beside the camera
    const r = trace(p.x, p.eyeY, p.z, d, 90);
    const tx = p.x + d[0] * r.t - s[0], ty = p.eyeY + d[1] * r.t - s[1], tz = p.z + d[2] * r.t - s[2], l = Math.hypot(tx, ty, tz) || 1;
    const dir = r.t > 3 ? [tx / l, ty / l, tz / l] : d;
    game.entities.add(new Rocket(game, p, s[0], s[1], s[2], dir, tool.dmg * (1 + 0.2 * enchLevel(held, 'power'))));
    for (let k = 0; k < 18; k++) P.add({ x: p.x - d[0] * 0.7, y: p.eyeY - d[1] * 0.7 - 0.05, z: p.z - d[2] * 0.7, vx: -d[0] * rnd(2, 8) + rnd(-1, 1), vy: -d[1] * rnd(2, 8) + rnd(0, 1.2), vz: -d[2] * rnd(2, 8) + rnd(-1, 1), size: 0.2, size0: 0.2, grow: 3.4, r: 0.78, g: 0.77, b: 0.74, a: 0.5, a0: 0.5, fade: true, layer: -1, life: rnd(0.8, 1.8), drag: 3, light: P.lightAt(p.x, p.eyeY, p.z) });
    for (let k = 0; k < 7; k++) P.add({ x: m[0], y: m[1], z: m[2], vx: d[0] * rnd(1, 5) + rnd(-0.8, 0.8), vy: d[1] * 3 + rnd(-0.8, 0.8), vz: d[2] * rnd(1, 5) + rnd(-0.8, 0.8), size: 0.3, size0: 0.3, grow: 0.6, r: 1, g: 0.55, b: 0.15, a: 1, a0: 1, fade: true, layer: -4, life: 0.2, emis: 3 });
    game.audio.play('rocket_launch');
    p.pitch = Math.min(1.5, p.pitch + 0.05); W.rec += 0.035;
    p.knockX -= d[0] * 2.5; p.knockZ -= d[2] * 2.5;
    if (game.hands) game.hands.kick = 1;
    game.camShake = Math.max(game.camShake || 0, 0.24);
  }

  // ------------------------------------------------------------ driven from Interaction.update while a modern gun is held
  W.control = (dt, input, held, it, t) => {
    const p = game.player, tool = it.tool, ia = game.interaction;
    W.engaged = true; W.tool = tool; W.held = held;
    if (held.ammo === undefined || held.ammo === null) held.ammo = tool.mag; // a new gun comes loaded
    W.cd -= dt;
    // a fresh right click still opens doors, chests and talks to villagers
    if (input.btnPressed(2) && t) {
      const used = t.type === 'entity' ? t.e.interact && t.e.interact(p, held) : t.type === 'block' && !input.is('sneak') && ia.interactBlock(t);
      if (used) { p.swing = 1; W.noAim = true; W.aimHeld = false; return; }
    }
    if (!input.btn(2)) W.noAim = false;
    W.aimHeld = ((input.btn(2) && !W.noAim) || input.is('aim')) && W.reloadT <= 0;
    if (input.was('reload')) startReload(held, tool);
    const click = input.btnPressed(0);
    if ((tool.gun === 'rifle' ? input.btn(0) : click) && W.reloadT <= 0) {
      if ((held.ammo | 0) > 0) {
        if (W.cd <= 0) {
          W.cd = Math.max(W.cd, -0.05) + 1 / tool.rate;
          held.ammo--;
          if (tool.gun === 'rifle') fireRifle(held, tool); else fireRocket(held, tool);
          ia.damageHeld(1);
          if (!held.ammo && p.held() === held) startReload(held, tool);
        }
      } else {
        if (click) game.audio.play('dry_fire');
        if (click || W.warned <= 0) startReload(held, tool);
      }
    }
    if (W.cd < 0 && !input.btn(0)) W.cd = 0;
    tickReload(dt, held, tool);
    ia.loadT = W.reloadT > 0 ? 1 - W.reloadT / W.reloadDur : 0;
  };

  // ------------------------------------------------------------ hit markers and kill streaks
  const mk = document.createElement('div'); mk.id = 'hitMark'; mk.innerHTML = '<i></i><i></i><i></i><i></i>'; ui.hud.appendChild(mk);
  let markT = 0, markDur = 0.18, lastTick = 0;
  game.hitMarker = (kind) => {
    const pri = { hit: 0, crit: 1, kill: 2 };
    if (markT > 0.05 && pri[kind] < pri[mk.className || 'hit']) return;
    mk.className = kind; markDur = markT = kind === 'kill' ? 0.4 : 0.18;
    const now = performance.now();
    if (kind !== 'hit' || now - lastTick > 55) { lastTick = now; game.audio.play(kind === 'kill' ? 'mark_kill' : kind === 'crit' ? 'mark_crit' : 'mark_hit'); }
  };
  const prevFX = game.hurtFX;
  game.hurtFX = (e, amount, src = {}) => {
    if (prevFX) prevFX(e, amount, src);
    if (src.entity === game.player && (src.type === 'proj' || src.type === 'explosion')) game.hitMarker(e.hp <= 0 ? 'kill' : src.crit ? 'crit' : 'hit');
  };
  const streakEl = document.createElement('div'); streakEl.id = 'streak'; ui.hud.appendChild(streakEl);
  const STREAK = [null, null, 'Double kill!', 'Triple kill!', 'Quad kill!', 'Unstoppable!', 'Monster hunter!'];
  let streak = 0, streakT = 0;
  const prevKilled = game.onMobKilled;
  game.onMobKilled = (m) => {
    if (prevKilled) prevKilled(m);
    if (m.def.type !== 'hostile') return;
    streak = streakT > 0 ? streak + 1 : 1; streakT = 4;
    if (streak < 2) return;
    streakEl.textContent = STREAK[Math.min(streak, STREAK.length - 1)] + (streak > 6 ? ` ×${streak}` : '');
    streakEl.style.opacity = 1;
    game.audio.play('streak', null, Math.min(1.8, 0.9 + streak * 0.1));
  };

  // ------------------------------------------------------------ HUD: spreading crosshair and ammo counter
  const cross = document.createElement('div'); cross.id = 'gunCross'; cross.innerHTML = '<i></i><i></i><i></i><i></i><b></b>'; ui.hud.appendChild(cross);
  const ammoEl = document.createElement('div'); ammoEl.id = 'ammo'; ammoEl.innerHTML = '<b></b><span></span><small></small><div><i></i></div>'; ui.hud.appendChild(ammoEl);
  const [aB, aS, aN, aBar] = [ammoEl.children[0], ammoEl.children[1], ammoEl.children[2], ammoEl.querySelector('div i')];
  let sig = '';
  const prevHud = ui.updateHUD.bind(ui);
  ui.updateHUD = (dt) => {
    prevHud(dt);
    const p = game.player; if (!p) return;
    const held = p.held(), it = held ? ITEMS[held.id] : null;
    const on = !!(it && it.tool && it.tool.modern);
    if (on !== W.hudOn) { W.hudOn = on; document.body.classList.toggle('gunHud', on); }
    if (on) {
      const tool = it.tool, n = held.ammo ?? tool.mag, res = reserve(tool);
      const k = W.reloadT > 0 ? 1 - W.reloadT / W.reloadDur : 0;
      const s = n + '|' + res + '|' + it.id + '|' + (W.reloadT > 0);
      if (s !== sig) {
        sig = s;
        aB.textContent = n; aS.textContent = ' / ' + (res === Infinity ? '∞' : res);
        aN.textContent = W.reloadT > 0 ? 'Reloading…' : it.label;
        ammoEl.className = n === 0 ? 'empty' : n <= tool.mag * 0.25 && tool.mag > 1 ? 'low' : '';
      }
      aBar.style.width = (W.reloadT > 0 ? k : n / tool.mag) * 100 + '%';
      const gap = 5 + (W.bloom * 14 + Math.min(1, Math.hypot(p.vx, p.vz) / 6) * 5) * (1 - W.aim * 0.8);
      const q = cross.children;
      q[0].style.transform = `translate(-1px, ${-gap - 8}px)`; q[1].style.transform = `translate(-1px, ${gap}px)`;
      q[2].style.transform = `translate(${-gap - 8}px, -1px)`; q[3].style.transform = `translate(${gap}px, -1px)`;
      cross.style.opacity = game.thirdPerson ? 1 : Math.max(0, 1 - W.aim * 2.2);
    }
    if (markT > 0) { markT -= dt; mk.style.opacity = Math.max(0, markT / markDur); mk.style.transform = `translate(-50%, -50%) scale(${1 + (1 - markT / markDur) * 0.25})`; }
    if (streakT > 0) { streakT -= dt; if (streakT < 1) streakEl.style.opacity = Math.max(0, streakT); if (streakT <= 0) streak = 0; }
  };

  // ------------------------------------------------------------ per-frame state (aim, bloom, recoil recovery)
  const prevExt = game.extUpdate;
  game.extUpdate = (dt) => {
    if (prevExt) prevExt(dt);
    const p = game.player, held = p.held(), it = held ? ITEMS[held.id] : null;
    const modern = it && it.tool && it.tool.modern;
    if (!modern) { W.reloadT = 0; W.tool = null; W.held = null; }
    if (held && held.id !== W.lastId && modern) game.audio.play('gun_draw');
    W.lastId = held ? held.id : 0;
    if (!W.engaged || !modern) W.aimHeld = false;
    W.zoomK = W.tool && W.tool.gun === 'launcher' ? 0.28 : 0.4;
    W.aim += ((W.aimHeld ? 1 : 0) - W.aim) * (1 - Math.exp(-dt * 14));
    if (W.aim < 0.004) W.aim = 0; else if (W.aim > 0.996) W.aim = 1;
    W.bloom = Math.max(0, W.bloom - dt * (W.cd > 0 ? 0.6 : 3.2));
    if (W.rec > 0 && W.cd <= 0.02) { const s = Math.min(W.rec, dt * 0.22 + W.rec * dt * 6); W.rec -= s; p.pitch -= s; }
    if (W.warned > 0) W.warned -= dt;
    W.engaged = false;
  };

  // ------------------------------------------------------------ /kit: everything needed to try the new weapons
  const prevCmd = game.extraCommand;
  game.extraCommand = (name, args) => {
    if (name === 'kit') {
      for (const [n, c] of [['assault_rifle', 1], ['rocket_launcher', 1], ['tide_horn', 1], ['thunder_drum', 1], ['rifle_rounds', 256], ['rocket', 32], ['storm_shield', 1], ['night_goggles', 1], ['binoculars', 1], ['steak', 16], ['healing_potion', 2]]) game.giveItem(I[n], c);
      ui.chat('Kit ready: AR, RPG, ammo, boss callers, a Storm Shield, goggles and binoculars. R reloads, right click aims, F blocks, N switches night vision.', '#9cf');
      return true;
    }
    return prevCmd ? prevCmd(name, args) : false;
  };
}
