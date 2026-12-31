// Boomcap: a waddling puffball mushroom with a short temper. It ambles right up to you, plants its feet, swells up like a
// balloon with its orange spots glowing, and bursts: a thump that throws you across the clearing and a cloud of itchy spores.
// It never breaks what you built. Step back while it swells and it lets the air out again with a rude noise; pop it with a
// sword before it is full and it drops gunpowder. Blasts set others off, so one pop in a crowd becomes a whole string.
import { Mob, MOB_CLASSES } from './mobs.js';
import { MOBS, NIGHT_SPAWNS, CAVE_SPAWNS, join } from './defs.js';
import { MODELS, PAT, box, part, finalize } from './models.js';
import { ANIMS, set } from './anim.js';

const CAP = '#7a4a9a', CAP2 = '#5c3478', SPOT = '#ff9a3a', SKIN = '#f0e2cc', SKIN2 = '#d8c4a4', FOOT = '#8a6a4a';
{
  const spot = (x, y, z, w, h, d) => box([x, y, z], [w, h, d], SPOT, PAT.glow);
  MODELS.boomcap = finalize({ anim: 'puff', height: 20, parts: [
    part('body', null, [0, 3, 0], [
      box([-4.2, 0, -4.2], [8.4, 7.5, 8.4], SKIN, PAT.skin, SKIN2), box([-4.8, 1, -3.4], [9.6, 5.4, 6.8], SKIN, PAT.skin, SKIN2), box([-3.4, 1, -4.8], [6.8, 5.4, 9.6], SKIN, PAT.skin, SKIN2),
      box([-2.9, 3.6, -4.95], [1.5, 1.9, 0.2], '#241a2a', PAT.flat), box([1.4, 3.6, -4.95], [1.5, 1.9, 0.2], '#241a2a', PAT.flat),
      box([-2.5, 4.7, -5.02], [0.6, 0.6, 0.1], '#ffffff', PAT.flat), box([1.8, 4.7, -5.02], [0.6, 0.6, 0.1], '#ffffff', PAT.flat),
      box([-3.1, 5.6, -5.05], [2, 0.5, 0.25], CAP2, PAT.flat), box([1.1, 5.6, -5.05], [2, 0.5, 0.25], CAP2, PAT.flat),                        // grumpy brows
      box([-0.9, 2, -4.98], [1.8, 0.6, 0.15], '#a4506a', PAT.flat),
      box([-4.3, 2.6, -4.7], [1.2, 0.9, 0.5], '#f0a08a', PAT.flat), box([3.1, 2.6, -4.7], [1.2, 0.9, 0.5], '#f0a08a', PAT.flat),            // rosy cheeks
    ]),
    part('cap', 'body', [0, 7, 0], [
      box([-6.6, 0, -6.6], [13.2, 2.4, 13.2], CAP, PAT.moss, CAP2), box([-7.2, 0.3, -5.4], [14.4, 1.7, 10.8], CAP, PAT.moss, CAP2), box([-5.4, 0.3, -7.2], [10.8, 1.7, 14.4], CAP, PAT.moss, CAP2),
      box([-5.2, 2.2, -5.2], [10.4, 2.6, 10.4], CAP, PAT.moss, CAP2), box([-3.4, 4.6, -3.4], [6.8, 1.6, 6.8], CAP, PAT.moss, CAP2),
      box([-5.6, -0.7, -5.6], [11.2, 0.9, 11.2], SKIN2, PAT.cloth, '#b89c78'),                                                                 // gills
      spot(-3.6, 2.4, -5.35, 2.4, 1.8, 0.3), spot(1.6, 3, -5.35, 1.6, 1.4, 0.3), spot(-5.35, 2.6, -1, 0.3, 1.7, 2.6), spot(5.05, 2.4, 0.6, 0.3, 2, 2.2),
      spot(-1.6, 6.05, -1.8, 2.8, 0.35, 2.6), spot(2.6, 4.65, 1.2, 1.7, 0.35, 1.7), spot(-4.6, 4.65, 2, 1.5, 0.35, 1.8), spot(-1, 2.6, 5.05, 2.6, 1.6, 0.3),
    ]),
    part('footL', null, [-2.4, 3, 0], [box([-1.7, -3, -2.9], [3.2, 3, 4.6], FOOT, PAT.fur, '#6a4e34')]),
    part('footR', null, [2.4, 3, 0], [box([-1.5, -3, -2.9], [3.2, 3, 4.6], FOOT, PAT.fur, '#6a4e34')]),
  ] });
}
MOBS.boomcap = Object.assign({}, MOBS.shambler, {
  id: 'boomcap', name: 'Boomcap', type: 'hostile', hp: 14, speed: 2.3, runSpeed: 2.3, size: [0.85, 1.25], model: MODELS.boomcap, scale: 1.05,
  drops: [['gunpowder', 1, 2], ['mushroom_brown', 0, 1]], sounds: { idle: 'squeak', hurt: 'squeak', death: 'creak' }, scaleSound: 0.6, idleSound: 0.05, attack: null, burnsInDay: false, xp: 5, follow: 18, aura: null,
});
ANIMS.puff = (m, P, t) => {
  const id = m.mid || 0, w = Math.sin(m.walkPhase * 1.6), a = m.walkAmt, f = Math.min(1, (m.fuse || 0) / FUSE);
  set(m, P, 'footL', -w * 0.6 * a, 0, 0, 0, Math.max(0, w) * 1.2 * a); set(m, P, 'footR', w * 0.6 * a, 0, 0, 0, Math.max(0, -w) * 1.2 * a);
  const shake = f * Math.sin(t * 46) * 0.05;
  set(m, P, 'body', m.headPitch * 0.25, 0, w * 0.16 * a + shake, 0, Math.abs(w) * 0.9 * a + f * 0.8);
  set(m, P, 'cap', Math.sin(t * 1.6 + id) * 0.03 - f * 0.12, 0, -w * 0.09 * a - shake, 0, Math.sin(t * 2.4 + id) * 0.18 + f * 1.4);
};

