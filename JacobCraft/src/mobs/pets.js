// Small hunters and pets: cats, foxes and red pandas sit down to watch the world for a while and wash; foxes pounce at
// something in the grass; a contented cat purrs. Tame wolves sit up properly instead of lying down.
import { Mob, MOB_CLASSES } from './mobs.js';
import { MOBS } from './defs.js';

const rnd = (a, b) => a + Math.random() * (b - a);
Object.assign(MOBS.cat, { sits: true, grooms: true }); Object.assign(MOBS.red_panda, { sits: true, grooms: true });
Object.assign(MOBS.fox, { sits: true, pounces: true }); Object.assign(MOBS.arctic_fox, { sits: true, pounces: true });
MOBS.wolf.sits = true;

class SmallHunter extends Mob {
  brainAnimal(dt) {
    this.loungeT = Math.max(0, (this.loungeT || 0) - dt);
    this.groomT = Math.max(0, (this.groomT || 0) - dt);
    super.brainAnimal(dt);
    if (this.sleeping || this.fleeT > 0 || this.wantSpeed > 0 && this.tamed) { this.loungeT = 0; return; }
    const idle = !this.goal && this.state === 'idle' && !(this.grazeT > 0);
    if (idle && !this.loungeT && Math.random() < dt * 0.12) { this.loungeT = rnd(4, 11); this.stateT = Math.max(this.stateT, this.loungeT); }
    if ((this.loungeT || this.sitting) && this.def.grooms && !this.groomT && Math.random() < dt * 0.15) this.groomT = rnd(1.6, 3);
    if (this.loungeT) { this.mx = this.mz = 0; this.wantSpeed = 0; this.grazeT = 0; }
    // a fox's pounce: freeze, then a high hop forward, nose first
    if (this.def.pounces && idle && !this.loungeT && !this.sitting && this.onGround && Math.random() < dt * 0.05) {
      this.vy = 7; this.vx = -Math.sin(this.yaw) * 3.5; this.vz = -Math.cos(this.yaw) * 3.5; this.pounceT = 0.9;
    }
    if (this.pounceT > 0) this.pounceT -= dt;
    const p = this.game.player;
    if (this.kind === 'cat' && this.tamed && (this.loungeT || this.sitting) && this.distTo(p.x, p.y, p.z) < 3 && Math.random() < dt * 0.15) this.game.audio.mob('purr', this);
  }
}
for (const k of ['cat', 'fox', 'arctic_fox', 'red_panda']) MOB_CLASSES[k] = SmallHunter;
