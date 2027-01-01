// Emotes: B opens a wheel of eight; pick one and your character acts it out. In first person the camera swings round to
// the front to watch. Villagers who see you wave back, and friends in multiplayer see it too (net/remote.js).
import { paintHuman, armorNames } from '../gfx/human.js';
import { currentLook } from './playerModel.js';

export const EMOTES = [
  { id: 'wave', label: 'Wave', dur: 2.2, still: 0.6 },
  { id: 'dance', label: 'Dance', dur: 4.6, still: 0.25 },
  { id: 'cheer', label: 'Cheer', dur: 2.4, still: 0.7 },
  { id: 'clap', label: 'Clap', dur: 2.4, still: 0.5 },
  { id: 'point', label: 'Point', dur: 2.0, still: 1 },
  { id: 'bow', label: 'Bow', dur: 2.2, still: 1 },
  { id: 'sit', label: 'Sit', dur: 8.0, still: 1 },
  { id: 'laugh', label: 'Laugh', dur: 2.6, still: 1 },
];
export const newEmote = (n) => (EMOTES[n - 1] ? { n, id: EMOTES[n - 1].id, dur: EMOTES[n - 1].dur, t: 0, beat: 0 } : null);

// S(part, forward, turn, out, tx, ty, tz): forward swings a limb ahead (and leans the body back), out lifts the right arm
// to the side (minus for the left arm)
export function emotePose(e, S) {
  const T = e.t, k = Math.max(0, Math.min(1, T * 5, (e.dur - T) * 5)); // ease in and out
  switch (e.id) {
    case 'wave': S('armR', 0.2 * k, 0, (2.55 + Math.sin(T * 11) * 0.35) * k); S('head', 0, 0, -0.08 * k); break;
    case 'cheer': {
      const b = Math.abs(Math.sin(T * 7));
      S('armR', 0, 0, (2.75 + b * 0.2) * k); S('armL', 0, 0, -(2.75 + b * 0.2) * k); S('head', 0.25 * k);
      for (const n of ['body', 'legL', 'legR']) S(n, 0, 0, 0, 0, b * 2 * k, 0);
      break;
    }
    case 'dance': {
      const beat = T * 6.4, s = Math.sin(beat), c = Math.cos(beat);
      S('body', 0, s * 0.35 * k, c * 0.08 * k, 0, Math.abs(c) * 0.8 * k, 0);
      S('armR', (1.2 + s * 1.2) * k, 0, (0.9 + c * 0.5) * k); S('armL', (1.2 - s * 1.2) * k, 0, -(0.9 - c * 0.5) * k);
      S('legL', s * 0.5 * k, 0, -0.1 * k); S('legR', -s * 0.5 * k, 0, 0.1 * k); S('head', -Math.abs(s) * 0.2 * k, -s * 0.3 * k, c * 0.15 * k);
      break;
    }
    case 'clap': {
      const c = Math.abs(Math.sin(T * 9));
      S('armR', 1.3 * k, (0.25 + 0.4 * c) * k); S('armL', 1.3 * k, -(0.25 + 0.4 * c) * k); S('head', 0.08 * k);
      break;
    }
    case 'point': S('armR', 1.55 * k, 0.05 * k); S('body', 0, 0.12 * k); break;
    case 'bow': S('body', -0.8 * k); S('head', -0.2 * k); S('armR', 0.75 * k, 0.6 * k); S('armL', -0.35 * k, 0, -0.1 * k); break;
    case 'sit': S('legL', 1.5 * k, 0.14 * k); S('legR', 1.5 * k, -0.14 * k); S('armL', 0.4 * k, 0, -0.12 * k); S('armR', 0.4 * k, 0, 0.12 * k); break;
    case 'laugh': {
      const sh = Math.sin(T * 22) * 0.06;
      S('body', (0.14 + sh) * k); S('head', (0.32 + sh * 2) * k); S('armR', 0.75 * k, 0.75 * k); S('armL', 0.75 * k, -0.75 * k);
      break;
    }
  }
}
// how far the whole body sinks, in blocks (sitting down)
export const emoteDrop = (e) => (e.id === 'sit' ? 0.62 * Math.max(0, Math.min(1, e.t * 5, (e.dur - e.t) * 5)) : 0);

