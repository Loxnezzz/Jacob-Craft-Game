// Everything worn on the face or carried on the left arm: glasses, night vision goggles, looking through binoculars,
// and hiding behind a shield. One Gear object belongs to the local player; it is updated once a frame.
import { ITEMS } from './items.js';
import { B } from '../world/blocks.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => t * t * (3 - 2 * t);
const PERFECT = 0.28;                       // raise the shield this shortly before a hit and it is a perfect block
const el = (id, parent, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; parent.appendChild(d); return d; };
// the black around the lenses: two overlapping rounds for binoculars, one for a spyglass
const lens = (cs) => `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="opE"><stop offset="0.86" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="opM"><rect x="-300" y="-300" width="800" height="700" fill="#fff"/>${cs.map(c => `<circle cx="${c}" cy="50" r="44" fill="#000" fill-opacity="0.9"/><circle cx="${c}" cy="50" r="42" fill="#000"/>`).join('')}</mask></defs><rect x="-300" y="-300" width="800" height="700" fill="#050607" mask="url(#opM)"/>
<g stroke="#101418" stroke-opacity="0.75" stroke-width="0.25"><path d="M100 40v7M100 53v7M90 50h7M103 50h7M94 48.8v2.4M106 48.8v2.4M98.8 44h2.4M98.8 56h2.4"/></g></svg><div class="info"></div>`;

export class Gear {
  constructor(game) {
    this.g = game;
    this.look = 0; this.zoom = 6; this.zoomCur = 6; this.wantLook = false; this.optic = null;
    this.nvCur = 0; this.dark = 1; this.face = null;
    this.blocking = false; this.wantBlock = false; this.up = 0; this.raisedAt = -9; this.loweredAt = -9; this.hitCool = 0; this.kick = 0; this.bashT = 0; this.shot = null; this.bounced = false; this.used = false;
    this.scanT = 0; this.info = '';
  }
  // ---------------------------------------------------------------- what is worn
  get eyes() { const p = this.g.player, s = p && p.armor.slots[0], it = s && ITEMS[s.id]; return it && it.eyewear ? it : null; }
  get shield() { const p = this.g.player, s = p && p.off.slots[0]; return s && ITEMS[s.id].shield ? s : null; }
  get opticName() { return this.look > 0.35 && this.optic ? this.optic : null; }

  // put on whatever is in your hand: armour, glasses or a shield. What was there before comes back to the hand.
  wear(stack) {
    const g = this.g, p = g.player, it = ITEMS[stack.id], inv = it.shield ? p.off : p.armor, i = it.shield ? 0 : it.armor.slot, old = inv.slots[i];
    p.inventory.set(p.selected, old || null); inv.set(i, stack);
    g.audio.play('equip'); p.swing = 1;
    g.ui.actionText(it.shield ? `${it.label}: hold right click or F to block` : it.armor.nv ? 'Night vision on. Press N to turn it off' : it.label, 2.6);
    if (it.armor && it.armor.nv) p.nvOff = false;
  }

  // ---------------------------------------------------------------- buttons, before anything else sees them
  // returns true when the shield or the binoculars are using them
  control(input, t, held, it, ia) {
    const p = this.g.player, r = p.riding;
    if (r && (r.isPlane || r.isDragon)) { return !!(it && it.optic && input.btn(2) && r.isDragon && (this.wantLook = true)); }
    if (it && it.optic && (input.btn(2) || input.is('aim'))) {
      if (this.look < 0.1 && input.btnPressed(2) && t && t.type === 'entity' && t.e.interact && t.e.interact(p, held)) { this.used = true; }
      if (!this.used) this.wantLook = true;
      if (!input.btn(2)) this.used = false;
      return true;
    }
    if (!this.shield) { if (!input.btn(2)) this.used = false; return false; }
    let up = input.is('block');
    if (!up && input.btn(2) && this.passive(it, t)) {
      // doors, chests, animals and people still come first
      if (input.btnPressed(2)) { ia._lastUseWasInteract = false; ia.useRight(t, held, input.is('sneak')); ia.useCooldown = 0.22; this.used = ia._lastUseWasInteract; }
      up = !this.used;
    }
    if (!input.btn(2)) this.used = false;
    if (!up) return false;
    this.wantBlock = true;
    if (input.btnPressed(0)) this.bash(t);
    return true;
  }
  // does right click do nothing else with this in hand?
  passive(it, t) {
    if (!it) return true;
    if (it.shield) return true;
    if (it.armor || it.food || it.drink || it.block >= 0 || it.optic || it.throwable || it.egg || it.horn || it.plane || it.fill || it.potion || it.places || ['bucket', 'glass_bottle', 'oak_boat'].includes(it.name)) return false;
    if (!it.tool) return true;
    const k = it.tool.type;
    if (['sword', 'dagger', 'knife', 'mace', 'pickaxe', 'shears'].includes(k)) return true;
    return ['axe', 'hoe', 'shovel'].includes(k) && !(t && t.type === 'block' && (k !== 'axe' || t.id === B.oak_log));
  }
  // left click behind a raised shield: shove
  bash(t) {
    if (this.bashT > 0) return;
    const g = this.g, p = g.player; this.bashT = 0.8;
    g.audio.play('swing', null, 0.7); p.exhaust(0.2);
    const e = t && t.type === 'entity' ? t.e : null;
    if (e && e.hurt && !e.isVillager) { this.strike(e, 2, 2.4, p.lookDir(), 'stun'); g.audio.play('shield_block', null, 0.85); }
  }

