// Kabloo (its id is still 'boomcap', because saved worlds and spawn eggs know it by that name): a tall blue thing without
// arms that pads up behind you on three quiet feet. Two eyes that do not match, a zigzag grin and a curly fuse. When it is
// close it stops, whistles like a kettle, its lid lifts off the glow inside, and it goes off: a thump that throws you high
// into the air. It never breaks what you built. Step back while it boils and the lid drops shut with a rude noise; beat it
// before it is done and it leaves gunpowder. Blasts set others off, so one in a crowd becomes a whole string.
import { Mob, MOB_CLASSES } from './mobs.js';
import { MOBS, NIGHT_SPAWNS, CAVE_SPAWNS } from './defs.js';
import { MODELS, PAT, box, part, finalize } from './models.js';
import { ANIMS, set } from './anim.js';

const BLUE = '#2f74ee', BLUE2 = '#2260d2', DEEP = '#173f9c', NAVY = '#0b1740', SKY = '#7cc0ff', AMBER = '#ff9a1e', ROPE = '#ead9b0';
{
  const glow = (o, s, c = AMBER) => box(o, s, c, PAT.glow), dark = (o, s) => box(o, s, NAVY, PAT.flat), blue = (o, s, c = BLUE, c2 = '#4f92fa') => box(o, s, c, PAT.moss, c2);
  // the grin: a zigzag of little steps, x from left to right
  const grin = (mk, y, z, w = 1.3, h = 1.3) => [0, 1, 2, 3, 4].map(i => mk([-w * 2.5 + i * w, y + (i & 1 ? 0 : h * 0.72), z], [w, h, 0.4]));
  const foot = [blue([-2.1, -4.4, -2.5], [4.2, 4.6, 4.6], BLUE2, DEEP), box([-2.3, -5, -3.2], [4.6, 1.9, 5.5], DEEP, PAT.noise, NAVY), ...[-1.9, -0.5, 0.9].map(x => box([x, -5, -3.45], [1, 1.1, 0.5], SKY, PAT.flat))];
  MODELS.boomcap = finalize({ anim: 'puff', height: 28, parts: [
    part('footL', null, [-2.9, 5, -1.6], foot), part('footR', null, [2.9, 5, -1.6], foot), part('footB', null, [0, 5, 3.2], foot),
    part('body', null, [0, 4.4, 0], [
      blue([-4.3, 0, -3.5], [8.6, 5, 7]), blue([-3.6, 4.6, -3], [7.2, 5.4, 6]),
      box([-2.9, 0.9, -3.75], [5.8, 4.6, 0.5], SKY, PAT.noise, '#5aa4f4'), box([-2.3, 5.2, -3.25], [4.6, 2.8, 0.5], SKY, PAT.noise, '#5aa4f4'),
      dark([-0.5, 6.6, -3.45], [1, 1.5, 0.4]), dark([0.3, 5.2, -3.45], [1, 1.6, 0.4]), dark([-0.7, 3.6, -3.95], [1, 1.7, 0.4]), dark([0.1, 2.2, -3.95], [1, 1.6, 0.4]),   // the crack down its front
    ]),
    part('crack', 'body', [0, 4.4, 0], [glow([-0.5, 6.6, -3.1], [1, 1.5, 0.4]), glow([0.3, 5.2, -3.1], [1, 1.6, 0.4]), glow([-0.7, 3.6, -3.4], [1, 1.7, 0.4]), glow([0.1, 2.2, -3.4], [1, 1.6, 0.4])]),
    part('head', 'body', [0, 13.8, 0], [
      blue([-5.2, 0, -5.2], [10.4, 8.8, 10.4]), blue([-5.6, 1.2, -4.4], [11.2, 6.4, 8.8], BLUE2, DEEP),
      box([-5.35, 6.9, -5.35], [3.2, 1.9, 3], SKY, PAT.noise, BLUE), box([2.6, 0.1, -5.35], [2.7, 1.5, 2], DEEP, PAT.noise, BLUE2), box([-4.6, 2.2, 5], [3.6, 3, 0.4], SKY, PAT.noise, BLUE), box([1.2, 5, 5], [2.8, 2.4, 0.4], DEEP, PAT.noise, BLUE2),
      dark([0.5, 4, -5.5], [4, 4, 0.5]), glow([1.2, 4.6, -5.7], [2.5, 2.6, 0.4]),                                  // the big eye
      dark([-4, 4.5, -5.5], [2.8, 2.8, 0.5]), glow([-3.3, 5, -5.7], [1.5, 1.6, 0.4]),                              // and the small one
      ...grin(dark, 1, -5.55),
    ]),
    // kept inside the head until they are wanted: eyelids, and the face it makes when it is about to go
    part('lids', 'head', [0, 13.8, 0], [blue([0.4, 3.9, -4.8], [4.2, 4.2, 0.6], BLUE2, DEEP), blue([-4.1, 4.4, -4.8], [3, 3, 0.6], BLUE2, DEEP), dark([0.6, 4.6, -4.95], [3.8, 0.5, 0.3]), dark([-3.9, 5, -4.95], [2.6, 0.5, 0.3])]),
    part('mad', 'head', [0, 13.8, 0], [dark([0.1, 3.7, -4.7], [4.7, 4.7, 0.5]), glow([0.9, 4.5, -4.95], [3.1, 3.1, 0.4]), dark([-4.6, 4, -4.7], [3.8, 3.8, 0.5]), glow([-3.9, 4.7, -4.95], [2.4, 2.4, 0.4]), dark([-3.7, 0.3, -4.7], [7.4, 3, 0.5]), ...grin(glow, 0.8, -4.95, 1.3, 1.2)]),
    part('core', 'head', [0, 13.8, 0], [glow([-4.3, 4.6, -4.3], [8.6, 3.6, 8.6], '#ff7a14')]),
    part('lid', 'head', [0, 22.4, 0], [
      blue([-5.7, 0, -5.7], [11.4, 2, 11.4], DEEP, NAVY), blue([-4.6, 1.9, -4.6], [9.2, 1.5, 9.2], BLUE2, DEEP), box([-1.5, 3.2, -1.5], [3, 1, 3], SKY, PAT.noise, BLUE),
    ]),
    part('fuse', 'lid', [0, 26.4, 0], [
      box([-0.75, -0.2, -0.75], [1.5, 2.6, 1.5], ROPE, PAT.cloth, '#c8b080'), box([0.1, 2, -0.75], [1.5, 1.9, 1.5], ROPE, PAT.cloth, '#c8b080'), box([1.1, 3.5, -0.75], [1.5, 1.6, 1.5], ROPE, PAT.cloth, '#c8b080'),
      glow([1.3, 4.9, -1], [2, 1.9, 2]),
    ]),
  ] });
}
MOBS.boomcap = Object.assign({}, MOBS.shambler, {
  id: 'boomcap', name: 'Kabloo', type: 'hostile', hp: 16, speed: 2.5, runSpeed: 2.5, size: [0.7, 1.7], model: MODELS.boomcap, scale: 1,
  drops: [['gunpowder', 1, 3], ['string', 0, 1]], sounds: { idle: null, hurt: 'squeak', death: 'pop' }, scaleSound: 0.7, idleSound: 0, attack: null, burnsInDay: false, xp: 5, follow: 18, aura: null,
});
// The walk. One full waddle covers STRIDE blocks, and a planted foot moves back exactly as fast as the ground does, so the
// feet grip instead of skating at any speed. The front two take turns; the little one behind shuffles twice as often.
const STRIDE = 0.86, DUTY = 0.6, REACH = STRIDE * 16 * DUTY, TAU = Math.PI * 2;
const pace = (u, reach, high) => {                     // -> [how far in front of the hip, how high]
  const p = u - Math.floor(u);
  if (p < DUTY) return [reach * (0.5 - p / DUTY), 0];
  const q = (p - DUTY) / (1 - DUTY), s = q * q * (3 - 2 * q);
  return [reach * (s * 1.06 - 0.5 - 0.06 * q * q * q), Math.sin(Math.PI * Math.pow(q, 0.85)) * high];
};
const plant = (m, P, n, [fwd, up], a) => { const th = Math.asin(Math.min(0.8, Math.max(-0.8, fwd * 0.16 * a))); set(m, P, n, -th - up * 0.07 * a, 0, 0, 0, up * a - 5 * (1 - Math.cos(th)) * (up ? 0.3 : 1), -fwd * 0.2 * a); };
// a weight on a spring: chases `to`, overshoots and settles
const spring = (s, to, k, damp, dt) => { s.v += ((to - s.x) * k - s.v * damp) * dt; s.x += s.v * dt; return s.x; };
ANIMS.puff = (m, P, t) => {
  const id = m.mid || 0, f = Math.min(1, (m.fuse || 0) / FUSE), on = Math.min(1, f * 6);
  const a = Math.min(1, m.walkAmt * 2.4) * (1 - on), run = Math.max(0, Math.min(1, m.walkAmt * 2 - 1)) * a, u = m.walkPhase / (2.2 * STRIDE);
  const high = 1.7 + run * 1.3;
  plant(m, P, 'footL', pace(u, REACH, high), a); plant(m, P, 'footR', pace(u + 0.5, REACH, high), a); plant(m, P, 'footB', pace(u * 2 + 0.2, REACH / 2, high * 0.6), a);

  // weight: over the foot that is down, lowest just after each footfall, hips turning with the step
  const over = Math.cos((u - 0.3) * TAU), late = Math.cos((u - 0.42) * TAU), dip = Math.cos((u - 0.07) * 2 * TAU), nod = Math.cos((u - 0.16) * 2 * TAU);
  const shake = f * Math.sin(t * 48) * 0.05, breathe = Math.sin(t * 1.9 + id) * 0.25 * (1 - a * 0.7), crouch = Math.sin(Math.min(1, f * 5) * Math.PI) * 1.1;
  set(m, P, 'body', a * (0.05 + run * 0.1 + dip * 0.025), Math.cos(u * TAU) * 0.13 * a, over * 0.115 * a + shake, -over * 0.95 * a, (0.35 - dip * 0.62 - run * 0.35) * a + f * 0.6 - crouch);

  // the head stays level and looks where it is going, a moment behind the body; now and then a curious tilt
  const tilt = Math.max(0, Math.sin(t * 0.5 + id * 1.7) - 0.8) * 0.9 * (1 - on) * (1 - a);
  set(m, P, 'head', m.headPitch * 0.7 - a * (0.03 + run * 0.06) + nod * 0.07 * a, m.headYaw * 0.8 - Math.cos((u - 0.05) * TAU) * 0.1 * a, tilt - late * 0.15 * a - shake * 1.5, late * 0.35 * a, breathe * 0.3 - nod * 0.3 * a, -nod * 0.35 * a);

  // lid and fuse are loose: they ride on springs fed by the steps, by turning, and by starting and stopping
  const S = m._loose || (m._loose = { t, v: m.walkAmt, yaw: m.bodyYaw, lid: { x: 0, v: 0 }, fx: { x: 0, v: 0 }, fz: { x: 0, v: 0 } });
  const dt = Math.max(0, Math.min(0.05, t - S.t)); S.t = t;
  if (dt > 0) {
    const go = Math.max(-6, Math.min(6, (m.walkAmt - S.v) / dt)), turn = Math.atan2(Math.sin(m.bodyYaw - S.yaw), Math.cos(m.bodyYaw - S.yaw)) / dt; S.v = m.walkAmt; S.yaw = m.bodyYaw;
    for (let i = 0; i < 2; i++) { spring(S.lid, Math.max(0, -dip) * 1.5 * a, 420, 15, dt / 2); spring(S.fx, go * 0.14 + nod * 0.24 * a - run * 0.2, 150, 7, dt / 2); spring(S.fz, -over * 0.34 * a + Math.max(-5, Math.min(5, turn)) * 0.09, 130, 6.5, dt / 2); }
  }
  const hop = Math.max(0, Math.min(1.5, S.lid.x));
  set(m, P, 'lid', -f * 0.22 - hop * 0.05, 0, f * Math.sin(t * 31) * 0.07 + late * hop * 0.06, 0, breathe * 0.25 + hop + f * (3 + Math.abs(Math.sin(t * 26)) * 0.9));
  set(m, P, 'core', 0, 0, 0, 0, f * 2.6);
  set(m, P, 'fuse', Math.sin(t * 2.2 + id) * 0.07 + Math.max(-0.7, Math.min(0.7, S.fx.x)), Math.sin(t * 1.3 + id) * 0.15, Math.max(-0.7, Math.min(0.7, S.fz.x)) + shake * 3);
  set(m, P, 'mad', 0, 0, 0, 0, 0, -1.25 * on); set(m, P, 'crack', 0, 0, 0, 0, 0, -0.75 * on);
  if (!on && ((t * 0.28 + id * 0.37) % 1) < 0.035) set(m, P, 'lids', 0, 0, 0, 0, 0, -1.3);
};

