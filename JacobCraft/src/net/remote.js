// What one computer shows of things that live on another: the other players, and copies of the creatures, items and
// vehicles the host is running. Copies only glide between the positions they are sent; they never think for themselves.
import { DragonEgg } from '../game/finale.js';
import { ITEMS, maxStack } from '../game/items.js';
import { cloneStack, stackExtra } from '../game/inventory.js';
import { Entity, ItemEntity, FallingBlock } from '../game/entities.js';
import { XPOrb } from '../game/magic.js';
import { PrimedTNT, ThrownSpear } from '../game/combat.js';
import { Rocket } from '../game/firearms.js';
import { Boat } from '../game/boats.js';
import { Plane } from '../game/planes.js';
import { createMob, Projectile } from '../mobs/mobs.js';
import { MOBS } from '../mobs/defs.js';
import { Boulder, RootSpike } from '../mobs/bosses.js';
import { Villager } from '../mobs/villagers.js';
import { drawHuman, armorNames, normalizeLook } from '../gfx/human.js';
import { cleanName } from '../ui/customize.js';
import { newEmote, emoteStart, emoteTick } from '../game/emotes.js';
import { BLOCKS, IS_LIQUID } from '../world/blocks.js';

// ---------------------------------------------------------------- checking what arrives
export const num = (v, d = 0, lo = -3e7, hi = 3e7) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
export const int = (v, d = 0, lo = -3e7, hi = 3e7) => Math.round(num(v, d, lo, hi));
export const str = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '');
export const okPos = (a) => Array.isArray(a) && a.length >= 3 && a.slice(0, 3).every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 3e7);
export function okStack(s) {
  if (!s || typeof s !== 'object' || !ITEMS[s.id]) return null;
  const o = { id: s.id, count: int(s.count, 1, 1, 6400), dmg: num(s.dmg, 0, 0, 1e6) };
  if (s.ench && typeof s.ench === 'object') { o.ench = {}; for (const k of Object.keys(s.ench).slice(0, 16)) if (/^[a-z]{1,20}$/.test(k)) o.ench[k] = int(s.ench[k], 1, 0, 10); }
  if (s.loaded) o.loaded = true;
  if (typeof s.name === 'string') o.name = s.name.slice(0, 40);
  if (typeof s.ammo === 'number') o.ammo = int(s.ammo, 0, 0, 999);
  return o;
}
// plain data only: short strings that can never turn into page markup, and nothing nested too deep
export function plain(v, depth = 0) {
  if (typeof v === 'string') return v.replace(/[<>&"]/g, '').slice(0, 80);
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (typeof v === 'boolean' || v === null) return v;
  if (typeof v !== 'object' || depth > 5) return null;
  if (Array.isArray(v)) return v.slice(0, 200).map(x => plain(x, depth + 1));
  const o = {}; for (const k of Object.keys(v).slice(0, 80)) if (/^[A-Za-z_][A-Za-z0-9_]{0,30}$/.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k)) o[k] = plain(v[k], depth + 1);
  return o;
}
export const r2 = (v) => Math.round(v * 100) / 100;
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ---------------------------------------------------------------- gliding between updates
// follow() takes in the newest position, glide() moves smoothly toward it over the time updates usually take to come.
export function follow(e, x, y, z, yaw) {
  const now = performance.now(), n = e._n || (e._n = { at: now - 100, gap: 0.1, t: 1 });
  const gap = Math.min(0.5, Math.max(0.03, (now - n.at) / 1000));
  n.at = now; n.gap += (gap - n.gap) * 0.25;
  const far = n.x === undefined || Math.hypot(x - e.x, y - e.y, z - e.z) > 14;
  if (far) { e.x = x; e.y = y; e.z = z; e.yaw = yaw; }
  n.fx = e.x; n.fy = e.y; n.fz = e.z; n.fa = e.yaw;
  n.x = x; n.y = y; n.z = z; n.da = wrapA(yaw - e.yaw); n.t = 0; n.dur = Math.max(0.05, Math.min(0.45, n.gap * 1.25));
  e.vx = (x - n.fx) / n.dur; e.vy = (y - n.fy) / n.dur; e.vz = (z - n.fz) / n.dur;
}
export function glide(e, dt) {
  const n = e._n; if (!n || n.x === undefined || n.t >= 1) { if (n) e.vx = e.vy = e.vz = 0; return; }
  n.t = Math.min(1, n.t + dt / n.dur);
  e.x = n.fx + (n.x - n.fx) * n.t; e.y = n.fy + (n.y - n.fy) * n.t; e.z = n.fz + (n.z - n.fz) * n.t; e.yaw = n.fa + n.da * n.t;
}

// ---------------------------------------------------------------- what is sent about a creature or thing
const KEYS = ['hp', 'maxHp', 'hurtT', 'deathT', 'grazeT', 'rearing', 'swipe', 'chargePose', 'slamPose', 'slamArm', 'throwPose', 'jawOpen', 'brace', 'spin', 'gulp', 'rooted', 'dormant', 'awake', 'stunT', 'enraged',
  'riseT', 'leaveT', 'charge', 'groundY', 'lureHp', 'flying', 'flapAmt', 'pitch', 'roll', 'breathing', 'breathingWild', 'angryT', 'fireT', 'sitting', 'sheared', 'saddled', 'tamed', 'sleeping', 'working',
  'talking', 'waveT', 'staggerT', 'onGround', 'baby', 'headYaw', 'headPitch', 'trust', 'broken', 'gear', 'fuse', 'sink', 'growT',
  'bank', 'flapT', 'leap', 'loungeT', 'groomT', 'pounceT', 'jumpCharge', 'landT', 'windAnim', 'attackAnim', 'aiming', 'swell', 'staredT', 'screamT', 'hidden', 'flash', 'actN', 'phase2', 'watchedNow', 'closer', 'chatTalk'];
// numbers that count down by themselves only matter while they are above zero, and roughly
const COARSE = new Set(['angryT', 'stunT', 'fireT', 'waveT', 'grazeT', 'staggerT', 'fuse', 'groundY', 'flapT', 'loungeT', 'groomT']);
const REST = { deathT: -1 };
export function readState(e) {
  let o = null;
  for (const k of KEYS) {
    let v = e[k];
    if (v === undefined || v === null || typeof v === 'object') continue;
    if (k === 'growT') v = e.baby && e.fit ? Math.ceil(v / 10) * 10 : 0; // only dragons change size as they grow
    if (typeof v === 'number') v = COARSE.has(k) ? Math.round(v * 5) / 5 : r2(v); else if (v === true) v = 1; else if (v === false) v = 0; else continue;
    if (v === (REST[k] ?? 0)) continue;
    (o || (o = {}))[k] = v;
  }
  if (e.beam && e.beam.hx) (o || (o = {})).beam = [e.beam.x, e.beam.y, e.beam.z, e.beam.hx, e.beam.hy, e.beam.hz].map(r2);
  if (e.paint) (o || (o = {})).paint = e.paint;
  if (e.type === 'item') (o || (o = {})).n = e.stack.count;
  if (e.rider || e.leased) (o || (o = {})).ridden = 1;
  return o;
}
const FLAGS = new Set(['rooted', 'dormant', 'awake', 'enraged', 'flying', 'breathing', 'breathingWild', 'sitting', 'sheared', 'saddled', 'tamed', 'sleeping', 'working', 'talking', 'onGround', 'baby', 'broken', 'aiming', 'hidden', 'phase2', 'chatTalk']);
export function writeState(e, o) {
  o = o && typeof o === 'object' ? o : {};
  let remodel = false;
  for (const k of KEYS) {
    if (e[k] === undefined && o[k] === undefined) continue;
    const v = num(o[k], REST[k] ?? 0);
    if (k === 'headYaw' || k === 'headPitch') { e['_' + k] = v; continue; }
    const nv = FLAGS.has(k) ? !!v : v;
    if ((k === 'sheared' || k === 'saddled' || k === 'baby' || k === 'tamed') && !!e[k] !== nv) remodel = true;
    e[k] = nv;
  }
  if (Array.isArray(o.beam) && o.beam.length === 6) { const b = o.beam.map(v => num(v)); e.beam = { x: b[0], y: b[1], z: b[2], hx: b[3], hy: b[4], hz: b[5], tick: 0, burn: 0 }; } else if (e.beam) e.beam = null;
  if (typeof o.paint === 'string' && /^[a-z_]{2,20}$/.test(o.paint) && e.type === 'plane') e.paint = o.paint;
  if (o.n !== undefined && e.type === 'item') e.stack.count = int(o.n, 1, 1, 6400);
  if (e._copy) e.rider = o.ridden ? OTHER : null;
  if (remodel && e.setModel) e.setModel();
  if (e.fit) e.fit();
}
const OTHER = { other: true, dead: false, x: 0, y: 0, z: 0 }; // stands for "somebody else is riding this"

// everything another computer needs to build its own copy of this thing (null: it does not get one)
export function describe(e) {
  if (e.type === 'mob') return Object.assign({ t: 'mob', k: e.kind, v: e.variant }, e.serialize() || (e.extraData ? { extra: e.extraData() } : null), { b: e.baby ? 1 : 0 });
  if (e.type === 'item') return { t: 'item', s: cloneStack(e.stack), label: e.label || undefined };
  if (e.type === 'xp') return { t: 'xp', v: e.value };
  if (e.type === 'tnt') return { t: 'tnt', fuse: e.fuse };
  if (e.type === 'boat' || e.type === 'plane' || e.type === 'dragon_egg') return e.serialize();
  return null;
}

// build the local copy
export function makeCopy(net, id, d, x, y, z, yaw) {
  const g = net.g; let e = null;
  d = Object.assign(plain(d), { s: d.s });
  if (d.t === 'mob') {
    if (!Object.prototype.hasOwnProperty.call(MOBS, d.k)) return null;
    const extra = d.extra && typeof d.extra === 'object' ? d.extra : undefined;
    e = createMob(g, d.k, x, y, z, { hp: typeof d.hp === 'number' ? d.hp : undefined, variant: d.v, baby: !!d.b, tamed: !!d.tm, saddled: !!d.sd, sheared: !!d.sh, sitting: !!d.si, yaw, home: d.home, persistent: false, data: extra, markerId: 'net' + id });
    if (extra && e.loadExtra) try { e.loadExtra(extra); } catch (err) { /* older or odd data: the plain creature will do */ }
    const anim = e.updateAnim;
    e.update = function (dt) {
      this.age += dt; if (this.hurtT > 0) this.hurtT -= dt; if (this.deathT >= 0) this.deathT += dt;
      glide(this, dt); this.lookAt = null; anim.call(this, dt);
      this.headYaw = (this._hy = (this._hy || 0) + ((this._headYaw || 0) - (this._hy || 0)) * Math.min(1, dt * 8)); this.headPitch = (this._hp = (this._hp || 0) + ((this._headPitch || 0) - (this._hp || 0)) * Math.min(1, dt * 8));
      if (this.trail) { const l = this.trail[0]; if (!l || Math.hypot(l[0] - this.x, l[1] - this.y, l[2] - this.z) > 0.25) { this.trail.unshift([this.x, this.y, this.z]); if (this.trail.length > this.nSeg * 8 + 10) this.trail.pop(); } }
      if (this.fireT > 0 && Math.random() < dt * 12) g.particles.flame(this.x, this.y + this.h * Math.random(), this.z);
    };
    e.hurt = (amount, src = {}) => net.hitCopy(e, amount, src);
    e.weakHit = (dmg) => { net.send(['weak', id, r2(num(dmg))]); };
    if (!(e instanceof Villager)) e.interact = (p, held) => net.useCopy(e, p, held);
    e.mount = () => { net.askRide(e); };
    if (e.isBoss) g.bossAlive.set('net:' + id, e);
  } else if (d.t === 'item') {
    const s = okStack(d.s); if (!s) return null;
    e = new ItemEntity(g, x, y, z, s); e.update = function (dt) { this.age += dt; glide(this, dt); };
  } else if (d.t === 'xp') { e = new XPOrb(g, x, y, z, int(d.v, 1, 1, 50)); e.update = function (dt) { this.age += dt; glide(this, dt); }; }
  else if (d.t === 'tnt') { e = new PrimedTNT(g, x, y, z, num(d.fuse, 4)); e.update = function (dt) { this.age += dt; this.fuse -= dt; glide(this, dt); if (Math.random() < dt * 14) g.particles.smoke(this.x, this.y + 1, this.z, 1, 0.3); }; }
  else if (d.t === 'boat' || d.t === 'plane') {
    e = d.t === 'boat' ? new Boat(g, x, y, z, yaw) : new Plane(g, d.kind === 'warbird' ? 'warbird' : 'biplane', x, y, z, yaw, { paint: str(d.paint, 20) || undefined, hp: typeof d.hp === 'number' ? d.hp : undefined, broken: !!d.broken });
    e.update = function (dt) { this.age += dt; if (this.hurtT > 0) this.hurtT -= dt; glide(this, dt); if (this.rider && this.type === 'boat') this.paddle += Math.hypot(this.vx, this.vz) * dt * 1.2; if (this.type === 'plane' && this.rider) this.spin += 32 * dt; };
    e.hurt = (amount, src = {}) => net.hitCopy(e, amount, src);
    if (d.t === 'boat') e.interact = () => (e.rider ? false : (net.askRide(e), true)); else e.mount = () => { net.askRide(e); };
  }
  else if (d.t === 'dragon_egg') { e = new DragonEgg(g, x, y, z, num(d.hatch, 60, 0, 60)); e.update = function (dt) { this.age += dt; if (this.hatch > 0.5) this.hatch -= dt; this.twinkle(dt); }; }
  if (!e) return null;
  e._copy = true; e._id = id; e.persistent = false;
  e.x = x; e.y = y; e.z = z; e.yaw = yaw;
  return e;
}

// ---------------------------------------------------------------- shots and flying things seen from another computer
const NOBODY = { nobody: true, riding: null, hw: 0, h: 0, x: 0, y: 0, z: 0 };
export function describeShot(e) {
  const p = [r2(e.x), r2(e.y), r2(e.z)], v = [r2(e.vx), r2(e.vy), r2(e.vz)];
  if (e instanceof Projectile) return { g: 'p', k: e.kind, p, v, c: e.crit ? 1 : 0, b: e.burning ? 1 : 0, col: e.color || undefined };
  if (e instanceof ThrownSpear) return { g: 's', s: e.stack.id, p, v };
  if (e instanceof Rocket) return { g: 'r', p, d: e.d.map(r2) };
  if (e instanceof Boulder) return { g: 'b', p, v, z: e.size, f: e.fire ? 1 : 0, c: e.color, c2: e.color2 };
  if (e instanceof RootSpike) return { g: 'k', p, c: e.c, c2: e.c2 };
  if (e instanceof FallingBlock) return { g: 'f', p, id: e.block, m: e.meta, ty: e.targetY };
  return null;
}
const color = (c, d) => (Array.isArray(c) && c.length === 3 ? c.map(v => num(v, 0, 0, 4)) : d);
export function makeShot(g, d) {
  if (!okPos(d.p)) return null;
  const [x, y, z] = d.p, v = okPos(d.v) ? d.v.map(n => num(n, 0, -200, 200)) : [0, 0, 0];
  let e = null;
  if (d.g === 'p') {
    e = new Projectile(g, NOBODY, x, y, z, v[0], v[1], v[2], ['arrow', 'thorn', 'bolt', 'ice', 'fire', 'snowball', 'magic'].includes(d.k) ? d.k : 'arrow', 0);
    e.crit = !!d.c; e.burning = !!d.b; if (d.col) e.color = color(d.col);
    e.hitEntity = function () { this.burst(); this.dead = true; };
    const hb = e.hitBlock; e.hitBlock = function (a, b, c, id) { if (this.kind === 'arrow' || this.kind === 'bolt') { hb.call(this, a, b, c, id); this.life = 12; } else { this.burst(); this.dead = true; } };
    e.tryPickup = () => {};
  } else if (d.g === 's') {
    if (!ITEMS[d.s] || !ITEMS[d.s].tool) return null;
    e = new ThrownSpear(g, NOBODY, x, y, z, v[0], v[1], v[2], { id: d.s, count: 1, dmg: 0 }, 0);
    e.persistent = false; e.life = 12; e.tryPickup = () => {}; e.serialize = () => null;
    e.update = function (dt) {
      this.age += dt; this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
      if (this.state !== 'fly') return;
      this.vy -= 16 * dt;
      for (let s = 0; s < 4; s++) { const nx = this.x + this.vx * dt / 4, ny = this.y + this.vy * dt / 4, nz = this.z + this.vz * dt / 4, id = g.world.getBlock(nx, ny, nz); if (id && BLOCKS[id].solid) { this.state = 'stuck'; return; } this.x = nx; this.y = ny; this.z = nz; }
      this._yaw = Math.atan2(-this.vx, -this.vz); this._pitch = Math.atan2(this.vy, Math.hypot(this.vx, this.vz));
    };
  } else if (d.g === 'r') {
    if (!okPos(d.d)) return null;
    e = new Rocket(g, NOBODY, x, y, z, d.d.map(n => num(n, 0, -1, 1)), 0); e.boom = function () { this.dead = true; };
  } else if (d.g === 'b') {
    e = new Boulder(g, NOBODY, x, y, z, v[0], v[1], v[2], { size: num(d.z, 1.2, 0.2, 4), fire: !!d.f, color: color(d.c), color2: color(d.c2) });
    e.explode = function (a, b, c) { this.dead = true; g.particles.poof(a, b, c, 16); if (this.fire) for (let i = 0; i < 12; i++) g.particles.ember(a, b, c, 2); };
  } else if (d.g === 'k') e = new RootSpike(g, x, y, z, color(d.c), color(d.c2));
  else if (d.g === 'f') { if (!BLOCKS[d.id]) return null; e = new FallingBlock(g, x - 0.5, y, z - 0.5, d.id, int(d.m, 0, 0, 255), num(d.ty, y - 1)); }
  if (e) e._ghost = true;
  return e;
}

// ---------------------------------------------------------------- another player
// On the host this also stands in for that player whenever a creature, an item on the ground or a blast deals with them:
// it answers like the real Player would, and passes what happened on to that player's own computer.
const F = { sprint: 1, ground: 2, fly: 4, sneak: 8, ride: 16, eat: 32, chute: 64, dead: 128, creative: 256, sleep: 512, wet: 1024, eyeWet: 2048, block: 4096, optic: 8192, optic1: 16384 };
export function packPlayer(s, p) {
  const f = (s.sprinting ? F.sprint : 0) | (s.onGround ? F.ground : 0) | (s.flying ? F.fly : 0) | (s.sneaking ? F.sneak : 0) | (s.riding ? F.ride : 0) | (s.eating ? F.eat : 0) | (s.chute ? F.chute : 0)
    | (p.dead ? F.dead : 0) | (p.creative ? F.creative : 0) | (s.bed ? F.sleep : 0) | (p.liquid.inWater ? F.wet : 0) | (p.liquid.eyeInWater ? F.eyeWet : 0) | (s.block ? F.block : 0) | (s.optic ? s.armor[5] === 'spyglass' ? F.optic1 : F.optic : 0);
  const a = [r2(s.x), r2(s.y), r2(s.z), r2(s.yaw), r2(s.pitch), f, r2(s.swing), r2(s.bow), r2(s.load), r2(s.hurtTime > 0 ? s.hurtTime : 0), r2(s.bobAmt)];
  if (s.bed) a[11] = [r2(s.bed.x), r2(s.bed.z), r2(s.bed.yaw)]; else if (s.tilt) a[11] = s.tilt.map(r2);
  if (s.emote) { if (!a[11]) a[11] = 0; a[12] = s.emote.n; }
  return a;
}

export class RemotePlayer extends Entity {
  constructor(net, id) {
    super(net.g, 0, -100, 0);
    this.type = 'player'; this.net = net; this.pid = id; this.isPlayer = true; this.name = 'Player';
    this.hw = 0.3; this.h = 1.8; this.pitch = 0; this.memo = {}; this.s = null; this.solidBody = false;
    this.health = this.maxHealth = 20; this.invuln = 0; this.lastDamage = 0;
    this.effects = {}; this.fireTime = 0; this.knockX = this.knockZ = 0; this.xp = 0; this.blessings = []; this.selected = 0;
    this.liquid = { water: 0, inWater: false, lava: false, eyeInWater: false };
    this.stack = null; this.look = normalizeLook(null); this.names = []; this.flags = 0; this.stepD = 0; this.eyeCur = 1.62;
    this.free = 36; this.room = {};
    const me = this;
    this.armor = { size: 4, slots: [null, null, null, null], changed() {} };
    this.off = { size: 1, slots: [null], changed() {} };
    this.inventory = {
      size: 36, slots: [], changed() {},
      count: () => 0, remove: () => 0, get: () => null,
      // how many fit is worked out from what that player last reported; whatever is taken goes straight to them
      add(sid, count, dmg = 0, order = null, extra = null) {
        const ms = extra ? 1 : maxStack(sid), part = extra ? 0 : (me.room[sid] || 0), n = Math.min(count, part + me.free * ms);
        if (n <= 0) return count;
        const over = Math.max(0, n - part); me.room[sid] = Math.max(0, part - n) + (Math.ceil(over / ms) * ms - over); me.free -= Math.ceil(over / ms);
        me.tell(['give', Object.assign({ id: sid, count: n, dmg }, extra || {}), 1]);
        return count - n;
      },
    };
    this.inventory.addStack = (s, o) => (s ? this.inventory.add(s.id, s.count, s.dmg || 0, o, stackExtra(s)) : 0);
  }
  tell(m) { if (this.peer) this.peer.send(m); }
  get hittable() { return !!this.net.pvp && !this.dead && !this.creative; }
  get creative() { return !!(this.flags & F.creative); }
  get gamemode() { return this.creative ? 'creative' : 'survival'; }
  get sneaking() { return !!(this.flags & F.sneak); }
  get sprinting() { return !!(this.flags & F.sprint); }
  get flying() { return !!(this.flags & F.fly); }
  get sleepingNow() { return !!(this.flags & F.sleep); }
  get riding() { return this.flags & F.ride ? OTHER : null; }
  set riding(v) { void v; }
  get eyeY() { return this.y + this.eyeCur; }
  held() { return this.stack; }
  lookDir() { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  armorPoints() { let p = 0; for (const s of this.armor.slots) if (s) p += ITEMS[s.id].armor.pts; return p; }
  heal(n) { this.tell(['heal', n]); }
  exhaust() {}
  eat() {}

  setInfo(i) {
    if (!i || typeof i !== 'object') return;
    if (i.name !== undefined) this.name = cleanName(i.name);
    if (i.look !== undefined) this.look = normalizeLook(i.look);
    if (i.held !== undefined) this.stack = okStack(i.held);
    if (Array.isArray(i.armor)) { this.armor.slots = [0, 1, 2, 3].map(k => (ITEMS[i.armor[k]] && ITEMS[i.armor[k]].armor ? { id: i.armor[k], count: 1, dmg: 0 } : null)); this.off.slots = [ITEMS[i.armor[4]] && ITEMS[i.armor[4]].shield ? { id: i.armor[4], count: 1, dmg: 0 } : null]; this.names = armorNames(this.armor, this.off); this.names1 = {}; for (const n of ['binoculars', 'spyglass']) this.names1[n] = armorNames(this.armor, this.off, n); }
    if (i.free !== undefined) { this.free = int(i.free, 0, 0, 36); this.room = {}; if (i.room && typeof i.room === 'object') for (const k of Object.keys(i.room).slice(0, 60)) if (ITEMS[k]) this.room[k] = int(i.room[k], 0, 0, 6400); }
    if (Array.isArray(i.bless)) this.blessings = i.bless.filter(b => typeof b === 'string').slice(0, 12);
    if (i.hp !== undefined) this.health = num(i.hp, 20, 0, 100);
  }
  setState(a) {
    if (!okPos(a)) return;
    follow(this, a[0], a[1], a[2], num(a[3]));
    this.pitch = num(a[4], 0, -1.6, 1.6); this.flags = int(a[5], 0, 0, 65535); this.dead = false; this.isDead = !!(this.flags & F.dead);
    this.onGround = !!(this.flags & F.ground); this.liquid.inWater = !!(this.flags & F.wet); this.liquid.eyeInWater = !!(this.flags & F.eyeWet);
    const x = a[11], tri = Array.isArray(x) && x.length === 3 ? x.map(v => num(v)) : null;
    this.s = { swing: num(a[6], 0, 0, 1), bow: num(a[7], 0, 0, 2), load: num(a[8], 0, 0, 1), hurtTime: num(a[9], 0, 0, 1), bobAmt: num(a[10], 0, 0, 2), bed: this.sleepingNow && tri ? { x: tri[0], z: tri[1], yaw: tri[2] } : null, tilt: !this.sleepingNow && tri ? tri : null };
    const en = int(a[12], 0, 0, 8);
    if (en !== (this.emoteN || 0)) { this.emoteN = en; this.emote = newEmote(en); if (this.emote) this.net.quietly(() => emoteStart(this.game, this, this.emote)); }
    this.seen = performance.now();
  }
  update(dt) {
    this.age += dt;
    glide(this, dt);
    if (this.invuln > 0) this.invuln -= dt;
    this.eyeCur += ((this.sneaking ? 1.32 : 1.62) - this.eyeCur) * Math.min(1, dt * 12);
    const s = this.s; if (!s) return;
    if (this.emote) { this.net.quietly(() => emoteTick(this.game, this, this.emote, dt)); if (this.emote.t > this.emote.dur) this.emote = null; }
    if (s.swing > 0) s.swing = Math.max(0, s.swing - dt * 3);
    if (s.hurtTime > 0) s.hurtTime -= dt;
    // footsteps, walked here rather than sent
    const sp = Math.hypot(this.vx, this.vz);
    this.bobPhase = (this.bobPhase || 0) + sp * dt * 1.55;
    if (this.onGround && !this.sneaking && !(this.flags & F.ride) && (this.stepD += sp * dt) > 2.1) {
      this.stepD = 0;
      const g = this.game, bx = Math.floor(this.x), by = Math.floor(this.y - 0.2), bz = Math.floor(this.z), id = g.world.getBlock(bx, by, bz);
      if (id && !IS_LIQUID[id]) this.net.quietly(() => g.audio.blockSound(id, 'step', bx, by, bz));
    }
  }
  render(er, Fr) {
    const s = this.s; if (!s || this.isDead) return;
    const eyes = this.flags & F.optic ? 'binoculars' : this.flags & F.optic1 ? 'spyglass' : '';
    drawHuman(this.game, er, Fr, {
      x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, vx: this.vx, vy: this.vy, vz: this.vz, bobPhase: this.bobPhase || 0, bobAmt: s.bobAmt, sprinting: this.sprinting, onGround: this.onGround, flying: this.flying,
      sneaking: this.sneaking, riding: !!(this.flags & F.ride), swing: s.swing, held: this.stack, armor: eyes && this.names1 ? this.names1[eyes] : this.names, block: !!(this.flags & F.block), optic: !!eyes, look: this.look, hurtTime: s.hurtTime, bow: s.bow, load: s.load, eating: !!(this.flags & F.eat), bed: s.bed, tilt: s.tilt, chute: !!(this.flags & F.chute), emote: this.emote,
    }, this.memo);
  }

  // ---- standing in for the real player on the host
  begin() { if (this._d) { this._d++; return; } this._d = 1; this.knockX = this.knockZ = 0; this.fireTime = 0; this.effects = {}; this._b = [this.vx, this.vy, this.vz]; }
  end() {
    if (--this._d) return;
    const b = this._b, m = {};
    if (this.vx !== b[0]) m.x = r2(this.vx); if (this.vy !== b[1]) m.y = r2(this.vy); if (this.vz !== b[2]) m.z = r2(this.vz);
    if (this.knockX) m.kx = r2(this.knockX); if (this.knockZ) m.kz = r2(this.knockZ);
    if (this.fireTime > 0) m.fire = r2(this.fireTime);
    const ef = Object.entries(this.effects); if (ef.length) m.eff = Object.fromEntries(ef.map(([k, v]) => [k, r2(v)]));
    if (Object.keys(m).length) this.tell(['push', m]);
    this.vx = b[0]; this.vy = b[1]; this.vz = b[2]; this.knockX = this.knockZ = 0; this.fireTime = 0; this.effects = {};
  }
  damage(amount, cause = 'generic', bypass = false, source = null) {
    if (this.isDead || this.creative || !this.peer) return false;
    if (this.invuln > 0) { if (amount <= this.lastDamage) return false; } else this.invuln = 0.5;
    this.lastDamage = amount;
    this.tell(['dmg', r2(amount), cause, bypass ? 1 : 0, source && okPos([source.x, source.y, source.z]) ? { name: source.name ? String(source.name).slice(0, 40) : undefined, x: r2(source.x), y: r2(source.y), z: r2(source.z) } : null]);
    // behind a raised shield they will stop it themselves: no knockback, no burning
    if ((this.flags & F.block) && this.off.slots[0] && !bypass && (cause === 'mob' || cause === 'player') && source && okPos([source.x, source.y, source.z])) {
      const dx = source.x - this.x, dz = source.z - this.z, l = Math.hypot(dx, dz) || 1;
      if ((-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / l > 0.2) return false;
    }
    return true;
  }
  // hit by another player
  hurt(amount, src = {}) {
    if (!this.net.pvp || this.isDead || this.creative) return false;
    if (!this.net.host) { this.net.send(['hitp', this.pid, r2(amount), src.dir ? src.dir.map(r2) : null, r2(src.knock ?? 1)]); return true; }
    const by = src.entity || {};
    if (!this.damage(amount, 'player', false, { name: by.isPlayer ? by.name : cleanName(this.game.settings.playerName), x: num(by.x), y: num(by.y), z: num(by.z) })) return false;
    const d = src.dir; if (d) { const l = Math.hypot(d[0], d[2]) || 1, k = (src.knock ?? 1) * 5; this.tell(['push', { kx: r2(d[0] / l * k), kz: r2(d[2] / l * k), y: 4 }]); }
    return true;
  }
  serialize() { return null; }
}
