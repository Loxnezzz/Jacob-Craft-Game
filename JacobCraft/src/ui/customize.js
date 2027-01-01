// The character customizer: a big live preview you can spin, and tabs of choices. Every change shows at once and is kept
// when you press Done; Cancel puts the old character back.
import { el } from './ui.js';
import { paintHuman, normalizeLook } from '../gfx/human.js';
import { OPTIONS, PRESETS, SKIN_TONES, HAIR_COLORS, EYE_COLORS, CLOTH_COLORS, randomLook, skinData, skinLayout, faceRect, readPaint, writePaint } from '../gfx/skin.js';
import { studyPicture, skinFromPicture, openPicture } from '../gfx/photoSkin.js';

// tab: [name, rows]; a row is [kind, key, label, choices]
const C = (key, label) => ['choice', key, label, OPTIONS[key]], P = (key, label, colors, same) => ['color', key, label, colors, same];
const TABS = [
  ['Skins', [['presets']]],
  ['Body', [P('skin', 'Skin', SKIN_TONES), C('height', 'Height'), ['choice', 'slim', 'Arms', [[false, 'Classic'], [true, 'Slim']]], C('stance', 'How you stand'), C('ears', 'Ears')]],
  ['Face', [C('eyeStyle', 'Eyes'), P('eyes', 'Eye colour', EYE_COLORS), P('eyes2', 'Other eye', EYE_COLORS, 'Same'), C('brows', 'Eyebrows'), C('nose', 'Nose'), C('mouth', 'Mouth'), C('beard', 'Beard'), P('beardColor', 'Beard colour', HAIR_COLORS, 'Same as hair'), C('marks', 'Face paint and marks')]],
  ['Hair', [C('hair', 'Hairstyle'), P('hairColor', 'Hair colour', HAIR_COLORS), C('dye', 'Hair dye'), P('hairColor2', 'Dye colour', HAIR_COLORS)]],
  ['Clothes', [['outfits'], C('top', 'Top'), P('topColor', 'Main colour', CLOTH_COLORS), P('topColor2', 'Second colour', CLOTH_COLORS), C('pattern', 'Pattern'), C('sleeves', 'Sleeves'), C('emblem', 'Picture on it'), ['letter']]],
  ['Legs & Shoes', [C('legs', 'Bottoms'), P('legColor', 'Bottoms colour', CLOTH_COLORS), C('shoeStyle', 'Shoes'), P('shoes', 'Shoe colour', CLOTH_COLORS)]],
  ['Hats', [C('hat', 'Hat'), P('hatColor', 'Hat colour', CLOTH_COLORS), C('glasses', 'Glasses'), P('glassesColor', 'Glasses colour', CLOTH_COLORS)]],
  ['Extras', [C('back', 'On your back'), P('backColor', 'Back colour', CLOTH_COLORS), C('neck', 'Round your neck'), P('neckColor', 'Neck colour', CLOTH_COLORS), C('hands', 'Hands'), P('handColor', 'Hand colour', CLOTH_COLORS), C('waist', 'Belt'), P('waistColor', 'Belt colour', CLOTH_COLORS)]],
  ['Paint', [['paint']]],
  ['Minecraft Skin', [['file']]],
];
const FILE_TAB = TABS.length - 1, FLAT_TABS = [2, 3, 4, 5];
const GROUPS = ['All', 'Everyday', 'Heroes', 'Jobs', 'Animals', 'Fantasy'];
const CLOTHES = ['top', 'topColor', 'topColor2', 'pattern', 'sleeves', 'emblem', 'legs', 'legColor', 'shoes', 'shoeStyle', 'neck', 'neckColor', 'hands', 'handColor', 'waist', 'waistColor'];
const OUTFITS = ['Skater', 'Skate park', 'Bookworm', 'Beach day', 'Pop star', 'Karate', 'Knight', 'Astronaut', 'Musician', 'Scientist', 'Builder', 'Footballer', 'Elf ranger', 'Royal ruler', 'Agent', 'Farmer'];
// how each choice is photographed for its button: where to look, and what to take off so it can be seen
const FACE = [{ midY: 27.7, span: 11, yaw: 0.22, pitch: 0 }, { hat: 'none', glasses: 'none' }], CHEST = [{ midY: 18.2, span: 18, yaw: 0.35 }, { back: 'none', neck: 'none', waist: 'auto' }], ALL = [{ midY: 17.5, span: 43, yaw: 0.4 }, {}];
const MOUTH = { hat: 'none', glasses: 'none', marks: 'none', neck: 'none' };
const SHOTS = {
  height: ALL, stance: ALL, slim: [{ midY: 18, span: 24, yaw: 0.3 }, { back: 'none' }], ears: [{ midY: 28, span: 15, yaw: 0.5 }, { hat: 'none' }],
  eyeStyle: FACE, brows: FACE, nose: [{ midY: 27.5, span: 12, yaw: 0.5, pitch: 0 }, MOUTH], mouth: [FACE[0], MOUTH], beard: [{ midY: 26, span: 15, yaw: 0.35, pitch: 0 }, MOUTH], marks: FACE,
  hair: [{ midY: 28.4, span: 21, yaw: 0.55 }, { hat: 'none', back: 'none' }], dye: [{ midY: 28, span: 19, yaw: 0.55 }, { hat: 'none', back: 'none' }], hat: [{ midY: 31.5, span: 24, yaw: 0.45 }, { back: 'none' }], glasses: [{ midY: 28, span: 12, yaw: 0.25, pitch: 0 }, { hat: 'none' }],
  top: [{ midY: 17, span: 21, yaw: 0.35 }, { back: 'none', neck: 'none', hands: 'none' }], pattern: CHEST, sleeves: CHEST, emblem: [{ midY: 19, span: 13, yaw: 0.15 }, CHEST[1]], legs: [{ midY: 7, span: 17, yaw: 0.45 }, {}], shoeStyle: [{ midY: 3.6, span: 11, yaw: 0.5 }, {}],
  neck: [{ midY: 19.5, span: 15, yaw: 0.25 }, { back: 'none' }], hands: [{ midY: 15.5, span: 18, yaw: 0.3 }, { back: 'none' }], waist: [{ midY: 12.5, span: 14, yaw: 0.4 }, { back: 'none' }], back: [{ midY: 20, span: 40, yaw: 2.55 }, {}],
};
const PAINT_PARTS = [['head', 'Head', 'head', 'hat'], ['body', 'Body', 'body', 'jacket'], ['armR', 'Right Arm', 'armR', 'sleeveR'], ['armL', 'Left Arm', 'armL', 'sleeveL'], ['legR', 'Right Leg', 'legR', 'pantR'], ['legL', 'Left Leg', 'legL', 'pantL']];