const FUSE = 1.5;
class Kabloo extends Mob {
  constructor(game, kind, x, y, z, opts) { super(game, kind, x, y, z, opts); this.fuse = 0; this.swelling = false; }
  brainHostile(dt) {
    super.brainHostile(dt);
    if (this.primed) { this.mx = this.mz = 0; this.wantSpeed = 0; return; }
    const g = this.game, t = this.target, d = t && !t.dead ? this.distTo(t.x, t.y, t.z) : 99;
    if (d < (this.swelling ? 4.6 : 2.7) && (this.swelling || this.canSee(t))) {
      this.swelling = true; this.whistle(dt);
      this.fuse += dt; this.mx = this.mz = 0; this.wantSpeed = 0; this.lookAt = t;
      if (Math.random() < dt * 16) g.particles.ember(this.x + (Math.random() - 0.5) * 0.7, this.y + this.h, this.z + (Math.random() - 0.5) * 0.7, 0.4);
      if (this.fuse >= FUSE) this.burst();
    } else {
      if (this.swelling) { this.swelling = false; g.audio.play('pop', this, 0.6); }
      this.fuse = Math.max(0, this.fuse - dt * 1.4);
    }
  }
  // a kettle coming to the boil: short notes that climb, so it stops at once when you get away
  whistle(dt) { this.noteT = (this.noteT || 0) - dt; if (this.noteT > 0) return; this.noteT = 0.16; this.game.audio.mob('kettle', this, 1 + this.fuse / FUSE * 1.3); }
  burst() {
    if (this.gone) return; this.gone = this.dead = true;
    const g = this.game, x = this.x, y = this.y + 0.6, z = this.z;
    g.explode(x, y, z, 2.3, { source: this, breakBlocks: false });
    // a blue star of sparks around a column of amber ones
    const L = g.particles.lightAt(x, y, z), C = [[0.25, 0.7, 2.6], [0.6, 1.3, 2.8], [0.12, 0.4, 2.2], [2.4, 1.2, 0.3]];
    for (let i = 0; i < 64; i++) {
      const up = i % 4 === 3, a = i / 64 * Math.PI * 2 * 5, v = up ? 0.6 : 4.5 + (i % 3) * 1.6, c = C[i % 4];
      g.particles.add({ x, y: y + 0.3, z, vx: Math.cos(a) * v, vy: up ? 5 + Math.random() * 5 : 2.2 + Math.random() * 2, vz: Math.sin(a) * v, size: 0.24, size0: 0.24, r: c[0], g: c[1], b: c[2], a: 1, a0: 1, fade: true, layer: -1, life: 1 + Math.random() * 0.8, drag: 1.4, gravity: 7, glow: true, light: L });
    }
    // up you go: the thump throws people further than it hurts them
    const fling = (p) => {
      const dx = p.x - x, dz = p.z - z, d = this.distTo(p.x, p.y, p.z), l = Math.hypot(dx, dz) || 1;
      if (p.dead || p.creative || d > 4.5) return;
      if (g.gear && p === g.player && g.gear.blocking) return;
      const k = 1 - d / 7; p.vy = Math.max(p.vy, 19 * k); p.knockX = dx / l * 14 * k; p.knockZ = dz / l * 14 * k;
    };
    if (g.net) g.net.eachPlayer(fling); else fling(g.player);
  }
  hurt(amount, src = {}) {
    if (src.type === 'explosion' && this.deathT < 0) { this.swelling = true; this.fuse = Math.max(this.fuse, FUSE - 0.35 - Math.random() * 0.4); this.primed = true; return false; } // a blast sets the next one off
    return super.hurt(amount, src);
  }
  update(dt) {
    super.update(dt);
    if (this.primed && !this.dead) { this.fuse += dt; this.whistle(dt); if (this.fuse >= FUSE) this.burst(); }
  }
  render(er, F) {
    const f = Math.min(1, (this.fuse || 0) / FUSE);
    this.renderScale = 1 + f * 0.2; if (f > 0) this.flash = 0; // its own glow is warning enough
    super.render(er, F);
  }
}
MOB_CLASSES.boomcap = Kabloo;

for (const k of Object.keys(NIGHT_SPAWNS)) { const T = NIGHT_SPAWNS[k]; if (T.some(e => e[0] === 'shambler')) T.push(['boomcap', 4, 1, 1]); }
CAVE_SPAWNS.push(['boomcap', 5, 1, 1]);
