// Playing together. One computer is the host: it runs the real world, exactly as in single player. Everyone else runs a
// client: their own player moves and digs without waiting for anyone, and everything else in the world (creatures,
// dropped items, weather, other people's building) is a copy kept up to date by the host.
//
// Messages are small arrays, [kind, ...]. Whatever arrives is checked before use, and one bad message can do no more than
// be ignored: a friend's computer is trusted to play, not to be well behaved.
import { popEgg } from '../game/finale.js';
import { PETS } from '../mobs/mobs.js';
import { beat, b64, unb64, rid } from './links.js';
import { RemotePlayer, packPlayer, describe, describeShot, makeCopy, makeShot, readState, writeState, follow, glide, num, int, str, okPos, okStack, plain, r2 } from './remote.js';
import { playerState, currentLook } from '../game/playerModel.js';
import { cleanName } from '../ui/customize.js';
import { rleEncode, rleDecode, splitBlocks, joinBlocks } from '../game/save.js';
import { cloneStack, stackExtra, Inventory } from '../game/inventory.js';
import { ITEMS, maxStack } from '../game/items.js';
import { smeltResult } from '../game/recipes.js';
import { MOBS } from '../mobs/defs.js';
import { BLOCKS, IS_LIQUID, B } from '../world/blocks.js';
import { CHUNK_VOL } from '../world/constants.js';
import { CampfireFood, tileData, TILE_SIZE } from '../game/tiles.js';
import { cleanSign } from '../game/decor.js';
import { ItemEntity } from '../game/entities.js';
import { XPOrb } from '../game/magic.js';
import { PrimedTNT } from '../game/combat.js';

export const PROTO = 3, MAX_PLAYERS = 8;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const keyOf = (x, z) => (x >> 4) + ',' + (z >> 4);
// sounds a player makes themselves are played without a place; others hear them from where that player stands
const MY_SOUNDS = new Set(['gunshot', 'blunderbuss', 'rifle', 'rifle_reef', 'rocket_launch', 'crossbow_fire', 'bow', 'spear_throw', 'hurt', 'death', 'burp', 'eat', 'drink', 'tide_horn', 'thunder_drum', 'magic', 'swing', 'break_tool', 'shield_block', 'shield_perfect']);
const OWN_EARS = new Set(['flutter', 'rocket_fly']);
const FX = ['blockBreak', 'poof', 'hearts', 'crit', 'sparkle'];