const MAX_SKINS = 16;
// file: a picture that was dropped on the title screen, worn straight away
// first: the very first time the game is opened, when everybody sets up their player
export function openCustomizer(menus, back, file = null, first = false) {
  const app = menus.app, S = app.settings, before = S.look, beforeName = S.playerName, beforeSkins = S.mySkins, beforeLooks = S.myLooks;
  S.myLooks = (Array.isArray(S.myLooks) ? S.myLooks : []).filter(q => q && typeof q === 'object').slice(0, MAX_SKINS);
  S.mySkins = (Array.isArray(S.mySkins) ? S.mySkins : []).filter(q => q && normalizeLook({ file: q.url }).file).slice(0, MAX_SKINS);
  let fit = null;                                                                                         // the picture being lined up, and the skin made from it
  let look = normalizeLook(S.look), tab = menus._lookTab || 0, spin = 0.45, auto = true, tilt = -0.08, walk = false;
  const m = menus.base(false), d = el('div', 'dialog wide custom', m);
  el('h2', '', d, first ? 'Make Your Character' : 'Your Character');
  if (first) { d.classList.add('first'); el('p', 'czHello', d, 'Welcome! Pick a ready-made look or build your own. You can change it any time.'); }
  const cols = el('div', 'cz', d), left = el('div', 'czLeft', cols), right = el('div', 'czRight', cols);
  const stage = el('div', 'czStage', left), cv = el('canvas', '', stage); cv.width = 230; cv.height = 320;
  el('span', 'czHint', stage, 'drag to turn');
  const nameRow = el('label', 'czName', left, first ? 'Nickname' : 'Name'), name = el('input', '', nameRow);
  name.type = 'text'; name.maxLength = 16; name.value = first ? '' : S.playerName || 'Jacob'; name.placeholder = first ? 'Type a nickname' : 'Jacob';
  name.addEventListener('focus', () => { app.input.textFocus = true; }); name.addEventListener('blur', () => { app.input.textFocus = false; });
  name.addEventListener('keydown', (e) => e.stopPropagation());
  const quick = el('div', 'czQuick', left);
  const button = (parent, label, fn, cls = 'btn small') => { const b = el('button', cls, parent, label); b.onclick = () => { app.audio.play('click'); fn(b); }; return b; };
  button(quick, 'Surprise Me', () => { look = normalizeLook({}); set(randomLook()); });
  const undo = button(quick, 'Undo', () => { if (!past.length) return; look = past.pop(); lastKey = null; refresh(); });
  button(quick, 'Walk', (b) => { walk = !walk; b.textContent = walk ? 'Stand' : 'Walk'; });
  button(quick, 'Save Look', () => {
    const k = JSON.stringify(look);
    if (!S.myLooks.some(q => JSON.stringify(normalizeLook(q)) === k)) S.myLooks = [look, ...S.myLooks].slice(0, MAX_SKINS);
    if (tab === 0) show(0); note.textContent = 'Saved! You can find it under Skins.';
  });

  const tabs = el('div', 'tabs', d); d.insertBefore(tabs, cols);
  const body = el('div', 'czBody', right), foot = el('div', 'czFoot', right), note = el('p', 'czNote', foot);
  const mixer = button(foot, 'Mix This Page', () => { const q = randomLook(), o = {}; for (const [, key] of TABS[tab][1]) if (key) o[key] = q[key]; if (tab === 4) o.letter = look.letter; set(o); });
  // ---- changes: each one can be undone; dragging through a colour counts as one
  const past = []; let lastKey = null, lastAt = 0;
  function set(patch) {
    const key = Object.keys(patch).join(), now = performance.now();
    if (key !== lastKey || !key || now - lastAt > 700) { past.push(look); if (past.length > 60) past.shift(); }
    lastKey = key; lastAt = now;
    look = normalizeLook(Object.assign({}, look, patch)); refresh();
  }
  function refresh() { S.look = look; undo.disabled = !past.length; body.querySelectorAll('[data-k]').forEach(mark); for (const p of pics) p.dirty = true; if (onLook) onLook(); }
  // ---- little pictures on the buttons, drawn a few at a time and only while they can be seen
  let pics = [], onLook = null;
  const seen = new IntersectionObserver((es) => { for (const q of es) { const p = pics.find(r => r.c === q.target); if (p) p.seen = q.isIntersecting; } }, { root: body, rootMargin: '60px' });
  const picture = (parent, w, h, lookFor, view) => { const c = el('canvas', '', parent); c.width = w; c.height = h; pics.push({ c, lookFor, view, dirty: true, seen: false }); seen.observe(c); return c; };
  const drawPics = () => {
    const t0 = performance.now();
    for (const p of pics) { if (!p.dirty || !p.seen) continue; p.dirty = false; const q = p.lookFor(); if (!p.key || p.key !== JSON.stringify(q)) { p.key = JSON.stringify(q); paintHuman(p.c, q, [], Object.assign({ ss: 2 }, p.view)); } if (performance.now() - t0 > 7) return; }
  };
  const mark = (b) => { const v = look[b.dataset.k]; b.classList.toggle('on', String(v) === b.dataset.v); if (b.type === 'color') { if (v) b.value = v; b.parentElement.classList.toggle('on', ![...b.closest('.czRow').querySelectorAll('button')].some(q => q.dataset.v === v)); } };

  const rows = {
    choice(key, label, list) {
      const r = el('div', 'czRow', body); el('b', '', r, label);
      const g = el('div', 'czPics', r), [view, off] = SHOTS[key];
      for (const [v, t] of list) {
        const b = button(g, '', () => set({ [key]: v }), 'czPic'); b.dataset.k = key; b.dataset.v = String(v);
        const turn = key === 'hands' && v === 'watch' ? { yaw: -0.7 } : key === 'hands' && v === 'robot' ? { yaw: 0.7 } : {};
        picture(b, 60, 60, () => normalizeLook(Object.assign({}, look, off, { [key]: v })), Object.assign({}, view, turn)); el('span', '', b, t);
      }
    },
    letter() {
      const r = el('div', 'czRow', body); el('b', '', r, 'Your letter');
      const g = el('div', 'czChips', r);
      for (const v of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') { const b = button(g, v, () => set({ emblem: 'letter', letter: v }), 'czChip one'); b.dataset.k = 'letter'; b.dataset.v = v; }
    },
    outfits() {
      const r = el('div', 'czRow', body); el('b', '', r, 'Ready-made outfits');
      const g = el('div', 'czPics', r);
      for (const n of OUTFITS) {
        const p = PRESETS.find(q => q[0] === n); if (!p) continue;
        const full = normalizeLook(p[1]), o = {}; for (const k of CLOTHES) o[k] = full[k];
        const b = button(g, '', () => set(o), 'czPic'); b.setAttribute('aria-label', n + ' outfit');
        picture(b, 60, 78, () => normalizeLook(Object.assign({}, look, o, { back: 'none' })), { midY: 13, span: 31, yaw: 0.4 });
      }
    },
    // ---- paint straight onto the skin, pixel by pixel
    paint() {
      const Q = menus._czPaint || (menus._czPaint = { part: 'head', over: false, tool: 'brush', color: '#d83030', mirror: true });
      const bar = el('div', 'czTools', body), cvs = el('canvas', 'czPaint', body), opts = [];
      const group = (key, list, g = el('div', 'czChips', bar)) => { for (const [v, t] of list) { const b = button(g, t, () => { Q[key] = v; sync(); }, 'czChip'); opts.push([b, key, v]); } return g; };
      const pg = group('part', PAINT_PARTS.map(q => [q[0], q[1]])); el('i', 'czGap', pg);
      group('over', [[false, 'Skin'], [true, 'Top Layer']], pg);
      const tg = group('tool', [['brush', 'Brush'], ['fill', 'Fill Side'], ['pick', 'Pick Colour'], ['erase', 'Erase Paint']]);
      const mb = button(tg, 'Mirror', () => { Q.mirror = !Q.mirror; sync(); }, 'czChip');
      const sw = el('div', 'czChips', bar), dots = [];
      for (const v of ['#ffffff', '#111114', ...CLOTH_COLORS.slice(0, 12), ...CLOTH_COLORS.slice(13), SKIN_TONES[1], SKIN_TONES[4], SKIN_TONES[6]]) { const b = button(sw, '', () => { Q.color = v; if (Q.tool === 'erase' || Q.tool === 'pick') Q.tool = 'brush'; sync(); }, 'czSwatch'); b.style.background = v; b.setAttribute('aria-label', 'Paint ' + v); dots.push([b, v]); }
      const any = el('label', 'czSwatch any', sw), inp = el('input', '', any); any.title = 'Any colour'; inp.type = 'color'; inp.setAttribute('aria-label', 'Any paint colour'); inp.oninput = () => { Q.color = inp.value; if (Q.tool === 'erase' || Q.tool === 'pick') Q.tool = 'brush'; sync(); };
      const x = cvs.getContext('2d'); let cells = [], U = 14, hover = null;
      const names = { right: 'Right', front: 'Front', left: 'Left', back: 'Back', top: 'Top', bottom: 'Under' };
      const layer = () => { const q = PAINT_PARTS.find(p => p[0] === Q.part); return Q.over ? q[3] : q[2]; };
      const lay = () => {
        const L = skinLayout(look.slim)[layer()], [, , w, h, dp] = L; U = Math.min(20, Math.floor(470 / (2 * w + 2 * dp)), Math.floor(250 / (h + dp)));
        cells = []; let X = 0; for (const f of ['right', 'front', 'left', 'back']) { const [u, v, a, b] = faceRect(L, f); cells.push({ f, u, v, a, b, x: X, y: 20 }); X += a * U + 10; }
        const Y = 20 + h * U + 24; let X2 = cells[1].x; for (const f of ['top', 'bottom']) { const [u, v, a, b] = faceRect(L, f); cells.push({ f, u, v, a, b, x: X2, y: Y }); X2 += a * U + 10; }
        cvs.width = X - 10 + 2; cvs.height = Y + dp * U + 2;
      };
      const draw = () => {
        const data = skinData(look); x.clearRect(0, 0, cvs.width, cvs.height); x.font = '17px VT323, monospace'; x.textAlign = 'center';
        for (const c of cells) {
          x.fillStyle = '#cfd4e0'; x.fillText(names[c.f], c.x + c.a * U / 2, c.y - 5);
          for (let j = 0; j < c.b; j++) for (let i = 0; i < c.a; i++) {
            const k = ((c.v + j) * 64 + c.u + i) * 4, px = c.x + i * U, py = c.y + j * U;
            if (data[k + 3]) { x.fillStyle = `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`; x.fillRect(px, py, U, U); } else { x.fillStyle = '#2c303b'; x.fillRect(px, py, U, U); x.fillStyle = '#3a3f4c'; x.fillRect(px, py, U / 2, U / 2); x.fillRect(px + U / 2, py + U / 2, U / 2, U / 2); }
            x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 1; x.strokeRect(px + 0.5, py + 0.5, U, U);
          }
          if (hover && hover.c.f === c.f) { x.strokeStyle = '#ffe070'; x.lineWidth = 2; x.strokeRect(c.x + hover.i * U + 1, c.y + hover.j * U + 1, U - 2, U - 2); }
        }
      };
      const spot = (e) => { const r = cvs.getBoundingClientRect(), X = (e.clientX - r.left) * cvs.width / r.width, Y = (e.clientY - r.top) * cvs.height / r.height; for (const c of cells) { const i = Math.floor((X - c.x) / U), j = Math.floor((Y - c.y) / U); if (i >= 0 && j >= 0 && i < c.a && j < c.b) return { c, i, j }; } return null; };
      const other = (n) => (/R$/.test(n) ? n.slice(0, -1) + 'L' : /L$/.test(n) ? n.slice(0, -1) + 'R' : n), flipF = { left: 'right', right: 'left' };
      let map = null;
      const dab = (s) => {
        const c = Q.tool === 'erase' ? null : [1, 3, 5].map(k => parseInt(Q.color.slice(k, k + 2), 16)), L = skinLayout(look.slim), put = (at) => { if (c) map.set(at, c); else map.delete(at); };
        const list = Q.tool === 'fill' ? Array.from({ length: s.c.a * s.c.b }, (_, k) => [k % s.c.a, Math.floor(k / s.c.a)]) : [[s.i, s.j]];
        for (const [i, j] of list) { put((s.c.v + j) * 64 + s.c.u + i); if (Q.mirror) { const [u, v] = faceRect(L[other(layer())], flipF[s.c.f] || s.c.f); put((v + j) * 64 + u + s.c.a - 1 - i); } }
        look = normalizeLook(Object.assign({}, look, { paint: writePaint(map) })); refresh();
      };
      cvs.addEventListener('pointerdown', (e) => {
        const s = spot(e); if (!s) return; e.preventDefault();
        if (Q.tool === 'pick') { const q = skinData(look), k = ((s.c.v + s.j) * 64 + s.c.u + s.i) * 4; if (q[k + 3]) { Q.color = '#' + [0, 1, 2].map(n => q[k + n].toString(16).padStart(2, '0')).join(''); Q.tool = 'brush'; sync(); } return; }
        past.push(look); lastKey = null; map = readPaint(look.paint); cvs.setPointerCapture(e.pointerId); dab(s);
      });
      cvs.addEventListener('pointermove', (e) => { const s = spot(e), was = hover; hover = s; if (map && s && Q.tool !== 'fill' && !(was && was.c === s.c && was.i === s.i && was.j === s.j)) dab(s); else draw(); });
      const stop = () => { map = null; }; cvs.addEventListener('pointerup', stop); cvs.addEventListener('pointercancel', stop); cvs.addEventListener('pointerleave', () => { hover = null; draw(); });
      const row = el('div', 'czChips', body); button(row, 'Wipe All Paint Off', () => set({ paint: null }), 'btn small');
      const sync = () => { for (const [b, k, v] of opts) b.classList.toggle('on', Q[k] === v); mb.classList.toggle('on', Q.mirror); for (const [b, v] of dots) b.classList.toggle('on', v === Q.color); any.classList.toggle('on', !dots.some(q => q[1] === Q.color)); inp.value = Q.color; hover = null; lay(); draw(); };
      onLook = draw; sync(); if (document.fonts) document.fonts.ready.then(() => { if (cvs.isConnected) draw(); });
      note.textContent = 'Click or drag to paint. Your paint stays on top when you change clothes.';
    },
    color(key, label, list, same) {
      const r = el('div', 'czRow', body); el('b', '', r, label);
      const g = el('div', 'czChips', r);
      if (same) { const b = button(g, same, () => set({ [key]: null }), 'czChip'); b.dataset.k = key; b.dataset.v = 'null'; }
      for (const v of list) { const b = button(g, '', () => set({ [key]: v }), 'czSwatch'); b.style.background = v; b.dataset.k = key; b.dataset.v = v; b.title = v; b.setAttribute('aria-label', label + ' ' + v); }
      const w = el('label', 'czSwatch any', g); w.title = 'Any colour';
      const inp = el('input', '', w); inp.type = 'color'; inp.dataset.k = key; inp.setAttribute('aria-label', label + ': any colour');
      inp.oninput = () => set({ [key]: inp.value });
    },
    presets() {
      const gr = menus._czGroup || 'All', bar = el('div', 'czChips', body);
      for (const n of GROUPS) button(bar, n, () => { menus._czGroup = n; show(0); }, 'czChip' + (n === gr ? ' on' : ''));
      const g = el('div', 'czPresets', body);
      const add = (label, q, gone) => {
        const cell = el('div', 'czCell', g), b = button(cell, '', () => { past.push(look); look = normalizeLook(q); lastKey = null; refresh(); }, 'czPreset'); b.setAttribute('aria-label', label);
        const n = normalizeLook(q), p = picture(b, 76, 104, () => n, { yaw: 0.45, midY: 18, span: 42 });
        if (n.file) setTimeout(() => { const r = pics.find(z => z.c === p); if (r) { r.key = null; r.dirty = true; } }, 150);   // skin files take a moment to open
        if (gone) { const x = button(cell, '×', gone, 'czGone'); x.title = 'Remove this skin'; x.setAttribute('aria-label', 'Remove this skin'); }
      };
      const plus = button(g, '<b>+</b><span>Add a Minecraft skin</span>', () => show(FILE_TAB), 'czPreset czAdd'); plus.type = 'button';
      for (const q of S.mySkins) add('Your skin', wearing(q), () => { S.mySkins = S.mySkins.filter(p => p !== q); if (look.file === q.url) set({ file: null }); show(0); });
      for (const q of S.myLooks) add('Your saved look', q, () => { S.myLooks = S.myLooks.filter(p => p !== q); show(0); });
      for (const [label, q, kind] of PRESETS) if (gr === 'All' || gr === kind) add(label, q);
    },
    file() {
      const z = el('div', 'czDrop' + (fit ? ' small' : ''), body);
      el('b', '', z, fit ? 'Drop another picture here' : 'Drop your Minecraft skin here');
      if (!fit) el('p', '', z, 'A <u>skin file</u> (the flat 64×64 picture) is copied exactly. A <u>normal picture</u> of your skin works too: the game copies the front, then fills in the back and sides.');
      const r = el('div', 'btns', z), pick = el('input', '', z); pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true;
      button(r, 'Choose a Picture', () => pick.click());
      if (look.file) button(r, 'Take Skin Off', () => { fit = null; set({ file: null }); show(tab); note.textContent = 'Back to your own design.'; });
      pick.onchange = () => { const f = pick.files && pick.files[0]; pick.value = ''; if (f) take(f); };
      if (fit) fitter(body);
    },
  };
  const wearing = (q) => ({ file: q.url, slim: !!q.slim });
  // keep a skin in the player's own list, in place of an earlier try at the same picture
  function keep(q) {
    const e = { url: q.url, slim: !!q.slim }, old = fit && fit.kept ? S.mySkins.indexOf(fit.kept) : -1;
    if (old >= 0) S.mySkins = S.mySkins.map((p, i) => (i === old ? e : p)); else S.mySkins = [e, ...S.mySkins.filter(p => p.url !== e.url)].slice(0, MAX_SKINS);
    if (fit) fit.kept = e;
    look = normalizeLook(wearing(e)); set({});
  }
  async function take(f) {
    note.textContent = 'Reading the picture…';
    try {
      const pic = studyPicture(await openPicture(f)); fit = null;
      if (!cv.isConnected) return;
      if (pic.sheet) { keep({ url: pic.sheet.url, slim: pic.sheet.slim }); show(FILE_TAB); note.textContent = look.file ? 'Your skin is on! It is saved under Skins. Hats and back items still work on top of it.' : 'That skin is too big to save.'; return; }
      fit = { pic, box: Object.assign({}, pic.box), slim: pic.slim, face: pic.face, kept: null };
      show(FILE_TAB); convert();
    } catch (e) { note.textContent = e.message; }
  }
  function convert() {
    try { keep(skinFromPicture(fit.pic, fit.box, { slim: fit.slim, face: fit.face, look: before })); note.textContent = 'If it looks wrong, drag the outline until it fits your character.'; } catch (e) { note.textContent = e.message; }
  }
  // the picture with an outline of the body to line up: drag it to move, drag a corner to stretch it
  function fitter(parent) {
    const { pic } = fit, k = Math.min(1, 300 / pic.h, 330 / pic.w), W = Math.round(pic.w * k), H = Math.round(pic.h * k);
    const wrap = el('div', 'czFit', parent), c = el('canvas', '', wrap), side = el('div', 'czFitSide', wrap), x = c.getContext('2d'); c.width = W; c.height = H;
    const draw = () => {
      const { box: b, face, slim } = fit, X = b.x * k, Y = b.y * k, w = b.w * k, h = b.h * k, aw = slim ? 3 : 4, u = w / (face ? 8 : 8 + aw * 2), v = h / (face ? 8 : 32);
      x.clearRect(0, 0, W, H); x.drawImage(pic.canvas, 0, 0, W, H); x.fillStyle = 'rgba(8,12,24,0.35)'; x.beginPath(); x.rect(0, 0, W, H); x.rect(X, Y, w, h); x.fill('evenodd');
      const line = (a, e, p, q) => { for (const [col, t] of [['#000', 4], ['#ffe070', 2]]) { x.strokeStyle = col; x.lineWidth = t; x.strokeRect(X + a * u, Y + e * v, p * u, q * v); } };
      if (face) line(0, 0, 8, 8); else { line(aw, 0, 8, 8); line(aw, 8, 8, 12); line(0, 8, aw, 12); line(aw + 8, 8, aw, 12); line(aw, 20, 4, 12); line(aw + 4, 20, 4, 12); }
      for (const [px, py] of [[X, Y], [X + w, Y], [X, Y + h], [X + w, Y + h]]) { x.fillStyle = '#000'; x.fillRect(px - 7, py - 7, 14, 14); x.fillStyle = '#fff'; x.fillRect(px - 5, py - 5, 10, 10); }
    };
    const spot = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W / k, (e.clientY - r.top) / r.height * H / k]; };
    let hold = null;
    c.addEventListener('pointerdown', (e) => {
      const [px, py] = spot(e), b = fit.box, near = 16 / k; hold = { px, py, b: Object.assign({}, b), sx: Math.abs(px - b.x) < near ? -1 : Math.abs(px - b.x - b.w) < near ? 1 : 0, sy: Math.abs(py - b.y) < near ? -1 : Math.abs(py - b.y - b.h) < near ? 1 : 0 };
      if (!hold.sx || !hold.sy) hold.sx = hold.sy = 0;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!hold) return;
      const [px, py] = spot(e), dx = px - hold.px, dy = py - hold.py, q = hold.b, b = fit.box, least = fit.face ? 12 : 16;
      if (!hold.sx) { b.x = Math.max(-q.w / 2, Math.min(pic.w - q.w / 2, q.x + dx)); b.y = Math.max(-q.h / 2, Math.min(pic.h - q.h / 2, q.y + dy)); }
      else { b.w = Math.max(least, q.w + dx * hold.sx); b.h = Math.max(least, q.h + dy * hold.sy); if (hold.sx < 0) b.x = q.x + q.w - b.w; if (hold.sy < 0) b.y = q.y + q.h - b.h; }
      draw();
    });
    const drop = () => { if (hold) { hold = null; convert(); } };
    c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', drop);
    const choice = (label, key, list) => { el('b', '', side, label); const g = el('div', 'czChips', side); const bs = list.map(([v, t]) => { const b = button(g, t, () => { if (fit[key] === v) return; fit[key] = v; if (key === 'face') { const q = fit.box; fit.box = v ? { x: q.x + q.w * 0.25, y: q.y, w: q.w / 2, h: q.h / 4 } : { x: q.x - q.w / 2, y: q.y, w: q.w * 2, h: q.h * 4 }; } bs.forEach((p, i) => p.classList.toggle('on', list[i][0] === fit[key])); draw(); convert(); }, 'czChip' + (fit[key] === v ? ' on' : '')); return b; }); };
    choice('What it shows', 'face', [[false, 'Whole body'], [true, 'Just the face']]); choice('Arms', 'slim', [[false, 'Classic'], [true, 'Slim']]);
    el('p', '', side, 'Drag the outline to move it. Drag a white corner to resize it.');
    draw();
  }
  const show = (i) => {
    tab = menus._lookTab = i; for (const p of pics) seen.unobserve(p.c); pics = []; onLook = null; mixer.hidden = !(i > 0 && i < 8); body.innerHTML = ''; body.scrollTop = 0; note.textContent = '';
    [...tabs.children].forEach((t, k) => t.classList.toggle('on', k === i));
    for (const [kind, ...rest] of TABS[i][1]) rows[kind](...rest);
    if (look.file && FLAT_TABS.includes(i)) note.textContent = 'You are wearing a Minecraft skin, so these only show once you take it off.';
    body.querySelectorAll('[data-k]').forEach(mark);
  };
  TABS.forEach(([t], i) => button(tabs, t, () => show(i), 'tab'));
  undo.disabled = true; show(first ? 0 : Math.min(tab, TABS.length - 1));

  // pictures can be dropped anywhere on this screen, or pasted
  const from = (dt) => { const f = [...(dt.files || [])].find(q => /^image\//.test(q.type)) || [...(dt.files || [])][0]; if (f) take(f); else if ([...(dt.types || [])].some(t => /uri|html/.test(t))) { show(FILE_TAB); note.textContent = 'That was a link, not a picture. Save the picture to your computer first (right click, Save image), then drop the file here.'; } };
  let over = 0;
  m.addEventListener('dragenter', () => { over++; m.classList.add('dropping'); }); m.addEventListener('dragleave', () => { if (--over <= 0) { over = 0; m.classList.remove('dropping'); } });
  m.addEventListener('dragover', (e) => e.preventDefault());
  m.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); over = 0; m.classList.remove('dropping'); from(e.dataTransfer); });
  const paste = (e) => { if (!cv.isConnected) { window.removeEventListener('paste', paste); return; } const f = e.clipboardData && [...e.clipboardData.files].find(q => /^image\//.test(q.type)); if (f) { e.preventDefault(); take(f); } };
  window.addEventListener('paste', paste);
  if (file) take(file);

  // spin by dragging
  let drag = null;
  stage.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, spin, tilt]; auto = false; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (drag) { spin = drag[2] - (e.clientX - drag[0]) * 0.012; tilt = Math.max(-0.7, Math.min(0.5, drag[3] - (e.clientY - drag[1]) * 0.006)); } });
  stage.addEventListener('pointerup', () => { drag = null; });
  let last = 0;
  const frame = (t) => {
    if (!cv.isConnected) { seen.disconnect(); return; }
    requestAnimationFrame(frame);
    drawPics();
    if (t - last < 40) return;
    if (auto) spin = 0.45 + Math.sin(t / 1600) * 0.5;
    last = t;
    paintHuman(cv, look, [], { yaw: spin, pitch: tilt, walk, midY: 19.5, span: 50 });
  };
  requestAnimationFrame(frame);

  const btns = el('div', 'btns', d);
  button(btns, first ? 'Start Playing' : 'Done', () => { S.look = look; S.playerName = cleanName(name.value); app.input.textFocus = false; app.saveSettings(); if (app.game.onLookChanged) app.game.onLookChanged(); back(); }, 'btn primary');
  button(btns, first ? 'Skip for Now' : 'Cancel', () => { S.look = before; S.playerName = beforeName; S.mySkins = beforeSkins; S.myLooks = beforeLooks; app.input.textFocus = false; back(); }, 'btn');
}

