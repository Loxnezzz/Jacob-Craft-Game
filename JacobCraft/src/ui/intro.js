// The story picture show: five small scenes painted on a low-resolution canvas with the words typed out below. It plays
// by itself while the very first world is being built, and any time from the Story page of the journal.
import { currentLook } from '../game/playerModel.js';
import { paintHuman } from '../gfx/human.js';

const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
const W = 320, H = 180; // painted at this size, shown with hard pixels
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const clamp1 = (v) => Math.max(0, Math.min(1, v));
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255].join(','); };

function sky(g, a, b, c) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(0.6, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, W, H); }
function stars(g, t, n, a = 1) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,240,${(0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1 + hash(i + 9) * 3) + i))) * a})`; g.fillRect(Math.floor(hash(i) * W), Math.floor(hash(i + 50) * H * 0.7), hash(i + 3) > 0.9 ? 2 : 1, 1); }
}
function glow(g, x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
// blocky hills: columns of 4 pixels
function hills(g, seed, base, amp, col, top, off = 0) {
  for (let x = 0; x < W + 4; x += 4) {
    const q = x + off, h = base + Math.round((Math.sin(q * 0.021 + seed) * 0.6 + Math.sin(q * 0.057 + seed * 2.3) * 0.3 + Math.sin(q * 0.11 + seed * 5.1) * 0.1) * amp / 4) * 4;
    g.fillStyle = col; g.fillRect(x, H - h, 4, h);
    if (top) { g.fillStyle = top; g.fillRect(x, H - h, 4, 4); }
  }
}
// the Worldheart, a cut gem with a beat; crack dims and splits it
function heart(g, x, y, s, t, crack = 0) {
  const beat = 1 + Math.max(0, Math.sin(t * 2.4)) * 0.08 * (1 - crack), S = 14 * s * beat, k = 1 - crack * 0.6;
  glow(g, x, y, 46 * s * beat, '255,120,150', 0.55 * (1 - crack * 0.8));
  const face = (pts, r, gr, b) => { g.fillStyle = `rgb(${r * k | 0},${gr * k | 0},${b * k | 0})`; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](x + p[0] * S, y + p[1] * S)); g.fill(); };
  face([[0, -1.1], [0.9, -0.2], [0, 1.2], [-0.9, -0.2]], 200, 40, 80); face([[0, -1.1], [0.9, -0.2], [0, -0.1]], 255, 110, 150);
  face([[0, -1.1], [-0.9, -0.2], [0, -0.1]], 235, 70, 110); face([[-0.9, -0.2], [0, -0.1], [0, 1.2]], 150, 24, 60);
  if (crack > 0.3) { g.strokeStyle = '#1a0a10'; g.beginPath(); g.moveTo(x - 2, y - S); g.lineTo(x + 3, y - 3); g.lineTo(x - 2, y + 4); g.lineTo(x + 1, y + S); g.stroke(); }
}
// the five beasts as shadows with lit eyes: blocks of [x, y, w, h]
const BEASTS = [
  ['The Mammoth', '#9ad8ff', [[0, 6, 16, 9], [2, 15, 3, 6], [11, 15, 3, 6], [-5, 4, 7, 8], [-7, 10, 3, 9], [-9, 17, 4, 2], [3, 3, 10, 3]], -3, 7],
  ['The Warden', '#7ae07a', [[3, 6, 8, 14], [0, 0, 14, 7], [-3, 2, 4, 3], [13, 1, 4, 3], [1, 20, 4, 3], [9, 20, 4, 3], [-2, 9, 5, 2], [11, 9, 5, 2]], 5, 4],
  ['The Titan', '#ffd060', [[3, 0, 8, 7], [1, 7, 12, 10], [-2, 7, 3, 10], [13, 7, 3, 10], [3, 17, 3, 7], [8, 17, 3, 7]], 5, 3],
  ['The Wyrm', '#c8f0ff', [[0, 0, 6, 4], [5, 2, 5, 4], [9, 5, 5, 4], [12, 9, 5, 4], [10, 13, 5, 4], [5, 15, 5, 4], [1, 17, 4, 3], [-3, 1, 4, 2]], 1, 1],
  ['The Behemoth', '#ff7040', [[0, 4, 18, 12], [2, 0, 6, 5], [11, 1, 5, 4], [1, 16, 4, 6], [13, 16, 4, 6], [-4, 7, 5, 6]], -2, 9],
];

const SCENES = [
  { dur: 9, root: 220, lines: ['Long ago, before the first village and the first fire,', 'the world was held together by five old hearts.'], draw(g, t) {
    sky(g, '#05040f', '#120a2a', '#22123a'); stars(g, t, 90); heart(g, W / 2, 70, 1.3, t);
    BEASTS.forEach((b, i) => { const a = t * 0.5 + i / 5 * Math.PI * 2, x = W / 2 + Math.cos(a) * 48, y = 70 + Math.sin(a) * 18; glow(g, x, y, 10, rgb(b[1]), 0.8); g.fillStyle = b[1]; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); });
    hills(g, 1.3, 26, 14, '#0c0818', '#1a1030', t * 2);
  } },
  { dur: 10, root: 196, lines: ['Five great beasts guarded them,', 'but their sleep grew restless and their hearts grew heavy.'], draw(g, t) {
    sky(g, '#0a1030', '#2a2050', '#5a3050'); stars(g, t, 60, 0.6); hills(g, 4.1, 84, 18, '#151530', '#20204a');
    BEASTS.forEach(([name, col, boxes, ex, ey], i) => {
      const x = 18 + i * 60, y = 50 + (i % 2) * 6, lit = clamp1((t - 0.6 - i) * 1.5);
      if (lit) glow(g, x + 14, y + 20, 40, rgb(col), 0.35 * lit);
      g.fillStyle = '#05060a'; for (const b of boxes) g.fillRect(x + b[0] * 2, y + b[1] * 2, b[2] * 2, b[3] * 2);
      if (!lit) return;
      g.globalAlpha = lit; g.fillStyle = '#fff'; if (Math.sin(t * 3 + x) > -0.95) { g.fillRect(x + ex * 2, y + ey * 2, 2, 2); g.fillRect(x + ex * 2 + 5, y + ey * 2, 2, 2); }
      g.fillStyle = col; g.font = '8px monospace'; g.textAlign = 'center'; g.fillText(name, x + 14, 116); g.globalAlpha = 1;
    });
    hills(g, 2.2, 24, 8, '#08081a', null, t * 3);
  } },
  { dur: 9, root: 174.6, lines: ['The Worldheart dimmed.', 'And monsters crept up out of the caves.'], draw(g, t) {
    sky(g, '#120406', '#2a0a10', '#3a1010'); heart(g, W / 2, 46, 0.9, t, clamp1(t / 4)); hills(g, 7.7, 64, 16, '#0a0406', '#160a0c');
    for (let i = 0; i < 14; i++) { // eyes opening in the dark
      const open = clamp1(t - 1 - hash(i) * 6); if (!open || Math.sin(t * 2 + i * 3) < -0.9) continue;
      const x = Math.round(10 + hash(i + 20) * 300), y = Math.round(112 + hash(i + 40) * 36);
      g.globalAlpha = open; g.fillStyle = i % 4 === 0 ? '#d070ff' : i % 3 === 0 ? '#9aff4a' : '#ff3030'; g.fillRect(x, y, 2, 1); g.fillRect(x + 5, y, 2, 1); g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(255,90,40,0.6)'; for (let i = 0; i < 40; i++) g.fillRect(Math.round(hash(i) * W + Math.sin(t + i) * 3), Math.round(H - (hash(i + 7) * H + t * (4 + hash(i + 13) * 10)) % H), 1, 1);
  } },
  { dur: 10, root: 261.6, lines: ['Then somebody washed up on the shore with two empty hands', 'and a very stubborn heart. That was you.'], draw(g, t, hero) {
    const k = clamp1(t / 6), sun = 150 - k * 70;
    sky(g, k > 0.5 ? '#4a7ad0' : '#3a4a8a', '#e89a6a', '#ffd890'); glow(g, 240, sun, 60, '255,220,140', 0.8); g.fillStyle = '#fff2c0'; g.fillRect(232, Math.round(sun) - 8, 16, 16);
    hills(g, 3.3, 70, 20, '#3a6a3a', '#5aa04a'); hills(g, 9.1, 48, 8, '#c8b47a', '#e8d49a');
    g.drawImage(hero, Math.round(70 + clamp1(t / 5) * 30), H - 92, 32, 48);
    g.fillStyle = '#2a6aa8'; g.fillRect(0, H - 34, W, 34); g.fillStyle = '#6aa8e0'; for (let x = 0; x < W; x += 8) g.fillRect((x + Math.round(t * 6)) % W, H - 34 + x / 8 % 3, 5, 1);
    g.fillStyle = '#f0f0f0'; for (let i = 0; i < 3; i++) { const x = Math.round((40 + i * 70 + t * 12) % W), y = Math.round(30 + i * 9 + Math.sin(t * 3 + i) * 2); g.fillRect(x, y, 2, 1); g.fillRect(x + 3, y, 2, 1); g.fillRect(x + 2, y + 1, 1, 1); }
  } },
  { dur: 8, root: 293.7, lines: ['There is always another hill.', 'Press J in the game to open your journal.'], draw(g, t) {
    sky(g, '#7ab0f0', '#a8d0f8', '#e8f0ff'); glow(g, W / 2, 60, 90, '255,255,255', 0.6);
    hills(g, 1.1, 96, 26, '#7a9ac0', '#8aaacc', t * 2); hills(g, 5.5, 64, 18, '#4a8a3a', '#6ab04a', t * 5); hills(g, 8.2, 40, 8, '#3a6a2a', '#5a9a3a', t * 11);
  } },
];

// returns { done, ready(), close() }: done is a promise; ready() turns Skip into Play (the world is waiting)
export function playIntro(app) {
  const root = el('div', '', document.body); root.id = 'intro';
  const cv = el('canvas', '', root); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const text = el('div', 'itext', root); el('div', 'ihint', root, 'Click or press Space for the next page');
  const skip = el('button', 'iskip', root, 'Skip ▸▸');
  const hero = el('canvas'); hero.width = 64; hero.height = 96;
  paintHuman(hero, currentLook(app.settings), [null, null, null, null], { yaw: -0.5, lookX: 0.3, span: 36 });
  let si = 0, st = 0, last = performance.now(), over = null, timer = 0;
  const done = new Promise(r => { over = r; });
  const show = () => {
    const S = SCENES[si]; st = 0; text.innerHTML = ''; for (const l of S.lines) el('div', '', text).full = l;
    try { [1, 1.26, 1.5].forEach((f, i) => app.audio.tone({ f: S.root * f, dur: 3.2, gain: 0.035, wave: 'triangle', attack: 0.6, delay: i * 0.08, dest: app.audio.mus })); } catch { /* no sound yet */ }
  };
  const close = () => {
    if (!over) return;
    clearInterval(timer); removeEventListener('keydown', key, true); root.classList.add('out'); setTimeout(() => root.remove(), 500);
    over(); over = null;
  };
  const next = () => { if (++si >= SCENES.length) close(); else show(); };
  const key = (e) => { e.stopPropagation(); if (e.repeat) return; if (e.code === 'Escape') close(); else if (e.code === 'Space' || e.code === 'Enter') next(); else return; e.preventDefault(); };
  addEventListener('keydown', key, true);
  root.addEventListener('mousedown', (e) => { e.stopPropagation(); if (e.target !== skip) next(); });
  skip.onclick = close;
  const frame = () => {
    const now = performance.now(), S = SCENES[si]; st += Math.min(0.1, (now - last) / 1000); last = now;
    if (st > S.dur) { next(); return; }
    S.draw(g, st, hero);
    const f = clamp1(Math.min(st, S.dur - st) / 0.7); if (f < 1) { g.fillStyle = `rgba(0,0,0,${1 - f})`; g.fillRect(0, 0, W, H); }
    let at = st - 0.4; // type the words out
    for (const d of text.children) { const n = Math.max(0, Math.min(d.full.length, Math.floor(at * 38))); if (d.textContent.length !== n) d.textContent = d.full.slice(0, n); at -= d.full.length / 38 + 0.25; }
  };
  show(); timer = setInterval(frame, 40);
  return { done, close, ready() { skip.textContent = 'Play ▸'; skip.classList.add('go'); } };
}