// sounds, confetti and notes, for you and for friends alike; who: anybody with x, y, z
export function emoteStart(game, who, e) {
  const at = { x: who.x, y: who.y + 1.6, z: who.z }, A = game.audio;
  if (e.id === 'cheer') { A.play('levelup', at, 1.3); confetti(game, who); }
  else if (e.id === 'laugh') for (let i = 0; i < 4; i++) A.tone({ f: 420 - i * 30, fEnd: 360 - i * 30, dur: 0.12, gain: 0.08, wave: 'triangle', lp: 1600, delay: i * 0.17 }, at);
  else if (e.id === 'wave') A.tone({ f: 660, fEnd: 880, dur: 0.18, gain: 0.05, wave: 'sine' }, at);
  if (e.id !== 'wave' && e.id !== 'bow' && e.id !== 'cheer') return;
  // villagers who can see it answer
  for (const v of game.entities.list) {
    if (!v.isVillager || v.dead || v.sleeping || Math.hypot(v.x - who.x, v.z - who.z) > 12 || !v.canSee(who)) continue;
    if (e.id === 'wave' && who === game.player && game.journal) game.journal.flag('waved');
    if (v._copy) continue;
    v.waveT = 2 + Math.random() * 0.6; v.waveCD = 30; v.waveTo = who;
  }
}
export function emoteTick(game, who, e, dt) {
  e.t += dt;
  const at = { x: who.x, y: who.y + 1.1, z: who.z };
  if (e.id === 'dance' && Math.floor(e.t * 3.2) !== e.beat) {
    e.beat = Math.floor(e.t * 3.2); note(game, who);
    if (e.beat % 2 === 0) game.audio.tone({ f: [523, 659, 784, 659][e.beat / 2 % 4], dur: 0.16, gain: 0.04, wave: 'triangle' }, at);
  } else if (e.id === 'clap' && Math.floor(e.t * 2.9) !== e.beat) { e.beat = Math.floor(e.t * 2.9); game.audio.noise({ f: 1800, q: 1.2, dur: 0.05, gain: 0.25 }, at); }
}
const CONFETTI = [[1, 0.3, 0.3], [1, 0.85, 0.2], [0.3, 0.9, 0.4], [0.3, 0.6, 1], [0.9, 0.4, 1]], r = (a) => (Math.random() - 0.5) * a;
function confetti(game, p) {
  for (let i = 0; i < 26; i++) { const c = CONFETTI[i % 5]; game.particles.add({ x: p.x + r(0.6), y: p.y + 2.1, z: p.z + r(0.6), vx: r(4), vy: 3 + Math.random() * 3, vz: r(4), size: 0.07, r: c[0], g: c[1], b: c[2], a: 1, a0: 1, fade: true, layer: 0, grav: 7, drag: 1.5, life: 1.4 + Math.random() * 0.6 }); }
}
function note(game, p) {
  game.particles.add({ x: p.x + r(0.8), y: p.y + 2, z: p.z + r(0.8), vx: r(0.4), vy: 0.9, vz: r(0.4), size: 0.14, r: Math.random(), g: 0.6 + Math.random() * 0.4, b: 1, a: 1, a0: 1, fade: true, layer: 0, grav: 0, drag: 1, life: 1.2 });
}

export function installEmotes(game) {
  const ui = game.ui;
  game.emote = null;
  const free = (p) => p && !p.dead && !p.riding && !p.chute && !game.sleeping;

  game.startEmote = (id) => {
    const p = game.player, n = EMOTES.findIndex(x => x.id === id) + 1;
    if (!n || !free(p)) return;
    const cam = game.emote ? game.emote.cam : game.thirdPerson;
    game.emote = Object.assign(newEmote(n), { cam, x: p.x, z: p.z });
    if (game.thirdPerson === 0) game.thirdPerson = 2; // turn the camera round to watch
    emoteStart(game, p, game.emote);
  };
  game.stopEmote = () => {
    const e = game.emote; if (!e) return;
    if (e.cam === 0 && game.thirdPerson === 2) game.thirdPerson = 0;
    game.emote = null;
  };

  // ---- the wheel: eight small pictures of you
  ui.openEmotes = () => {
    if (!free(game.player)) return;
    ui.openScreen('emotes', (root) => {
      const w = document.createElement('div'); w.className = 'emoteWheel'; root.appendChild(w);
      const mid = document.createElement('div'); mid.className = 'ewMid'; mid.textContent = 'Emotes'; w.appendChild(mid);
      const look = currentLook(game.settings), armor = armorNames(game.player.armor); let hot = null;
      const paint = (b, t) => paintHuman(b.cv, look, armor, { emote: { id: b.E.id, dur: b.E.dur, t }, yaw: 0.35, pitch: -0.1, midY: 17, span: 43 });
      const all = EMOTES.map((E, i) => {
        const a = i / EMOTES.length * Math.PI * 2 - Math.PI / 2, b = document.createElement('button'); b.className = 'ewBtn';
        b.style.left = `${Math.cos(a) * 168}px`; b.style.top = `${Math.sin(a) * 168}px`;
        const cv = document.createElement('canvas'); cv.width = 66; cv.height = 78; b.appendChild(cv);
        b.insertAdjacentHTML('beforeend', `<span>${E.label}</span><small>${i + 1}</small>`);
        b.onmousedown = (ev) => { ev.stopPropagation(); ui.closeScreen(); game.startEmote(E.id); };
        const me = { E, cv, t: E.still };
        b.onmouseenter = () => { mid.textContent = E.label; hot = me; me.t = 0.2; };
        b.onmouseleave = () => { if (hot === me) hot = null; };
        w.appendChild(b); paint(me, E.still); return me;
      });
      const iv = setInterval(() => { if (!w.isConnected) { clearInterval(iv); return; } if (hot) { hot.t += 0.066; if (hot.t > hot.E.dur - 0.25) hot.t = 0.2; paint(hot, hot.t); } }, 66);
      void all;
      const hint = document.createElement('div'); hint.className = 'ewHint'; hint.textContent = 'Click one, or press 1 to 8'; root.appendChild(hint);
    });
  };
  addEventListener('keydown', (e) => {
    if (ui.screen !== 'emotes') return;
    const m = /^Digit([1-8])$/.exec(e.code);
    if (m) { e.preventDefault(); ui.closeScreen(); game.startEmote(EMOTES[+m[1] - 1].id); }
    else if (e.code === game.input.binds.emote && !e.repeat) { e.preventDefault(); ui.closeScreen(); }
  });

  const prev = game.extUpdate;
  game.extUpdate = (dt) => {
    prev(dt);
    const e = game.emote, p = game.player; if (!e) return;
    emoteTick(game, p, e, dt);
    const moving = ['forward', 'back', 'left', 'right', 'jump'].some(k => game.input.down.has(game.input.binds[k]));
    if (e.t > e.dur || !free(p) || (moving && e.t > 0.25) || p.swing > 0 || p.hurtTime > 0 || Math.hypot(p.x - e.x, p.z - e.z) > 0.8) game.stopEmote();
  };
}