// ---------------------------------------------------------------- squeezing world pieces for the trip
const squeeze = async (u8, back) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(back ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'))).arrayBuffer());
async function packChunk(blocks, meta, v = 2) {
  const s = splitBlocks(blocks), a = s.b, b = rleEncode(meta), h = s.h || [], u = new Uint8Array(7 + a.length + b.length + h.length);
  u[0] = a.length & 255; u[1] = (a.length >> 8) & 255; u[2] = (a.length >> 16) & 255; u[3] = v;
  u[4] = b.length & 255; u[5] = (b.length >> 8) & 255; u[6] = (b.length >> 16) & 255;
  u.set(a, 7); u.set(b, 7 + a.length); u.set(h, 7 + a.length + b.length);
  return typeof CompressionStream === 'function' ? 'z' + b64(await squeeze(u)) : 'r' + b64(u);
}
async function openChunk(s) {
  let u = unb64(s.slice(1)); if (s[0] === 'z') u = await squeeze(u, true);
  const n = u[0] | u[1] << 8 | u[2] << 16, k = n + (u[4] | u[5] << 8 | u[6] << 16);
  return { blocks: joinBlocks(u.subarray(7, 7 + n), u.subarray(7 + k)), meta: rleDecode(u.subarray(7 + n, 7 + k), CHUNK_VOL), v: u[3] };
}

// ================================================================ what host and client share
class Session {
  constructor(game, app) {
    this.g = game; this.app = app; this.players = new Map(); this.undo = []; this.muted = 0; this.noSnd = 0; this.ctx = null;
    this.pvp = false; this.cheats = true; this.tags = new Map(); this.budget = 60; this.seqs = {}; this.over = false;
    this.offBeat = beat.on(() => app.backgroundTick());
  }
  get host() { return false; }
  get client() { return false; }
  // put something of ours in front of a function, and take it away again when the session ends
  wrap(o, k, make) {
    const own = Object.prototype.hasOwnProperty.call(o, k), prev = o[k];
    o[k] = make((...a) => prev.apply(o, a));
    this.undo.push(() => { if (own) o[k] = prev; else delete o[k]; });
  }
  quietly(fn) { this.muted++; try { return fn(); } finally { this.muted--; } }
  shared() {
    const g = this.g, A = g.audio;
    this.me = g.player;
    // slowed-down hits and boss deaths would slow everybody, so they rest while playing together
    this.wrap(g, 'hitStop', () => () => {});
    this.wrap(g, 'slowMo', () => () => {});
    const at = (pos) => (pos && okPos([pos.x, pos.y, pos.z]) ? [r2(pos.x), r2(pos.y), r2(pos.z)] : null);
    this.wrap(A, 'play', (play) => (name, pos, pitch) => {
      if (this.ctx && !pos && !this.muted) { this.ctx.tell(['snd', 0, name, null, pitch]); return; }
      play(name, pos, pitch);
      const p = at(pos) || (MY_SOUNDS.has(name) ? at(this.me) : null);
      if (p && !OWN_EARS.has(name)) this.share(['snd', 0, name, p, pitch === undefined ? 1 : r2(pitch)], p);
    });
    this.wrap(A, 'mob', (play) => (kind, pos, pitch) => { play(kind, pos, pitch); const p = at(pos); if (p) this.share(['snd', 1, kind, p, pitch === undefined ? 1 : r2(pitch)], p); });
    this.wrap(A, 'blockSound', (play) => (id, kind, x, y, z) => { play(id, kind, x, y, z); if (okPos([x, y, z])) this.share(['snd', 2, id, [r2(x), r2(y), r2(z)], 1, kind], [x, y, z]); });
    FX.forEach((name, i) => this.wrap(g.particles, name, (draw) => (...a) => { draw(...a); if (okPos(a) && (name !== 'sparkle' || (a[4] || 1) >= 5)) this.share(['fx', i, ...a.map(v => (typeof v === 'number' ? r2(v) : v))], a); }));
  }
  // sounds and puffs of particles are extras: only so many a second go out
  share(m, p) { if (this.muted || (this.noSnd && m[0] === 'snd') || this.budget < 1) return; this.budget--; this.shareOut(m, p); }
  hear(m) {
    const p = m[3], A = this.g.audio, pitch = num(m[4], 1, 0.2, 4);
    if (p !== null && !okPos(p)) return;
    const pos = p ? { x: p[0], y: p[1], z: p[2] } : null;
    this.quietly(() => { if (m[1] === 0) A.play(str(m[2], 40), pos, pitch); else if (m[1] === 1 && pos) A.mob(str(m[2], 40), pos, pitch); else if (m[1] === 2 && pos && BLOCKS[m[2]]) A.blockSound(m[2], str(m[5], 12), p[0], p[1], p[2]); });
  }
  see(m) {
    const name = FX[m[1]], a = m.slice(2); if (!name || !okPos(a)) return;
    const c = Array.isArray(a[3]) ? a[3].map(v => num(v, 1, 0, 4)) : a[3];
    if (name === 'blockBreak' && !BLOCKS[a[3]]) return;
    if (name === 'sparkle' && (!Array.isArray(c) || c.length !== 3)) return;
    this.quietly(() => this.g.particles[name](a[0], a[1], a[2], name === 'poof' ? int(a[3], 8, 1, 40) : c, int(a[4], 5, 1, 40)));
  }
  fresh(kind, from, n) { const k = kind + from; if (typeof n !== 'number' || n <= (this.seqs[k] || 0)) return false; this.seqs[k] = n; return true; }
  newPlayer(pid) { const r = new RemotePlayer(this, pid); this.players.set(pid, r); this.addRaw(r); return r; }
  dropPlayer(pid) { const r = this.players.get(pid); if (!r) return; r.dead = true; this.players.delete(pid); }
  addRaw(e) { this.g.entities.list.push(e); return e; }

  // what the others need to know about you, sent whenever it changes
  myInfo() {
    const g = this.g, p = this.me, inv = p.inventory, room = {}; let free = 0;
    for (const s of inv.slots) { if (!s) { free++; continue; } if (stackExtra(s)) continue; const left = maxStack(s.id) - s.count; if (left > 0 && !s.dmg) room[s.id] = (room[s.id] || 0) + left; }
    return { name: cleanName(g.settings.playerName), look: currentLook(g.settings), held: cloneStack(p.held()), sel: p.selected, armor: p.armor.slots.concat(p.off.slots).map(s => (s ? s.id : 0)), bless: p.blessings || [], hp: Math.ceil(p.health), free, room };
  }
  infoChanges() {
    const i = this.myInfo(), was = this._info || (this._info = {}), out = {}; let any = false;
    for (const k in i) { const s = k === 'look' ? i[k] : JSON.stringify(i[k]); if (was[k] !== s) { was[k] = s; out[k] = i[k]; any = true; } }
    if (out.free !== undefined || out.room !== undefined) { out.free = i.free; out.room = i.room; }
    return any ? out : null;
  }

  // names above heads
  labels() {
    const g = this.g, F = g.lastF, r = g.renderer;
    const box = this.tagBox || (this.tagBox = Object.assign(document.createElement('div'), { id: 'nameTags' }));
    if (!box.isConnected) g.ui.hud.appendChild(box);
    const seen = new Set();
    if (F && r.viewProj && !g.hideHud) for (const e of this.players.values()) {
      if (e.isDead || !e.s) continue;
      const m = r.viewProj, x = e.x - F.camPos[0], y = e.y + (e.sleepingNow ? 1 : e.sneaking ? 1.95 : 2.2) - F.camPos[1], z = e.z - F.camPos[2], w = m[3] * x + m[7] * y + m[11] * z + m[15], d = Math.hypot(x, y, z);
      if (w <= 0.1 || d > (e.sneaking ? 14 : 64)) continue;
      let t = this.tags.get(e); if (!t) { t = document.createElement('div'); box.appendChild(t); this.tags.set(e, t); }
      if (t.textContent !== e.name) t.textContent = e.name;
      const zoom = parseFloat(document.getElementById('ui').style.zoom) || 1;
      t.style.left = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth / zoom + 'px';
      t.style.top = (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * innerHeight / zoom + 'px';
      t.style.fontSize = Math.max(12, Math.min(20, 90 / d + 10)) + 'px';
      seen.add(e);
    }
    for (const [e, t] of this.tags) if (!seen.has(e)) { t.remove(); this.tags.delete(e); }
  }
  alive() { return [this.me]; }
  eachPlayer(fn) { fn(this.me); }
  nearDist(x, y, z) { return Math.hypot(this.me.x - x, y === null ? 0 : this.me.y - y, this.me.z - z); }
  say(text) { const t = str(text, 200).trim(); if (t) this.chatOut(cleanName(this.g.settings.playerName), t); }
  teleportTo(name) {
    const want = String(name || '').toLowerCase(), r = [...this.players.values()].find(p => p.name.toLowerCase() === want) || [...this.players.values()].find(p => want && p.name.toLowerCase().startsWith(want));
    if (!r) return false;
    const p = this.me; if (p.riding && p.riding.dismount) p.riding.dismount();
    Object.assign(p, { x: r.x, y: r.y + 0.1, z: r.z, vx: 0, vy: 0, vz: 0, fallDist: 0 }); this.g.ui.chat(`Teleported to ${r.name}.`, '#9cf');
    return true;
  }
  sleep(dt) {
    const g = this.g, s = g.sleeping; if (!s) return;
    s.t += dt;
    const all = 1 + [...this.players.values()].filter(p => !p.isDead).length, n = 1 + [...this.players.values()].filter(p => p.sleepingNow).length;
    g.ui.sleepEl.style.opacity = n >= all ? 1 : 0.55;
    if (n < all) { s.say = (s.say || 0) - dt; if (s.say <= 0) { s.say = 1.5; g.ui.actionText(`${n} of ${all} players in bed. Jump to get up.`, 2); } }
    if (s.t > 0.6 && !g.ui.chatOpen && (g.input.was('jump') || g.input.was('sneak'))) this.wake();
  }
  wake() { const g = this.g; if (!g.sleeping) return; g.sleeping = null; g.ui.sleepEl.style.opacity = 0; this.me.y += 0.3; }
  end() {
    if (this.over) return; this.over = true;
    this.offBeat();
    if (this.g.sleeping) this.wake();
    for (const pid of [...this.players.keys()]) this.dropPlayer(pid);
    while (this.undo.length) this.undo.pop()();
    if (this.tagBox) this.tagBox.remove();
    this.g.net = null;
  }
}

// ================================================================ the host
export class HostSession extends Session {
  constructor(game, app, opts = {}) {
    super(game, app);
    this.pvp = !!opts.pvp; this.cheats = opts.cheats !== false;
    this.peers = new Map(); this.nextPid = 1; this.changes = new Map(); this.leases = new Map(); this.byId = new Map(); this.snapT = 0; this.stateT = 0; this.timeT = 0; this.infoT = 0; this.n = 0; this.waitOps = new Map();
    game.net = this; this.shared(); this.install();
  }
  get host() { return true; }
  cast(m, except) { for (const p of this.peers.values()) if (p !== except && p.in) p.send(m); }
  near(m, x, y, z, r, except, fast) { for (const p of this.peers.values()) { if (p === except || !p.ready) continue; const q = p.rp; if (Math.abs(q.x - x) < r && Math.abs(q.z - z) < r && Math.abs(q.y - y) < r) { if (fast) p.link.fast(m); else p.send(m); } } }
  shareOut(m, p) { this.near(m, p[0], p[1], p[2], 48, this.except, true); }

  install() {
    const g = this.g, w = g.world, ui = g.ui, me = this.me;
    this.wrap(w, 'setBlock', (set) => (x, y, z, id, meta, opts) => { const r = set(x, y, z, id, meta, opts); if (r) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); this.changes.set(x + ',' + y + ',' + z, [x, y, z]); } return r; });
    this.wrap(w.events, 'onChunkLoaded', (f) => (c) => { f(c); const q = this.waitOps.get(c.key); if (q) { this.waitOps.delete(c.key); for (const o of q) this.op(o[0], o[1]); } });
    w.anchors = [];
    this.wrap(g.entities, 'add', (add) => (e) => { const r = add(e); if (!e._ghost) { const d = describeShot(e); if (d) this.near(['shot', d], e.x, e.y, e.z, 110, this.except); } return r; });
    // while a creature is dealing with a guest, anything said or given goes to that guest
    for (const k of ['chat', 'toast', 'actionText', 'subtitle']) this.wrap(ui, k, (f) => (...a) => { if (this.ctx) this.ctx.tell(['ui', k, a.slice(0, 3)]); else return f(...a); });
    this.wrap(g, 'giveItem', (f) => (id, n = 1, dmg = 0, extra = null) => { if (this.ctx) this.ctx.tell(['give', Object.assign({ id, count: n, dmg }, extra || {}), 0]); else f(id, n, dmg, extra); });
    this.wrap(g, 'gainXP', (f) => (n) => { if (this.ctx) this.ctx.tell(['xp', n]); else f(n); });
    this.wrap(g, 'onPickup', (f) => (id, n) => { if (!this.ctx) f(id, n); });
    this.wrap(g, 'onMobKilled', (f) => (m) => { if (this.ctx) this.ctx.tell(['killed', m.kind]); else f(m); });
    this.wrap(g, 'onTamed', (f) => (k) => { if (this.ctx) this.ctx.tell(['tamed', k]); else f(k); });
    this.wrap(g, 'hitMarker', (f) => (k) => { if (!this.ctx) f(k); else if (k === 'kill') this.ctx.tell(['mark']); });
    this.wrap(g, 'hurtFX', (f) => (e, n, src = {}) => { f(e, n, src); const d = src.dir || (src.entity ? [e.x - src.entity.x, 0, e.z - src.entity.z] : [0, 0, 0]); this.near(['hfx', e.id, r2(n), d.map(r2)], e.x, e.y, e.z, 48, this.ctx && src.entity === this.ctx ? this.ctx.peer : null, true); });
    this.wrap(g, 'grantBlessing', (f) => (kind) => { this.as(me, () => f(kind)); this.cast(['bless', kind]); });
    this.wrap(g, 'bossIntro', (f) => (b) => { this.as(me, () => f(b)); this.near(['intro', b.kind], b.x, b.y, b.z, 110); });
    this.wrap(g.interaction, 'consumeHeld', (f) => (n = 1) => { const c = this.ctx; if (!c) return f(n); c.tell(['consume', n]); if (c.stack && !c.creative) { c.stack.count -= n; if (c.stack.count <= 0) c.stack = null; } });
    this.wrap(g.interaction, 'damageHeld', (f) => (n = 1) => { if (this.ctx) this.ctx.tell(['wear', n]); else f(n); });
    this.wrap(g, 'explode', (f) => (x, y, z, power = 4, opts = {}) => { this.noSnd++; try { f(x, y, z, power, opts); } finally { this.noSnd--; } this.near(['boom', r2(x), r2(y), r2(z), r2(power)], x, y, z, 160); });
    this.wrap(g, 'dropTileContents', (f) => (x, y, z) => { const k = x + ',' + y + ',' + z, l = this.leases.get(k); if (l) { this.unlock(k); l.send(['shut', k]); } f(x, y, z); });
    this.wrap(g, 'onLightning', (f) => (x, y, z, d) => { f(x, y, z, d); this.cast(['bolt', r2(x), r2(z)]); });
    // chests and furnaces are used by one person at a time
    for (const k of ['openChest', 'openFurnace', 'openBrewing']) if (ui[k]) this.wrap(ui, k, (f) => (x, y, z) => { if (this.leases.has(x + ',' + y + ',' + z)) { ui.actionText('Someone else is using this.'); return; } f(x, y, z); });
    this.wrap(g, 'runCommand', (f) => (cmd) => { const m = /^\s*tp\s+([^\s\d-].*)$/i.exec(cmd); if (!this.ctx && m && this.teleportTo(m[1].trim())) return; f(cmd); });
    this.guests = g.meta.guests || (g.meta.guests = {});
  }

  // ---- acting on a guest's behalf: for the length of fn, that guest is "the player"
  as(p, fn) {
    const g = this.g, was = g.player, wasCtx = this.ctx;
    if (was === p) return fn();
    g.player = p; this.ctx = p === this.me ? null : p;
    if (this.ctx) p.begin();
    const keep = [g.camShake, g.hurtFlash, g.flashT];
    try { return fn(); } finally {
      g.player = was;
      if (this.ctx) { const now = performance.now(), k = g.camShake || 0; if (k > (keep[0] || 0) + 0.02 && now - (p.shookAt || 0) > 120) { p.shookAt = now; p.tell(['shake', r2(k)]); } p.end(); [g.camShake, g.hurtFlash, g.flashT] = keep; }
      this.ctx = wasCtx;
    }
  }
  alive() { const o = this.me.dead ? [] : [this.me]; for (const r of this.players.values()) if (!r.isDead && r.s) o.push(r); return o; }
  eachPlayer(fn) { for (const p of this.alive()) this.as(p, () => fn(p)); }
  nearest(x, y, z, ok) { let best = null, bd = 1e9; for (const p of this.alive()) { if (ok && !ok(p)) continue; const d = Math.hypot(p.x - x, p.y - y, p.z - z); if (d < bd) { bd = d; best = p; } } this._nd = bd; return best; }
  nearDist(x, y, z) { let d = Math.hypot(this.me.x - x, y === null ? 0 : this.me.y - y, this.me.z - z); for (const p of this.players.values()) d = Math.min(d, Math.hypot(p.x - x, y === null ? 0 : p.y - y, p.z - z)); return d; }
  playerFor(e) {
    if (e.type === 'item' || e.type === 'xp') return this.nearest(e.x, e.y, e.z) || this.me;
    if (e.type !== 'mob' || !this.players.size) return this.me;
    if (e.rider === this.me) return this.me;
    if (e.ownerGid) for (const p of this.players.values()) if (p.gid === e.ownerGid && !p.isDead) return p;
    if (e.tamed) return this.me;
    const t = e.target;
    if (t && t.isPlayer && (t.isDead || !this.players.has(t.pid))) e.target = null;
    const n = this.nearest(e.x, e.y, e.z, p => !p.creative), nd = this._nd;
    if ((t === this.me && !t.dead && !t.creative) || (t && t.isPlayer && e.target)) { const d = Math.hypot(t.x - e.x, t.z - e.z); if (!n || n === t || d < 26 || d < nd * 2) return t; }
    return n || this.nearest(e.x, e.y, e.z) || this.me;
  }
  step(e, dt) {
    if (e.leased) {
      e.age += dt; if (e.hurtT > 0) e.hurtT -= dt; glide(e, dt);
      if (e.updateAnim) this.quietly(() => { e.lookAt = null; e.updateAnim(dt); }); else if (e.type === 'plane') e.spin += 32 * dt; else e.paddle += Math.hypot(e.vx, e.vz) * dt * 1.2;
      return;
    }
    const p = this.playerFor(e);
    if (p === this.me) e.update(dt); else this.as(p, () => e.update(dt));
  }

  // ---- people coming and going
  join(link) {
    const peer = { link, send: (m) => link.send(m), known: new Map(), in: false, ready: false, sentAt: 0, last: performance.now() };
    const t = setTimeout(() => { if (!peer.in) link.close(); }, 20000);
    link.start((m) => {
      if (!Array.isArray(m) || this.over) return;
      peer.last = performance.now();
      try { if (peer.in) this.got(peer, m); else if (m[0] === 'hi') { clearTimeout(t); this.welcome(peer, m[1] || {}); } } catch (e) { console.warn('ignored a message from a guest', m[0], e); }
    }, () => { clearTimeout(t); this.leave(peer); });
  }
  welcome(peer, hi) {
    const g = this.g, w = g.world, no = (why) => { peer.send(['no', why]); setTimeout(() => peer.link.close(), 500); };
    if (hi.v !== PROTO) return no('You have different versions of the game. Everyone needs the newest one.');
    if (this.peers.size + 1 >= MAX_PLAYERS) return no('That game is full.');
    const pid = 'p' + this.nextPid++, rp = this.newPlayer(pid);
    peer.pid = pid; peer.rp = rp; rp.peer = peer;
    // the same browser can join twice (two windows): each window keeps its own things
    let gid = /^[a-z0-9]{6,20}$/.test(hi.gid) ? hi.gid : rid(); const used = new Set([this.app.mp.gid, ...[...this.peers.values()].map(p => p.rp.gid)]);
    for (let n = 2, base = gid; used.has(gid); n++) gid = base + '#' + n;
    rp.gid = gid;
    rp.setInfo({ name: hi.name, look: hi.look });
    const names = new Set([cleanName(g.settings.playerName), ...[...this.players.values()].filter(p => p !== rp).map(p => p.name)]);
    for (let n = 2, base = rp.name; names.has(rp.name); n++) rp.name = base.slice(0, 13) + ' ' + n;
    const known = this.guests[gid], me = this.me;
    const player = known && known.player ? known.player : { x: me.x, y: me.y + 0.05, z: me.z, yaw: me.yaw, gamemode: g.meta.gamemode || me.gamemode, inventory: [], armor: [], new: 1 };
    rp.x = player.x; rp.y = player.y; rp.z = player.z;
    const mod = new Set(w.saver.keys); for (const c of w.chunks.values()) if (c.modified) mod.add(c.key);
    this.flushBlocks();
    peer.in = true; this.peers.set(pid, peer);
    peer.send(['welcome', { pid, name: rp.name, seed: w.seed, ver: w.ver, seedText: g.meta.seedText, world: g.meta.name, gamemode: g.meta.gamemode, player, spawn: (known && known.spawn) || g.spawn, time: this.timeMsg(), mod: [...mod].join(';'), pvp: this.pvp, cheats: this.cheats,
      players: [['h', this.myInfo()], ...[...this.players.values()].filter(p => p !== rp).map(p => [p.pid, this.infoOf(p)])] }]);
    this.cast(['I', pid, this.infoOf(rp)], peer);
    this.announce(`${rp.name} joined the game`);
    this.app.mp.changed();
  }
  infoOf(p) { return { name: p.name, look: p.look, held: p.stack, armor: p.armor.slots.concat(p.off.slots).map(s => (s ? s.id : 0)), hp: p.health }; }
  announce(t) { this.g.ui.chat(t, '#ffe070'); this.cast(['ui', 'chat', [t, '#ffe070']]); }
  leave(peer) {
    if (!peer.in) return; peer.in = false;
    this.peers.delete(peer.pid);
    for (const [k, l] of [...this.leases]) if (l === peer) this.unlock(k);
    if (peer.ride) this.endRide(peer, null);
    this.dropPlayer(peer.pid);
    this.cast(['L', peer.pid]);
    this.announce(`${peer.rp.name} left the game`);
    if (!this.over) this.g.saveWorld(true);
    this.app.mp.changed();
  }
  // ask everyone to hand in what they are carrying, then close
  async farewell(why) {
    this.closing = true; this.cast(['savenow']); await new Promise(r => setTimeout(r, this.peers.size ? 400 : 0));
    if (this.over) return;
    for (const p of this.peers.values()) if (p.ride) this.endRide(p, null);
    this.end(why);
  }
  kick(pid) { const p = this.peers.get(pid); if (p) { p.send(['no', 'The host removed you from the game.']); setTimeout(() => p.link.close(), 400); } }
  rules(r) { Object.assign(this, r); this.cast(['rules', { pvp: this.pvp, cheats: this.cheats }]); }

  // ---- what guests ask for
  got(peer, m) {
    const g = this.g, w = g.world, rp = peer.rp;
    const act = (fn) => { this.except = null; return this.as(rp, fn); }, same = (fn) => { this.except = peer; try { return fn(); } finally { this.except = null; } };
    switch (m[0]) {
      case 's': if (this.fresh('s', peer.pid, m[1])) { rp.setState(m[2]); rp.raw = m[2]; if (peer.ride && Array.isArray(m[3])) this.rideMoved(peer, m[3]); } break;
      case 'i': { const was = rp.name; rp.setInfo(m[1]); rp.name = was; const o = {}; for (const k of ['look', 'held', 'armor', 'hp']) if (m[1] && m[1][k] !== undefined) o[k] = this.infoOf(rp)[k]; if (Object.keys(o).length) this.cast(['I', peer.pid, o], peer); break; }
      case 'ready': peer.ready = true; for (const t of g.tiles.values()) if (t.type === 'campfire') peer.send(['camp', this.campMsg(t)]); else if (t.type === 'sign' && t.text) peer.send(['sign', t.x, t.y, t.z, t.text]); break;
      case 'chunk': this.sendChunk(peer, str(m[1], 24)); break;
      case 'o': if (Array.isArray(m[1])) for (const o of m[1].slice(0, 4000)) this.op(peer, o); break;
      case 'chat': { const t = str(m[1], 200).trim(); if (t) this.chatOut(rp.name, t); break; }
      case 'snd': if (m[3] === null || !okPos(m[3])) break; this.hear(m); this.near(m, m[3][0], m[3][1], m[3][2], 48, peer, true); break;
      case 'fx': if (!okPos(m.slice(2, 5))) break; this.see(m); this.near(m, m[2], m[3], m[4], 48, peer, true); break;
      case 'shot': { const e = m[1] && makeShot(g, m[1]); if (e) { this.addRaw(e); this.near(m, e.x, e.y, e.z, 110, peer); } break; }
      case 'trace': if (okPos(m[1]) && okPos(m[2])) { g.firearms && g.firearms.show(m[1], m[2], m[3]); this.near(m, m[1][0], m[1][1], m[1][2], 110, peer, true); } break;
      case 'hit': { const e = this.byId.get(m[1]); if (e && !e.dead && !e.leased && e.hurt) act(() => this.hit(e, num(m[2], 0, 0, 500), m[3] || {}, rp)); break; }
      case 'weak': { const e = this.byId.get(m[1]); if (e && e.weakHit) act(() => e.weakHit(num(m[2], 0, 0, 500), { entity: rp })); break; }
      case 'hitp': {
        if (!this.pvp) break;
        const d = okPos(m[3]) ? m[3] : null, src = { entity: rp, dir: d, knock: num(m[4], 1, 0, 4) }, dmg = num(m[2], 0, 0, 60);
        if (m[1] === 'h') { const p = this.me; if (p.damage(dmg, 'player', false, { name: rp.name, x: rp.x, y: rp.y, z: rp.z }) && d) { const l = Math.hypot(d[0], d[2]) || 1; p.knockX = d[0] / l * src.knock * 5; p.knockZ = d[2] / l * src.knock * 5; p.vy = Math.max(p.vy, 4); } } else { const t = this.players.get(m[1]); if (t && t !== rp) t.hurt(dmg, src); }
        break;
      }
      case 'use': { const e = this.byId.get(m[1]); if (e && !e.dead && !e.leased && e.interact && e.distTo(rp.x, rp.y, rp.z) < 12) act(() => { const tame = e.tamed; e.mount = () => this.lease(peer, e); try { e.interact(rp, rp.held()); } finally { delete e.mount; } if (!tame && e.tamed) e.ownerGid = rp.gid; }); break; }
      case 'ride': { const e = this.byId.get(m[1]); if (e && e.distTo(rp.x, rp.y, rp.z) < 14) this.lease(peer, e); break; }
      case 'unride': if (peer.ride) this.endRide(peer, m[2], m[3]); break;
      case 'veh': { const e = this.byId.get(m[1]), d = m[2]; if (e && e.type === 'plane' && !e.leased && d) { if (typeof d.paint === 'string') writeState(e, Object.assign(readState(e) || {}, { paint: d.paint })); e.broken = !!d.broken; e.hp = num(d.hp, e.hp, 0.1, 1000); } break; }
      case 'died': { const t = rp.name + ' ' + str(m[1], 100); this.g.ui.chat(t, '#f66'); this.cast(['ui', 'chat', [t, '#f66']], peer); break; }
      case 'talk': { const e = this.byId.get(m[1]); if (!e || !e.data) break; e.talking = !!m[2]; if (m[2]) e.lookAt = rp; if (typeof m[3] === 'number') e.data.quest = int(m[3], 0, 0, 999); break; }
      case 'spawn': same(() => this.spawnFor(m[1], rp)); break;
      case 'boom': if (okPos(m.slice(1, 4))) act(() => g.explode(m[1], m[2], m[3], num(m[4], 4, 0.5, 8), { breakBlocks: !!(m[5] && m[5].b), fire: !!(m[5] && m[5].f), mobMul: num(m[5] && m[5].m, 1, 0, 4), owner: rp, source: m[5] && m[5].s ? rp : undefined })); break;
      case 'sign': if (okPos(m.slice(1, 4)) && w.getBlock(m[1], m[2], m[3]) === B.wooden_sign && Math.hypot(m[1] - rp.x, m[2] - rp.y, m[3] - rp.z) < 12) { const t = cleanSign(m[4]); g.setSign(m[1], m[2], m[3], t); this.sign(m[1], m[2], m[3], t); } break;
      case 'spill': if (okPos(m.slice(1, 4))) g.dropTileContents(m[1], m[2], m[3]); break;
      case 'open': this.openTile(peer, str(m[1], 12), int(m[2]), int(m[3]), int(m[4])); break;
      case 'tile': case 'shut': { const k = str(m[1], 40); if (this.leases.get(k) !== peer) break; this.putTile(k, m[2]); if (m[0] === 'shut') this.unlock(k); break; }
      case 'camp': if (okPos(m.slice(1, 4)) && w.getBlock(m[1], m[2], m[3]) === B.campfire) { act(() => g.useCampfire(m[1], m[2], m[3], rp.held())); this.camps(); } break;
      case 'horn': act(() => g.blowTideHorn(m[1] === 'stormjaw' ? 'stormjaw' : 'reefmaw')); break;
      case 'cmd': { const c = str(m[1], 200); if (/^\s*(time|weather|speed|spawn|summon|killall)\b/i.test(c)) { if (this.cheats) act(() => g.runCommand(c)); else rp.tell(['ui', 'chat', ['The host has turned commands off.', '#f88']]); } break; }
      case 'save': { const p = m[1]; if (p && okPos([p.x, p.y, p.z]) && JSON.stringify(p).length < 300000) { delete p.new; this.guests[rp.gid] = { name: rp.name, player: p, spawn: okPos(m[2]) ? m[2].slice(0, 3) : null, at: Date.now() }; } break; }
      default:
    }
  }
  chatOut(name, t) { this.g.ui.chat(`<${name}> ${t}`); this.cast(['chat', name, t]); }

  async sendChunk(peer, key) {
    if (!/^-?\d{1,7},-?\d{1,7}$/.test(key)) return;
    const w = this.g.world, c = w.chunks.get(key);
    let d = c ? { blocks: c.blocks.slice(), meta: c.meta.slice() } : null;
    if (!d) try { d = await w.saver.loadChunk(key); } catch (e) { d = null; }
    peer.send(['chunk', key, d ? await packChunk(d.blocks, d.meta, d.v || 2) : '']);
  }
  op(peer, o) {
    const w = this.g.world; if (!Array.isArray(o) || !okPos(o.slice(1, 4))) return;
    const [k, x, y, z] = o.map(v => (typeof v === 'number' ? Math.floor(v) : v));
    if (y < 0 || y > 255) return;
    if (!w.isLoaded(x, z)) { const key = keyOf(x, z), q = this.waitOps.get(key) || []; if (q.length < 500) q.push([peer, o]); this.waitOps.set(key, q); return; }
    if (k === 1) { w.breakBlock(x, y, z, !!o[4]); if (w.getBlock(x, y, z) && !IS_LIQUID[w.getBlock(x, y, z)]) this.changes.set(x + ',' + y + ',' + z, [x, y, z]); return; }
    const id = int(o[4]), meta = int(o[5], 0, 0, 255); if (id && !BLOCKS[id]) return;
    w.setBlock(x, y, z, id, meta, { noUpdate: !!o[6] });
    if (IS_LIQUID[id] || (id && BLOCKS[id].gravity)) w.schedule(x, y, z, IS_LIQUID[id] === 2 ? 30 : IS_LIQUID[id] ? 5 : 2);
    if (w.getBlock(x, y, z) !== id || w.getMeta(x, y, z) !== meta) this.changes.set(x + ',' + y + ',' + z, [x, y, z]); // it did not stay put: tell them how it really is
  }
  flushBlocks() {
    if (!this.changes.size) return;
    const w = this.g.world; let a = [];
    for (const [x, y, z] of this.changes.values()) { a.push(x, y, z, w.getBlock(x, y, z), w.getMeta(x, y, z)); if (a.length >= 2500) { this.cast(['b', a]); a = []; } }
    if (a.length) this.cast(['b', a]);
    this.changes.clear();
  }
  hit(e, amount, s, rp) {
    const type = str(s.type, 12) || 'player', d = okPos(s.dir) ? s.dir : null;
    if (type !== 'player') e.hurtT = 0;
    const vy = e.vy;
    e.hurt(amount, { type, entity: rp, dir: d, knock: num(s.knock, 1, 0, 5), weapon: str(s.weapon, 16) || undefined, crit: !!s.crit });
    if (s.weapon === 'rifle') { e.vy = vy; if (!(e.deathT >= 0)) e.hurtT = Math.min(e.hurtT || 0, 0.2); }
    if (s.root && !e.isBoss) e.staggerT = Math.max(e.staggerT || 0, 1.6);
    if (s.burn && e.def && !e.def.fireImmune) e.fireT = 4;
  }
  spawnFor(d, rp) {
    const g = this.g; if (!d || typeof d !== 'object' || !okPos([d.x, d.y, d.z])) return;
    const v = okPos(d.v) ? d.v.map(n => num(n, 0, -60, 60)) : [0, 0, 0]; let e = null;
    if (d.t === 'item') { const s = okStack(d.s); if (s) { e = new ItemEntity(g, d.x, d.y, d.z, s, v[0], v[1], v[2]); e.pickupDelay = num(d.delay, 0.5, 0, 3); } }
    else if (d.t === 'xp') e = new XPOrb(g, d.x, d.y, d.z, int(d.n, 1, 1, 50));
    else if (d.t === 'tnt') { e = this.quietly(() => new PrimedTNT(g, d.x, d.y, d.z, num(d.fuse, 4, 0.05, 20))); e.vx = v[0]; e.vy = v[1]; e.vz = v[2]; }
    else if (d.t === 'mob' && Object.prototype.hasOwnProperty.call(MOBS, d.k)) { const c = plain(d); c.home = d.home; if (g.entities.count(q => q.type === 'mob') < 260) { const b = g.mobs.instantiate(c); if (b) { b.persistent = !!d.p && !b.isBoss; if (d.p && b.tamed) b.ownerGid = rp.gid; } } return; }
    else if (d.t === 'boat' || d.t === 'plane' || d.t === 'dragon_egg') { g.restoreSpecial(plain(d)); return; }
    if (e) g.entities.add(e);
  }

  // ---- chests, furnaces and tables: whoever opens one holds it until they close it
  openTile(peer, type, x, y, z) {
    const g = this.g, k = x + ',' + y + ',' + z, l = this.leases.get(k);
    if (!TILE_SIZE[type] || !g.world.getBlock(x, y, z) || Math.hypot(x - peer.rp.x, y - peer.rp.y, z - peer.rp.z) > 12) return;
    if ((l && l !== peer) || (g.ui.container && g.ui.container === g.tiles.get(k))) { peer.send(['ui', 'actionText', ['Someone else is using this.']]); return; }
    const t = g.getTile(x, y, z, type);
    this.leases.set(k, peer); t.leased = true;
    peer.send(['tile', k, tileData(t)]);
  }
  putTile(k, d) {
    const t = this.g.tiles.get(k); if (!t || !d || typeof d !== 'object') return;
    if (Array.isArray(d.inv)) t.inv.load(d.inv.slice(0, t.inv.size).map(okStack));
    for (const f of ['burn', 'burnMax', 'cook', 'cookMax', 'xp', 'charges', 'brew', 'brewT']) if (d[f] !== undefined) t[f] = num(d[f], 0, 0, 1e6);
  }
  unlock(k) { this.leases.delete(k); const t = this.g.tiles.get(k); if (t) t.leased = false; }
  sign(x, y, z, t) { this.cast(['sign', x, y, z, t]); }
  campMsg(t) { return [t.x, t.y, t.z, t.inv.slots.map(s => (s ? s.id : 0))]; }

  // ---- boats, planes, horses and dragons: the rider's own computer drives, so it feels the same as playing alone
  lease(peer, e) {
    if (peer.ride || e.leased || e.rider || e.dead || e.deathT >= 0) { if (e.leased || e.rider) peer.rp.tell(['ui', 'actionText', ['Someone is already riding that.']]); return; }
    let d = e.serialize(); if (!d && e.type === 'mob') { e.persistent = true; d = e.serialize(); }
    if (!d) return;
    e.leased = peer; peer.ride = e; peer.known.delete(e.id);
    peer.send(['ride', e.id, d]);
  }
  rideMoved(peer, r) { const e = peer.ride; if (!okPos(r)) return; follow(e, r[0], r[1], r[2], num(r[3])); writeState(e, r[4]); e.leased = peer; }
  endRide(peer, d, v) {
    const e = peer.ride, g = this.g; peer.ride = null; if (!e) return;
    e.leased = null;
    const s = d && typeof d === 'object' && okPos([d.x, d.y, d.z]) ? plain(d) : d === 0 ? null : e.serialize();
    e.dead = true;
    if (!s || s.t !== (e.type === 'mob' ? 'mob' : e.type) || (s.t === 'mob' && s.k !== e.kind)) return;
    if (d && d.home) s.home = plain(d.home);
    const n = s.t === 'mob' ? g.mobs.instantiate(s) : g.restoreSpecial(s);
    if (n) { if (e.ownerGid) n.ownerGid = e.ownerGid; if (okPos(v)) { n.vx = num(v[0], 0, -60, 60); n.vy = num(v[1], 0, -60, 60); n.vz = num(v[2], 0, -60, 60); } }
  }
  vehicleChanged() {}
  died(how) { this.cast(['ui', 'chat', [cleanName(this.g.settings.playerName) + ' ' + how, '#f66']]); }

  telegraph(t) { this.near(['tele', { kind: t.kind, x: r2(t.x), y: r2(t.y), z: r2(t.z), r: t.r, r0: t.r0, r1: t.r1, dur: t.dur, color: t.color, emis: t.emis, bolt: t.bolt }], t.x, t.y, t.z, 70); }
  bossFell(b) {
    for (const p of this.peers.values()) if (p.ready && p.rp !== this.ctx) p.send(['fell', b.kind]);
    if (this.ctx) this.as(this.me, () => { this.g.ui.toast('Boss defeated!', b.def.name + ' has fallen.'); this.g.ui.subtitle('Victory!', b.def.name + ' defeated', 4); this.g.audio.play('victory'); });
  }
  tracer(a, b, c) { this.near(['trace', a.map(r2), b.map(r2), c], a[0], a[1], a[2], 110, null, true); }

  timeMsg() { const g = this.g; return { t: g.dayTime, d: g.day, w: g.weather.serialize(), s: g.timeScale || 1, sand: g.sandstorm > 0 ? r2(g.sandstorm) : 0, hard: g.settings.difficulty }; }
  morning() {
    const g = this.g;
    if (g.dayTime > 0.5) g.day++;
    g.dayTime = 0.235; if (g.weather.rain > 0.1) g.weather.set('clear');
    this.wake(); this.cast(['morning', this.timeMsg()]);
    g.ui.chat('Good morning! Respawn point set.', '#ffe070'); g.saveWorld(true);
  }

  // ---- every frame
  tick(dt) {
    const g = this.g, w = g.world, now = performance.now();
    this.budget = Math.min(60, this.budget + dt * 45);
    for (const p of this.peers.values()) { if (p.rp.s) { const a = p.anchor || (p.anchor = {}); a.x = p.rp.x; a.z = p.rp.z; } else p.anchor = { x: p.rp.x, z: p.rp.z }; }
    w.anchors = [...this.peers.values()].map(p => p.anchor); w.anchorR = this.peers.size > 2 ? 3 : 4;
    this.blockT = (this.blockT || 0) - dt; if (this.blockT <= 0) { this.blockT = 0.05; this.flushBlocks(); }
    if (g.sleeping) { const all = this.alive(); if (g.sleeping.t > 2.2 && all.every(p => p === this.me || p.sleepingNow)) this.morning(); }
    if (!this.peers.size) return;
    this.timeT -= dt; if (this.timeT <= 0) { this.timeT = 2; this.cast(['time', this.timeMsg()]); this.camps(); }
    this.infoT -= dt; if (this.infoT <= 0) { this.infoT = 0.15; const i = this.infoChanges(); if (i) { delete i.sel; delete i.free; delete i.room; if (Object.keys(i).length) this.cast(['I', 'h', i]); } }
    this.byId.clear(); for (const e of g.entities.list) if (!e.dead) this.byId.set(e.id, e);
    const mine = packPlayer(playerState(g), this.me);
    for (const p of this.peers.values()) {
      if (!p.ready) continue;
      const slow = p.link.rate < 1;
      if (now - (p.stateAt || 0) >= (slow ? 150 : 60)) {
        p.stateAt = now;
        const rows = [['h', mine]]; for (const q of this.peers.values()) if (q !== p && q.rp.raw) rows.push([q.pid, q.rp.raw]);
        p.link.fast(['P', ++this.n, rows]);
      }
      if (now - p.sentAt >= (slow ? 260 : 100)) { p.sentAt = now; this.snapshot(p, now, slow); }
    }
  }
  camps() { for (const t of this.g.tiles.values()) if (t.type === 'campfire') { const s = JSON.stringify(t.inv.slots.map(q => (q ? q.id : 0))); if (t._sent !== s) { t._sent = s; this.near(['camp', this.campMsg(t)], t.x, t.y, t.z, 120); } } }
  snapshot(p, now, slow) {
    const q = p.rp, add = [], rows = [], here = new Set(), R = slow ? 0.8 : 1;
    for (const e of this.g.entities.list) {
      if (e.dead || e._ghost || e === p.ride) continue;
      const base = e.type === 'mob' ? (e.def.giant ? 230 : e.isBoss || e.kind === 'dragon' ? 150 : 80) : e.type === 'plane' ? 180 : e.type === 'boat' ? 90 : e.type === 'item' || e.type === 'xp' ? 44 : e.type === 'tnt' || e.type === 'dragon_egg' ? 70 : 0;
      if (!base) continue;
      const k = p.known.get(e.id), d = Math.hypot(e.x - q.x, e.z - q.z);
      if (d > base * R + (k ? 10 : 0)) continue;
      here.add(e.id);
      const pos = [r2(e.x), r2(e.y), r2(e.z), r2(e.yaw)], st = readState(e);
      if (!k) { const desc = describe(e); if (!desc) { here.delete(e.id); continue; } add.push([e.id, desc, ...pos, st]); p.known.set(e.id, { s: '', at: now }); if (add.length >= 12) { p.send(['+', add.splice(0)]); } continue; }
      const s = JSON.stringify([pos, st]);
      if (s === k.s && now - k.at < 1500) continue;
      if (s === k.s) k.at = now; else { k.s = s; k.at = now - 1000; } // say it once more a little later, in case this one is lost
      rows.push([e.id, ...pos, st || 0]);
    }
    if (add.length) p.send(['+', add]);
    const gone = []; for (const id of p.known.keys()) if (!here.has(id)) { gone.push(id); p.known.delete(id); }
    if (gone.length) p.send(['-', gone]);
    for (let i = 0; i < rows.length; i += 30) p.link.fast(['e', ++this.n, rows.slice(i, i + 30)]);
  }
  end(why = 'The host closed the world.') {
    if (this.over) return;
    for (const p of [...this.peers.values()]) { p.send(['no', why]); if (p.ride) this.endRide(p, null); p.in = false; setTimeout(() => p.link.close(), 500); }
    this.peers.clear(); for (const k of [...this.leases.keys()]) this.unlock(k);
    if (this.g.world) this.g.world.anchors = null;
    super.end();
  }
}