  // ---------------------------------------------------------------- hits
  facing(src) {
    if (!src || !Number.isFinite(src.x)) return true;
    const p = this.g.player, dx = src.x - p.x, dz = src.z - p.z, l = Math.hypot(dx, dz);
    return l < 0.4 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / l > 0.2;
  }
  attacker(src) {
    if (!src || src === this.g.player) return null;
    if (src.hurt) return src;
    let best = null, bd = 2.5;
    for (const e of this.g.entities.list) { if (!e.hurt || e.dead || e.deathT >= 0 || e === this.g.player) continue; const d = Math.hypot(e.x - src.x, e.z - src.z); if (d < bd && Math.abs(e.y - (src.y ?? e.y)) < 4) { bd = d; best = e; } }
    return best;
  }
  // how much of a hit gets past the shield
  guard(amount, cause, src) {
    const s = this.shield, g = this.g, p = g.player;
    if (!this.blocking || !s || (cause !== 'mob' && cause !== 'explosion' && cause !== 'player') || !this.facing(src)) return amount;
    const it = ITEMS[s.id], sh = it.shield, perfect = g.time - this.raisedAt < PERFECT && cause !== 'explosion', left = perfect ? 0 : amount * (1 - sh.guard);
    if (this.hitCool > 0) return left;
    this.hitCool = 0.35; this.kick = perfect ? 0.6 : 1;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), x = p.x + fx * 0.8, y = p.eyeY - 0.25, z = p.z + fz * 0.8;
    g.audio.play(perfect ? 'shield_perfect' : 'shield_block', null, sh.guard < 1 ? 0.8 : 1);
    g.particles.sparkle(x, y, z, perfect ? [1, 0.9, 0.4] : [0.9, 0.95, 1], perfect ? 16 : 6);
    if (perfect) { g.ui.actionText('Perfect block!', 1.1); g.onPerfectBlock && g.onPerfectBlock(); }
    if (!perfect && !p.creative) {
      s.dmg = (s.dmg || 0) + 1 + Math.floor(amount / 3);
      if (s.dmg >= sh.dur) { p.off.set(0, null); g.audio.play('break_tool'); g.particles.sparkle(x, y, z, [0.8, 0.8, 0.8], 14); g.ui.actionText('Your shield broke!', 2); }
      else p.off.changed();
    }
    const e = cause === 'explosion' ? null : this.attacker(src);
    if (sh.power === 'mirror' && this.shot) { this.bounced = true; return left; }
    if (e) this.answer(e, sh.power, amount, perfect);
    return left;
  }
  // what the shield does back
  answer(e, power, amount, perfect) {
    const g = this.g, p = g.player, near = Math.hypot(e.x - p.x, e.z - p.z) < 5.5 + (e.hw || 0), dir = [e.x - p.x, 0, e.z - p.z], mid = [e.x, e.y + (e.h || 1.6) * 0.5, e.z];
    let dmg = near ? (perfect ? 4 : 1) : 0, fx = perfect && near ? 'stun' : null;
    if (power === 'mirror') dmg += amount * (near ? 0.5 : 1.5);
    if (power === 'frost') { dmg += 1; fx = 'frost'; g.particles.sparkle(...mid, [0.7, 0.9, 1], 18); }
    if (power === 'ember') { dmg += 2; fx = 'ember'; for (let k = 0; k < 10; k++) g.particles.flame(mid[0] + (Math.random() - 0.5) * 0.8, mid[1] + (Math.random() - 0.5), mid[2] + (Math.random() - 0.5) * 0.8); }
    if (power === 'sand') { // a burst of sand: everyone in front staggers
      dmg += 2; fx = 'stun'; const fx0 = -Math.sin(p.yaw), fz0 = -Math.cos(p.yaw);
      for (let k = 0; k < 26; k++) { const a = (Math.random() - 0.5) * 1.6, c = Math.cos(a), s = Math.sin(a), v = 4 + Math.random() * 5; g.particles.add({ x: p.x + fx0, y: p.eyeY - 0.6, z: p.z + fz0, vx: (fx0 * c - fz0 * s) * v, vy: Math.random() * 2, vz: (fz0 * c + fx0 * s) * v, size: 0.16, size0: 0.16, grow: 2.2, r: 0.85, g: 0.72, b: 0.45, a: 0.7, a0: 0.7, fade: true, layer: -1, life: 0.6, drag: 2 }); }
      for (const o of g.entities.list) if (o !== e && o.hurt && o.type === 'mob' && !o.tamed && !o.isVillager && o.def && o.def.type !== 'passive' && !o.isBoss && !(o.deathT >= 0) && Math.hypot(o.x - p.x, o.z - p.z) < 5 && this.facing(o)) o.staggerT = Math.max(o.staggerT || 0, 1.6);
    }
    if (power === 'storm') {
      const from = [p.x, p.eyeY - 0.3, p.z]; dmg += 5; g.audio.play('storm_zap', e, 1.25); this.arc(from, mid);
      const more = g.entities.list.filter(o => o !== e && o.hurt && o.type === 'mob' && !o.tamed && !o.isVillager && o.def && o.def.type !== 'passive' && !(o.deathT >= 0) && Math.hypot(o.x - e.x, o.y - e.y, o.z - e.z) < 7).slice(0, 3);
      for (const o of more) { this.arc(mid, [o.x, o.y + (o.h || 1.6) * 0.5, o.z]); this.strike(o, 4, 0.6, [o.x - e.x, 0, o.z - e.z], null); }
    }
    if (dmg > 0) { if (e.hurtT) e.hurtT = Math.min(e.hurtT, 0.3); this.strike(e, dmg, near ? (perfect ? 2.2 : 0.9) : 0.2, dir, fx); }
  }
  strike(e, dmg, knock, dir, fx) {
    if ((fx === 'stun' || fx === 'frost') && !e.isBoss) e.staggerT = Math.max(e.staggerT || 0, fx === 'frost' ? 2.6 : 1.6);
    const ok = e.hurt(dmg, { type: 'player', entity: this.g.player, knock, dir, weapon: 'shield' });
    if (fx === 'ember' && ok && !(e.def && e.def.fireImmune)) e.fireT = 5;
    return ok;
  }
  arc(a, b) { const n = 14, P = this.g.particles; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? 0.35 : 0, w = () => (Math.random() - 0.5) * j; P.sparkle(a[0] + (b[0] - a[0]) * t + w(), a[1] + (b[1] - a[1]) * t + w(), a[2] + (b[2] - a[2]) * t + w(), [0.8, 0.65, 1], 2); } }

  // ---------------------------------------------------------------- every frame
  update(dt, input, active) {
    const g = this.g, p = g.player, eyes = this.eyes, held = p.held(), it = held ? ITEMS[held.id] : null;
    if (active && input.was('nightVision')) {
      if (eyes && eyes.armor.nv) { p.nvOff = !p.nvOff; g.audio.play('goggles', null, p.nvOff ? 0.75 : 1); g.ui.actionText(p.nvOff ? 'Night vision off' : 'Night vision on', 1.2); }
    }
    const nv = eyes && eyes.armor.nv && !p.nvOff && !p.dead ? 1 : 0;
    this.nvCur += clamp(nv - this.nvCur, -dt * 5, dt * 3);
    // ---- binoculars and spyglass
    const look = this.wantLook && active && it && it.optic && !g.thirdPerson; this.wantLook = false;
    if (look && this.optic !== it.name) { this.optic = it.name; this.zoom = this.zoomCur = it.optic.start; }
    if (look && this.look === 0) { g.audio.play('goggles', null, 1.3); this.scanT = 0; }
    this.look = clamp(this.look + (look ? dt : -dt) / 0.16, 0, 1);
    this.zoomCur += (this.zoom - this.zoomCur) * Math.min(1, dt * 12);
    // ---- shield
    const block = this.wantBlock && !!this.shield && !p.dead; this.wantBlock = false;
    if (block !== this.blocking) {
      this.blocking = block;
      // raising it over and over does not make every block a perfect one
      if (block) { this.raisedAt = g.time - this.loweredAt < 0.45 ? -9 : g.time; g.audio.play('swing', null, 0.8); } else this.loweredAt = g.time;
    }
    this.up += ((block ? 1 : 0) - this.up) * Math.min(1, dt * 16);
    if (this.hitCool > 0) this.hitCool -= dt; if (this.kick > 0) this.kick = Math.max(0, this.kick - dt * 5); if (this.bashT > 0) this.bashT -= dt;
    this.hud(dt, nv, eyes);
  }
  scroll(d) { const o = ITEMS[this.g.player.held()?.id]?.optic; if (o) { this.zoom = clamp(this.zoom * (d < 0 ? 1.25 : 0.8), o.min, o.max); this.g.audio.play('click'); } }
  // how much closer things look right now
  get magnify() { return this.look > 0 ? 1 + (this.zoomCur - 1) * ease(this.look) : 1; }
  fov(deg) { const m = this.magnify; return m === 1 ? deg : 2 * Math.atan(Math.tan(deg * Math.PI / 360) / m) * 180 / Math.PI; }

  // colours and brightness, changed on their way to the renderer
  grade(F, dt, sunUp) {
    const eyes = this.g.thirdPerson ? null : this.eyes;
    if (eyes && eyes.armor.shade) { F.glare = 0; F.exposureBias *= 0.82; F.grade = [F.grade[0] * 1.03, F.grade[1], F.grade[2] * 0.92]; }
    const lit = Math.max((F.skyHere || 0) * clamp(sunUp * 4 + 0.1, 0.05, 1), (F.blockHere || 0) * 0.75);
    this.dark += (clamp(1 - lit * 1.3, 0, 1) - this.dark) * Math.min(1, dt * 3);
    const n = this.nvCur; F.nv = n;
    if (n > 0) { F.exposureBias *= 1 + 9 * n * this.dark; F.maxExposure += 40 * n * this.dark; F.vignette += 0.5 * n; F.glare *= 1 - n; }
  }

  hud(dt, nv, eyes) {
    const g = this.g, root = g.ui.hud; if (!root) return;
    if (!this.els) this.els = { op: el('opticView', root), nv: el('nvView', root, '<span>NV</span>'), face: el('faceView', root) };
    const E = this.els, lookOn = this.look > 0.55, first = !g.thirdPerson && g.player && !g.player.dead;
    const set = (d, k, v) => { if (d['_' + k] !== v) { d['_' + k] = v; d.style[k] = v; } };
    if (lookOn && E.lens !== this.optic) { E.lens = this.optic; E.op.innerHTML = lens(ITEMS.find(i => i && i.name === this.optic).optic.lenses === 2 ? [72, 128] : [100]); E.info = E.op.querySelector('.info'); }
    set(E.op, 'display', lookOn ? 'block' : 'none');
    if (E.on !== lookOn) { E.on = lookOn; root.classList.toggle('optic', lookOn); }
    set(E.nv, 'display', first && this.nvCur > 0.05 ? 'block' : 'none'); set(E.nv, 'opacity', this.nvCur.toFixed(2));
    const f = first && !lookOn && eyes && !eyes.armor.nv ? eyes.name : ''; if (E.f !== f) { E.f = f; E.face.className = f; }
    if (lookOn && (this.scanT -= dt) <= 0) { this.scanT = 0.15; this.scan(); }
  }
  // what are we looking at, and how far away is it?
  scan() {
    const g = this.g, p = g.player, d = p.lookDir(), far = g.world.renderDistance * 16 + 16;
    const hit = g.world.raycast(p.x, p.eyeY, p.z, d[0], d[1], d[2], far, g.interaction.selectFn(false)), e = g.entities.raycast(p.x, p.eyeY, p.z, d[0], d[1], d[2], hit ? hit.dist : far, (q) => q !== p.riding && (q.type === 'mob' || q.isPlayer || q.type === 'boss'));
    const m = e ? e.t : hit ? hit.dist : 0, who = e ? e.e.name || (e.e.def && e.e.def.name) || '' : '', dirs = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'], a = ((p.yaw * 4 / Math.PI) % 8 + 8) % 8;
    const txt = `<b>${this.zoomCur.toFixed(1)}×</b> ${dirs[Math.round(a) % 8]} ${m ? Math.round(m) + ' blocks' : '---'}${who ? `<i>${String(who).replace(/[<&>]/g, '')}</i>` : ''}`;
    if (this.els.info && txt !== this.info) { this.info = txt; this.els.info.innerHTML = txt; }
  }
}