// The player standing beside a menu, with the button that opens the customizer underneath. They look at the pointer, turn
// when dragged, and take a dropped skin.
export function characterStand(menus, m, back) {
  const app = menus.app, box = el('div', 'standing', m), name = el('div', 'standName', box); name.textContent = cleanName(app.settings.playerName);
  const cv = el('canvas', '', box); cv.width = 240; cv.height = 360; cv.title = 'Drag to turn';
  const open = (f) => { app.audio.init(); app.audio.play('click'); openCustomizer(menus, back, f || null); };
  el('button', 'btn', box, 'Customize Character').onclick = () => open();
  let yaw = 0.35, drag = null, px = 0, py = 0, last = -1e9, moved = 0;
  cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, yaw]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointerup', () => { drag = null; });
  m.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left - r.width / 2) / 500; py = (e.clientY - r.top - r.height * 0.2) / 500; moved = performance.now(); if (drag) yaw = drag[1] - (e.clientX - drag[0]) * 0.012; });
  m.addEventListener('dragover', (e) => e.preventDefault());
  m.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); const f = [...e.dataTransfer.files].find(q => /^image\//.test(q.type)); if (f) open(f); });
  const look = normalizeLook(app.settings.look);
  const frame = (t) => {
    if (!cv.isConnected) return;
    requestAnimationFrame(frame);
    if (t - last < (drag || t - moved < 400 ? 50 : 100) || !cv.offsetParent) return;
    last = t; const turned = Math.abs(((yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) < 1.3;
    paintHuman(cv, look, [], { yaw, pitch: -0.06, midY: 17.5, span: 42, lookX: turned ? Math.max(-0.7, Math.min(0.7, px)) : 0, lookY: turned ? Math.max(-0.4, Math.min(0.4, py)) : 0 });
  };
  requestAnimationFrame(frame);
  return box;
}

// names travel to other players, so keep them short and plain
export function cleanName(s) { return String(s || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16) || 'Jacob'; }