// ================================================================ the guest
export class ClientSession extends Session {
  constructor(game, app, link) {
    super(game, app);
    this.link = link; this.copies = new Map(); this.mod = new Set(); this.want = new Map(); this.late = new Map(); this.ops = []; this.held = new Map(); this.queue = []; this.sendT = 0; this.infoT = 0; this.saveT = 10; this.n = 0;
    this.saver = {
      keys: this.mod, hasChunk: (k) => this.mod.has(k), saveChunk() {}, flush: async () => {},
      loadChunk: (k) => { this.late.delete(k); return new Promise(res => { this.want.set(k, res); this.send(['chunk', k]); }); },
    };
  }
  get client() { return true; }
  send(m) { if (this.ops.length) { const o = this.ops; this.ops = []; this.link.send(['o', o]); } this.link.send(m); }
  shareOut(m) { this.link.fast(m); }
  // say hello, and resolve with the host's description of the world
  connect(hi) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => { rej(new Error('The host did not answer.')); this.link.close(); }, 15000);
      this.link.start((m) => {
        if (!Array.isArray(m) || this.over) return;
        try {
          if (m[0] === 'welcome') { clearTimeout(t); this.hello = m[1]; res(m[1]); } else if (m[0] === 'no') { clearTimeout(t); this.why = str(m[1], 200); rej(new Error(this.why)); this.lost(this.why); }
          else if (!this.me) { if (this.queue.length < 20000) this.queue.push(m); } else this.got(m);
        } catch (e) { console.warn('ignored a message from the host', m[0], e); }
      }, () => { clearTimeout(t); rej(new Error(this.why || 'The connection closed.')); this.lost(this.why || 'The connection to the host was lost.'); });
      this.link.send(['hi', Object.assign({ v: PROTO }, hi)]);
    });
  }
  lost(why) { if (this.over || this.leaving) return; this.leaving = true; if (this.me) this.app.kicked(why); }

  // called by the game once the empty world exists, before anything has loaded
  onWorld() {
    const g = this.g, w = g.world, ui = g.ui, h = this.hello, none = () => () => {};
    this.shared();
    for (const k of str(h.mod, 5e6).split(';')) if (k) this.mod.add(k);
    this.pvp = !!h.pvp; this.cheats = !!h.cheats; this.difficulty = str(h.time && h.time.hard, 12) || 'normal';
    // your own building shows at once and is reported; the host sends back what everyone should end up with
    let deep = 0;
    this.wrap(w, 'setBlock', (set) => (x, y, z, id, meta = 0, opts = {}) => {
      if (deep || this.applying) return set(x, y, z, id, meta, opts);
      deep++; let r; try { r = set(x, y, z, id, meta, opts); } finally { deep--; }
      if (r) { this.mine(x, y, z); this.ops.push([0, Math.floor(x), Math.floor(y), Math.floor(z), id, meta, opts.noUpdate ? 1 : 0]); }
      return r;
    });
    this.wrap(w, 'breakBlock', (brk) => (x, y, z, drop = true) => {
      if (deep || this.applying) return brk(x, y, z, drop);
      deep++; let r; try { r = brk(x, y, z, drop); } finally { deep--; }
      if (r) { this.mine(x, y, z); this.ops.push([1, Math.floor(x), Math.floor(y), Math.floor(z), drop ? 1 : 0]); }
      return r;
    });
    this.wrap(w, 'schedule', none); this.wrap(w, 'gameTick', none);
    for (const k of ['onDrop', 'onFallingBlock', 'onGrowTree']) this.wrap(w.events, k, none);
    this.wrap(w.events, 'onUnload', () => (c) => g.renderer.deleteChunk(c));
    this.wrap(w.events, 'onChunkLoaded', () => (c) => { const l = this.late.get(c.key); if (l) { this.late.delete(c.key); for (const o of l) this.put(...o); } });
    this.wrap(g.mobs, 'update', none);
    this.wrap(g.mobs, 'onLightning', none);
    this.wrap(g.entities, 'add', (add) => (e) => this.added(e, add));
    this.wrap(g, 'explode', (f) => (x, y, z, power = 4, o = {}) => { if (o.fxOnly) return f(x, y, z, power, o); this.send(['boom', r2(x), r2(y), r2(z), r2(power), { b: o.breakBlocks === false ? 0 : 1, f: o.fire ? 1 : 0, m: o.mobMul || 1, s: o.source === this.me ? 1 : 0 }]); });
    this.wrap(g, 'dropTileContents', () => (x, y, z) => this.send(['spill', x, y, z]));
    this.wrap(g, 'useCampfire', () => (x, y, z, held) => { const r = held ? smeltResult(held.id) : 0; if (!r || !ITEMS[r].food) return false; this.pushInfo(); this.send(['camp', x, y, z]); return true; });
    this.wrap(g, 'blowTideHorn', () => (kind) => { this.me.swing = 1; this.send(['horn', kind || 'reefmaw']); });
    this.wrap(g.weather, 'strike', (f) => (ctx, forced) => { if (forced && forced.net) f(ctx, forced); });
    this.wrap(g, 'onLightning', none);
    this.wrap(g, 'saveWorld', () => async () => this.save());
    this.wrap(g, 'grantBlessing', (f) => (k) => f(k));
    for (const [k, type] of [['openChest', 'chest'], ['openFurnace', 'furnace'], ['openBrewing', 'brewing']]) if (ui[k]) this.wrap(ui, k, (f) => (x, y, z) => { const key = x + ',' + y + ',' + z; if (g.tiles.has(key) && this.openKey === key) return f(x, y, z); this.asked = { key, open: () => f(x, y, z) }; this.send(['open', type, x, y, z]); });
    this.wrap(ui, 'openVillager', (f) => (v) => { f(v); this.talking = v; this.send(['talk', v._id, 1]); });
    this.wrap(ui, 'closeScreen', (f) => (quiet) => { f(quiet); this.closed(); });
    this.wrap(g, 'runCommand', (f) => (cmd) => this.command(cmd, f));
    this.byeFn = () => this.save(); addEventListener('pagehide', this.byeFn);
    for (const [pid, info] of h.players || []) this.newPlayer(str(pid, 8)).setInfo(info);
    this.time(h.time, true);
    const q = this.queue; this.queue = null; for (const m of q) try { this.got(m); } catch (e) { console.warn('ignored a message from the host', m[0], e); }
  }
  ready() { this.isReady = true; this.pushInfo(); this.send(['ready']); if (this.hello.player && this.hello.player.new) this.g.ui.chat(`Welcome to ${str(this.hello.world, 60) || 'the world'}! Press T to chat.`, '#ffe070'); }

  command(cmd, f) {
    const g = this.g, name = (cmd.trim().split(/\s+/)[0] || '').toLowerCase(), m = /^\s*tp\s+([^\s\d-].*)$/i.exec(cmd);
    if (!this.cheats && !['help', 'seed', 'kill'].includes(name)) { g.ui.chat('The host has turned commands off.', '#f88'); return; }
    if (m && this.teleportTo(m[1].trim())) return;
    if (['time', 'weather', 'speed', 'spawn', 'summon', 'killall'].includes(name)) { this.send(['cmd', cmd]); return; }
    f(cmd);
  }

  // ---- things you make appear: the host makes the real one
  added(e, add) {
    if (e._copy || e._ghost || this.localRide || ['decor', 'seat', 'falling', 'player', 'ritual'].includes(e.type)) return add(e);
    if (['projectile', 'spear', 'rocket', 'fx'].includes(e.type)) { const r = add(e), d = describeShot(e); if (d) this.send(['shot', d]); return r; }
    if (e.isBoss) this.g.bossAlive.delete('free:' + e.id);
    Promise.resolve().then(() => { // wait until whoever made it has finished setting it up
      if (this.over) return;
      const v = [r2(e.vx || 0), r2(e.vy || 0), r2(e.vz || 0)], at = { x: r2(e.x), y: r2(e.y), z: r2(e.z), v };
      if (e.type === 'item') this.send(['spawn', Object.assign(at, { t: 'item', s: cloneStack(e.stack), delay: e.pickupDelay })]);
      else if (e.type === 'xp') this.send(['spawn', Object.assign(at, { t: 'xp', n: e.value })]);
      else if (e.type === 'tnt') this.send(['spawn', Object.assign(at, { t: 'tnt', fuse: e.fuse })]);
      else if (e.type === 'mob') this.send(['spawn', Object.assign({ t: 'mob', k: e.kind, v: e.variant, yaw: e.yaw, p: e.persistent ? 1 : 0 }, e.serialize() || null, { x: at.x, y: at.y, z: at.z })]);
      else if (e.serialize && e.serialize()) this.send(['spawn', e.serialize()]);
    });
    return e;
  }
  mine(x, y, z) { this.held.set(Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z), { until: performance.now() + 450, last: null }); }
  put(x, y, z, id, meta) { this.applying = true; try { this.g.world.setBlock(x, y, z, id, meta, { noUpdate: true }); } finally { this.applying = false; } }
  blocks(a) {
    const w = this.g.world; if (!Array.isArray(a)) return;
    for (let i = 0; i + 4 < a.length; i += 5) {
      const x = int(a[i]), y = int(a[i + 1]), z = int(a[i + 2]), id = int(a[i + 3]), meta = int(a[i + 4], 0, 0, 255), key = keyOf(x, z);
      if (y < 0 || y > 255 || (id && !BLOCKS[id])) continue;
      this.mod.add(key);
      if (!w.chunks.has(key)) { if (w.pending.has(key)) { const l = this.late.get(key) || []; l.push([x, y, z, id, meta]); this.late.set(key, l); } continue; }
      const h = this.held.get(x + ',' + y + ',' + z);
      if (h) h.last = [x, y, z, id, meta]; else this.put(x, y, z, id, meta);
    }
  }

  // ---- hitting and using copies
  hitCopy(e, amount, src = {}) {
    if (e.deathT >= 0 || (src.type === 'player' && e.hurtT > 0.35) || e.dead) return false;
const fire = e.fireT || 0, root = e.staggerT >= 1.6 ? 1 : 0, msg = { type: src.type, knock: r2(src.knock ?? 1), dir: src.dir ? src.dir.map(r2) : undefined, weapon: src.weapon, crit: src.crit ? 1 : 0, root };
    // a burning weapon sets its target alight right after the blow, so look then
    Promise.resolve().then(() => { if (!this.over) this.send(['hit', e._id, r2(amount), Object.assign(msg, { burn: (e.fireT || 0) > fire + 1 ? 1 : 0 })]); });
    if (e.type === 'mob') { this.quietly(() => this.g.hurtFX(e, amount, src)); const d = src.dir || [e.x - this.me.x, 0, e.z - this.me.z], l = Math.hypot(d[0], d[2]) || 1; e.hurtDir = [d[0] / l, d[2] / l]; }
    e.hurtT = 0.5;
    return true;
  }
  useCopy(e, p, held) {
    if (e.deathT >= 0) return false;
    const it = held ? ITEMS[held.id] : null, n = it ? it.name : '', def = e.def, use = () => { this.pushInfo(); this.send(['use', e._id]); return true; };
    if (e.kind === 'dragon') { if (e.tamed && e.saddled && n !== 'dragon_treat' && !p.sneaking) { this.askRide(e); return true; } return use(); }
    if ((def.milk && n === 'bucket') || (def.wool && n === 'shears' && !e.sheared && !e.baby) || (def.tame && !e.tamed && n && n === def.tame.item) || (def.rideable && e.tamed && !e.saddled && n === 'saddle')) return use();
    if (n && def.food && def.food.includes(n)) return use();
    if (e.tamed && PETS.has(e.kind) && !it) return use();
    if (def.rideable && !e.baby && !p.sneaking) { if (e.tamed && !e.saddled && !it) return use(); this.askRide(e); return true; }
    return false;
  }
  vehicleChanged(e) { if (e._copy) { this.pushInfo(); this.send(['veh', e._id, { paint: e.paint, hp: e.hp, broken: e.broken ? 1 : 0 }]); } }
  askRide(e) { if (e.rider || this.ride) return; const now = performance.now(); if (now - (this.rideAt || 0) < 600) return; this.rideAt = now; this.send(['ride', e._id]); }
  startRide(id, d) {
    const g = this.g, p = this.me; if (!d || !okPos([d.x, d.y, d.z]) || this.ride) return;
    const c = this.copies.get(id); if (c) this.removeCopy(id);
    const s = plain(d); let v = null;
    this.localRide = true; try { v = s.t === 'mob' ? g.mobs.instantiate(s) : g.restoreSpecial(s); } finally { this.localRide = false; }
    if (!v || p.riding) { if (v) v.dead = true; this.send(['unride', d]); return; }
    if (v.type === 'boat') v.interact(p, null); else v.mount(p);
    this.ride = v;
  }
  checkRide() {
    const v = this.ride; if (!v || (v.rider === this.me && !v.dead)) return;
    this.ride = null;
    const gone = v.dead; let d = null; if (!gone) { v.persistent = true; d = v.serialize(); }
    this.send(['unride', gone ? 0 : d, [r2(v.vx || 0), r2(v.vy || 0), r2(v.vz || 0)]]);
    v.dead = true;
    if (this.me.riding === v) this.me.riding = null;
  }
  removeCopy(id) { const e = this.copies.get(id); if (!e) return; this.copies.delete(id); e.dead = true; if (e.isBoss) this.g.bossAlive.delete('net:' + id); if (this.talking === e) this.g.ui.closeScreen(); }

  closed() {
    if (this.talking && this.g.ui.screen !== 'villager') { const v = this.talking; this.talking = null; if (!v.dead) this.send(['talk', v._id, 0, v.data ? v.data.quest || 0 : 0]); }
    if (this.openKey && !this.opening) { const k = this.openKey, t = this.g.tiles.get(k); this.openKey = null; if (t) { this.send(['shut', k, tileData(t)]); this.g.tiles.delete(k); } }
  }
  gotTile(k, d) {
    const g = this.g, a = this.asked; this.asked = null;
    if (!a || a.key !== k || g.ui.isOpen || !d || typeof d !== 'object' || !TILE_SIZE[d.type]) { this.send(['shut', k, null]); return; }
    const t = Object.assign(plain(d), { inv: new Inventory(TILE_SIZE[d.type]) }); delete t.leased;
    t.inv.load((Array.isArray(d.inv) ? d.inv : []).map(okStack));
    g.tiles.set(k, t); this.openKey = k; this.sentTile = '';
    this.opening = true; try { a.open(); } finally { this.opening = false; }
  }

  // ---- news from the host
  got(m) {
    const g = this.g, p = this.me;
    switch (m[0]) {
      case 'P': if (this.fresh('P', '', m[1])) for (const r of m[2]) { const q = this.players.get(r[0]); if (q) q.setState(r[1]); } break;
      case 'e': for (const r of m[2]) { const c = this.copies.get(r[0]); if (c && okPos(r.slice(1, 4)) && !(c._seq > m[1])) { c._seq = m[1]; follow(c, r[1], r[2], r[3], num(r[4])); writeState(c, r[5]); } } break;
      case '+': for (const r of m[1]) { if (!r[1] || !okPos(r.slice(2, 5))) continue; this.removeCopy(r[0]); let e = null; try { e = this.quietly(() => makeCopy(this, r[0], r[1], r[2], r[3], r[4], num(r[5]))); } catch (err) { console.warn('could not show', r[1].k || r[1].t, err); } if (e) { writeState(e, r[6]); this.copies.set(r[0], e); this.addRaw(e); } } break;
      case '-': for (const id of m[1]) this.removeCopy(id); break;
      case 'b': this.blocks(m[1]); break;
      case 'chunk': { const res = this.want.get(m[1]); this.want.delete(m[1]); if (res) { if (!m[2]) res(null); else openChunk(m[2]).then(res, () => res(null)); } break; }
      case 'I': { const pid = str(m[1], 8); (this.players.get(pid) || this.newPlayer(pid)).setInfo(m[2]); this.app.mp.changed(); break; }
      case 'L': this.dropPlayer(m[1]); this.app.mp.changed(); break;
      case 'chat': g.ui.chat(`<${str(m[1], 20)}> ${str(m[2])}`); break;
      case 'snd': this.hear(m); break;
      case 'fx': this.see(m); break;
      case 'shot': { const e = m[1] && makeShot(g, m[1]); if (e) this.addRaw(e); break; }
      case 'trace': if (okPos(m[1]) && okPos(m[2]) && g.firearms) g.firearms.show(m[1], m[2], m[3]); break;
      case 'hfx': { const e = this.copies.get(m[1]); if (e && e.type === 'mob') { this.quietly(() => g.hurtFX(e, num(m[2], 1, 0, 60), { dir: okPos(m[3]) ? m[3] : undefined })); if (okPos(m[3])) { const l = Math.hypot(m[3][0], m[3][2]) || 1; e.hurtDir = [m[3][0] / l, m[3][2] / l]; } } break; }
      case 'dmg': { const s = m[4]; p.damage(num(m[1], 0, 0, 2000), str(m[2], 20), !!m[3], s ? { name: s.name ? str(s.name, 40) : undefined, x: num(s.x), y: num(s.y), z: num(s.z) } : null); break; }
      case 'push': { const q = m[1] || {}; if (q.x !== undefined) p.vx = num(q.x, 0, -40, 40); if (q.y !== undefined) p.vy = num(q.y, 0, -40, 40); if (q.z !== undefined) p.vz = num(q.z, 0, -40, 40); if (q.kx) p.knockX += num(q.kx, 0, -40, 40); if (q.kz) p.knockZ += num(q.kz, 0, -40, 40); if (q.fire) p.fireTime = Math.max(p.fireTime, num(q.fire, 0, 0, 20)); if (q.eff && typeof q.eff === 'object') for (const k of Object.keys(q.eff)) if (/^[a-z]{2,16}$/.test(k)) p.effects[k] = Math.max(p.effects[k] || 0, num(q.eff[k], 0, 0, 600)); break; }
      case 'give': { const s = okStack(m[1]); if (!s) break; const x = stackExtra(s); this.quietly(() => { const left = p.inventory.add(s.id, s.count, s.dmg || 0, g.inventoryOrder(), x); if (left) g.entities.dropItem(p.x, p.y + 1.2, p.z, s.id, left, s.dmg, null, x); }); if (m[2] && g.onPickup) g.onPickup(s.id, s.count); break; }
      case 'xp': g.gainXP(int(m[1], 1, 0, 5000)); break;
      case 'heal': p.heal(num(m[1], 0, 0, 40)); break;
      case 'consume': g.interaction.consumeHeld(int(m[1], 1, 0, 64)); break;
      case 'wear': g.interaction.damageHeld(int(m[1], 1, 0, 100)); break;
      case 'killed': if (MOBS[m[1]]) g.onMobKilled({ def: MOBS[m[1]], kind: m[1], x: p.x, y: p.y, z: p.z }); break;
      case 'shake': g.camShake = Math.max(g.camShake || 0, num(m[1], 0, 0, 1)); break;
      case 'mark': if (g.hitMarker) g.hitMarker('kill'); break;
      case 'tamed': if (typeof m[1] === 'string' && MOBS[m[1]] && g.onTamed) g.onTamed(m[1]); break;
      case 'hatched': if (okPos(m.slice(1, 4))) { popEgg(g, m[1], m[2], m[3]); g.onHatched && g.onHatched(); } break;
      case 'bless': g.grantBlessing(str(m[1], 40)); break;
      case 'intro': if (MOBS[m[1]] && g.bossIntro) g.bossIntro({ def: MOBS[m[1]], kind: m[1] }); break;
      case 'fell': if (MOBS[m[1]]) { g.ui.toast('Boss defeated!', esc(MOBS[m[1]].name) + ' has fallen.'); g.ui.subtitle('Victory!', esc(MOBS[m[1]].name) + ' defeated', 4); g.audio.play('victory'); } break;
      case 'ui': { const a = Array.isArray(m[2]) ? m[2] : [], t = (v) => esc(str(v, 300)); if (m[1] === 'chat') g.ui.chat(str(a[0], 300), /^#[0-9a-f]{3,8}$/i.test(a[1]) ? a[1] : undefined); else if (m[1] === 'toast') g.ui.toast(t(a[0]), t(a[1])); else if (m[1] === 'actionText') g.ui.actionText(str(a[0], 300), num(a[1], 1.5, 0, 10)); else if (m[1] === 'subtitle') g.ui.subtitle(t(a[0]), t(a[1]), num(a[2], 3, 0, 10)); break; }
      case 'boom': if (okPos(m.slice(1, 4))) this.quietly(() => g.explode(m[1], m[2], m[3], num(m[4], 4, 0.5, 12), { fxOnly: true })); break;
      case 'bolt': { const x = num(m[1]), z = num(m[2]), c = { x: p.x, z: p.z }; g.weather.strike(c, { x, z, d: Math.hypot(x - p.x, z - p.z), net: true }); break; }
      case 'tele': { const t = plain(m[1]); if (!t || !okPos([t.x, t.y, t.z]) || !Array.isArray(t.color)) break; Object.assign(t, { t: 0, hit: true, dur: num(t.dur, 1, 0.1, 10), r: num(t.r, 2, 0, 40), r0: num(t.r0, 0, 0, 60), r1: num(t.r1, 5, 0, 80) }); (g.telegraphs || (g.telegraphs = [])).push(t); break; }
      case 'time': this.time(m[1]); break;
      case 'savenow': this.save(); break;
      case 'morning': this.time(m[1], true); if (g.sleeping) { this.wake(); g.ui.chat('Good morning! Respawn point set.', '#ffe070'); } break;
      case 'rules': this.pvp = !!(m[1] && m[1].pvp); this.cheats = !!(m[1] && m[1].cheats); break;
      case 'tile': this.gotTile(str(m[1], 40), m[2]); break;
      case 'shut': if (this.openKey === m[1]) { this.openKey = null; g.tiles.delete(m[1]); g.ui.closeScreen(); } break;
      case 'camp': this.camp(m[1]); break;
      case 'sign': if (okPos(m.slice(1, 4))) g.setSign(m[1], m[2], m[3], m[4]); break;
      case 'ride': this.startRide(m[1], m[2]); break;
      default:
    }
  }
  camp(a) {
    if (!okPos(a) || !Array.isArray(a[3])) return;
    const g = this.g, t = g.getTile(a[0], a[1], a[2], 'campfire'); t.leased = true;
    for (let i = 0; i < 4; i++) t.inv.slots[i] = ITEMS[a[3][i]] ? { id: a[3][i], count: 1, dmg: 0 } : null;
    if (t.inv.slots.some(Boolean)) { if (!t.disp || t.disp.dead) { t.disp = new CampfireFood(g, t); this.addRaw(t.disp); } } else g.tiles.delete(a[0] + ',' + a[1] + ',' + a[2]);
  }
  time(t, now) {
    const g = this.g; if (!t || typeof t !== 'object') return;
    const d = num(t.t, 0.3, 0, 1); if (now || Math.abs(d - g.dayTime) > 0.002) g.dayTime = d;
    g.day = int(t.d, 0, 0); g.timeScale = num(t.s, 1, 0, 1000); this.difficulty = str(t.hard, 12) || 'normal';
    const w = t.w && typeof t.w === 'object' ? t.w : null;
    if (w && /^[a-z]{2,12}$/.test(w.state)) { if (now) g.weather.load({ state: w.state, timer: 1e9, locked: true }); else if (g.weather.state !== w.state) g.weather.set(w.state, 1e9); g.weather.locked = true; g.weather.timer = 1e9; }
    if (t.sand && [...this.copies.values()].some(e => e.kind === 'desert_titan')) g.sandstorm = num(t.sand, 0, 0, 30);
  }
  sign(x, y, z, t) { this.send(['sign', x, y, z, t]); }
  step(e, dt) { e.update(dt); }
  telegraph() {}
  bossFell() {}
  // what you dropped is out in the world now, so the host must not keep the old copy of your bag
  died(how) { const p = this.me, s = this.g.spawn || [p.x, p.y, p.z]; this.send(['save', Object.assign(p.serialize(), { x: s[0] + 0.5, y: s[1], z: s[2] + 0.5, health: 20 }), s.slice(0, 3)]); this.send(['died', how]); }
  tracer(a, b, c) { this.link.fast(['trace', a.map(r2), b.map(r2), c]); }
  chatOut(name, t) { this.send(['chat', t]); }
  pushInfo() { const i = this.infoChanges(); if (i) this.send(['i', i]); }
  save() { const p = this.me; if (!p || p.dead || !this.isReady || this.over) return; this.link.send(['save', p.serialize(), this.g.spawn]); }

  tick(dt) {
    const g = this.g, now = performance.now();
    this.budget = Math.min(60, this.budget + dt * 45);
    if (this.ops.length) { const o = this.ops; this.ops = []; this.link.send(['o', o]); }
    for (const [k, h] of this.held) if (now > h.until) { this.held.delete(k); if (h.last) this.put(...h.last); }
    if (!this.isReady) return;
    this.checkRide();
    this.infoT -= dt; if (this.infoT <= 0) { this.infoT = 0.12; this.pushInfo(); }
    const v = this.ride;
    if (now - this.sendT >= (this.link.rate < 1 ? 130 : 50)) { this.sendT = now; this.link.fast(v ? ['s', ++this.n, packPlayer(playerState(g), this.me), [r2(v.x), r2(v.y), r2(v.z), r2(v.yaw), readState(v)]] : ['s', ++this.n, packPlayer(playerState(g), this.me)]); }
    if (this.openKey) { this.tileT = (this.tileT || 0) - dt; if (this.tileT <= 0) { this.tileT = 0.4; const t = g.tiles.get(this.openKey), d = t && tileData(t), s = d && JSON.stringify(d); if (s && s !== this.sentTile) { this.sentTile = s; this.send(['tile', this.openKey, d]); } } }
    this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 10; this.save(); }
  }
  end() {
    if (this.over) return; this.leaving = true;
    if (this.byeFn) removeEventListener('pagehide', this.byeFn);
    if (this.isReady) { this.closed(); this.checkRide(); if (this.ride) { const v = this.ride; v.persistent = true; this.ride = null; this.send(['unride', v.serialize()]); } this.save(); }
    for (const id of [...this.copies.keys()]) this.removeCopy(id);
    for (const r of this.want.values()) r(null);
    super.end();
    setTimeout(() => this.link.close(), 300);
  }
}