const FUSE = 1.5;
class Boomcap extends Mob {
  constructor(game, kind, x, y, z, opts) { super(game, kind, x, y, z, opts); this.fuse = 0; this.swelling = false; }
  brainHostile(dt) {
    super.brainHostile(dt);
    if (this.primed) { this.mx = this.mz = 0; this.wantSpeed = 0; return; }
    const g = this.game, t = this.target, d = t && !t.dead ? this.distTo(t.x, t.y, t.z) : 99;
    if (d < (this.swelling ? 4.6 : 2.7) && (this.swelling || this.canSee(t))) {
      if (!this.swelling) { this.swelling = true; g.audio.mob('hiss', this, 0.8); }
      this.fuse += dt; this.mx = this.mz = 0; this.wantSpeed = 0; this.lookAt = t;
      if (Math.random() < dt * 14) g.particles.ember(this.x + (Math.random() - 0.5), this.y + this.h, this.z + (Math.random() - 0.5), 0.4);
      if (this.fuse >= FUSE) this.burst();
    } else {
      if (this.swelling) { this.swelling = false; g.audio.play('pop', this, 0.6); }
      this.fuse = Math.max(0, this.fuse - dt * 1.4);
    }
  }
  burst() {
    if (this.gone) return; this.gone = this.dead = true;
    const g = this.game, x = this.x, y = this.y + 0.6, z = this.z;
    g.explode(x, y, z, 2.3, { source: this, breakBlocks: false });
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 1.6, o = Math.random() < 0.35;
      g.particles.add({ x: x + Math.cos(a) * r, y: y + Math.random() * 1.4, z: z + Math.sin(a) * r, vx: Math.cos(a) * 1.7, vy: 0.4 + Math.random() * 1.2, vz: Math.sin(a) * 1.7, size: 0.16, size0: 0.16, grow: 1.1, r: o ? 1 : 0.62, g: o ? 0.62 : 0.42, b: o ? 0.28 : 0.72, a: 0.7, a0: 0.7, fade: true, layer: -1, life: 2 + Math.random() * 1.6, drag: 1.6, light: g.particles.lightAt(x, y, z) });
    }
    // up you go: the thump throws people further than it hurts them
    const itch = (p) => {
      const dx = p.x - x, dz = p.z - z, d = this.distTo(p.x, p.y, p.z), l = Math.hypot(dx, dz) || 1;
      if (p.dead || p.creative || d > 4.5) return;
      p.effects.poison = Math.max(p.effects.poison || 0, 3);
      if (g.gear && p === g.player && g.gear.blocking) return;
      const k = 1 - d / 7; p.vy = Math.max(p.vy, 12 * k); p.knockX = dx / l * 14 * k; p.knockZ = dz / l * 14 * k;
    };
    if (g.net) g.net.eachPlayer(itch); else itch(g.player);
  }
  hurt(amount, src = {}) {
    if (src.type === 'explosion' && this.deathT < 0) { this.swelling = true; this.fuse = Math.max(this.fuse, FUSE - 0.35 - Math.random() * 0.4); this.primed = true; return false; } // a blast sets the next one off
    return super.hurt(amount, src);
  }
  update(dt) {
    super.update(dt);
    if (this.primed && !this.dead) { this.fuse += dt; if (this.fuse >= FUSE) this.burst(); }
  }
  render(er, F) {
    const f = Math.min(1, (this.fuse || 0) / FUSE);
    this.renderScale = 1 + f * 0.42; this.flash = f > 0 ? Math.max(0, Math.sin(f * f * 34)) * 0.75 * f : 0;
    super.render(er, F);
  }
}
MOB_CLASSES.boomcap = Boomcap;

for (const k of Object.keys(NIGHT_SPAWNS)) { const T = NIGHT_SPAWNS[k]; if (T.some(e => e[0] === 'shambler')) T.push(['boomcap', 4, 1, 1]); }
CAVE_SPAWNS.push(['boomcap', 5, 1, 1]);
join(NIGHT_SPAWNS, 'boomcap', [['MUSHROOM_GLADE', 6, 1, 3]]);
