// Jacob's journal, the book: a big web of goals you can drag around and zoom, the same goals as a list, the story so far,
// and pages for creatures, places and your own notes. What is done and what is not is decided in game/journal.js.
import { playIntro } from './intro.js';
import { el } from './ui.js';
import { escapeHtml as esc } from './menus.js';
import { ITEMS, I } from '../game/items.js';
import { GOALS, GOAL, CHAPTERS, TALE, PLACES, LORE } from '../game/story.js';
import { MOBS } from '../mobs/defs.js';
import { createMob } from '../mobs/mobs.js';
import { BIOMES } from '../world/biomes.js';
import { sketchModel } from '../gfx/sketch.js';
import { BLESSINGS } from '../game/milestones.js';

const SX = 126, SY = 118, PAD = 120;                       // the grid of the web, in pixels at full size
const minX = Math.min(...GOALS.map(q => q.x)), minY = Math.min(...GOALS.map(q => q.y)), maxX = Math.max(...GOALS.map(q => q.x)), maxY = Math.max(...GOALS.map(q => q.y));
const px = (x) => PAD + (x - minX) * SX, py = (y) => PAD + (y - minY) * SY, W = px(maxX) + PAD, H = py(maxY) + PAD;
const PAGES = [['web', 'Web'], ['list', 'List'], ['story', 'Story'], ['creatures', 'Creatures'], ['places', 'Places'], ['notes', 'Notes']];
const last = { page: 'web', sel: null, view: null, filter: 'open', player: null }; // where the book was closed
const HIDDEN = new Set(['chicken_jungle']);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function openJournal(game, page) {
  const ui = game.ui, T = game.journal, J = T.J, A = game.audio;
  if (last.player !== game.player) Object.assign(last, { page: 'web', sel: null, view: null, filter: 'open', player: game.player });
  if (page) last.page = page;
  A.play('page');
  ui.openScreen('journal', (root) => {
    const bookEl = el('div', 'jr', root), top = el('div', 'jr-top', bookEl), tabs = el('div', 'jr-tabs', top), info = el('div', 'jr-info', top), body = el('div', 'jr-body', bookEl);
    let alive = null; // the page that is open: { draw(), stop() }
    const redraw = () => { header(); if (alive && alive.draw) alive.draw(); };
    const header = () => {
      const n = T.waiting();
      info.innerHTML = `<span>${T.done()} / ${T.total}</span>`;
      if (n) { const b = el('button', 'btn small gift', info, n > 1 ? `Claim all (${n})` : 'Claim reward'); b.onclick = () => { for (const q of GOALS) T.claim(q); A.play('levelup'); redraw(); }; }
      const x = el('button', 'btn small', info, 'Close'); x.onclick = () => ui.closeScreen();
    };
    const open = (id) => {
      last.page = id; if (alive && alive.stop) alive.stop(); game.input.textFocus = false;
      body.innerHTML = ''; body.className = 'jr-body ' + id;
      for (const b of tabs.children) b.classList.toggle('on', b.dataset.page === id);
      alive = { web: webPage, list: listPage, story: storyPage, creatures: creaturePage, places: placePage, notes: notePage }[id](body);
    };
    for (const [id, name] of PAGES) { const b = el('button', 'jr-tab', tabs, name); b.dataset.page = id; b.onclick = () => { if (last.page === id) return; A.play('page'); open(id); }; }

    const icon = (parent, name, cls = '') => { const im = el('img', 'icon ' + cls, parent); im.src = ui.icon(I[name]); im.draggable = false; return im; };
    const slot = (parent, name, n) => { const s = el('div', 'slot', parent); ui.renderStackInto(s, { id: I[name], count: n }); s.title = ITEMS[I[name]].label; return s; };
    const chapter = (q) => CHAPTERS[q.ch];

    // ------------------------------------------------------------ one goal, up close (shared by the web and the list)
    const card = (box, q, go) => {
      box.innerHTML = ''; if (!q) { el('p', 'soft', box, 'Pick a goal to read about it.'); return; }
      const st = T.state(q), C = chapter(q); box.style.setProperty('--c', C.col);
      const head = el('div', 'jc-head', box), pic = el('div', 'jc-pic', head); if (st === 'secret') pic.textContent = '?'; else icon(pic, q.icon);
      const nm = el('div', '', head); el('b', '', nm, st === 'secret' ? '???' : esc(q.t)); el('small', '', nm, C.name);
      const text = el('div', 'jc-text', box);
      if (st === 'secret') { el('p', 'say', text, 'This page is still empty. The ink will come when the time is right.'); links(text, q, go); return; }
      el('p', 'say', text, esc(q.say));
      if (q.tale && J.flags.tale) for (const l of TALE) el('p', 'tale', text, esc(l));
      else if (!J.got[q.id]) el('p', 'tip', text, esc(q.tip));
      const list = el('div', 'jc-tasks', text);
      for (const t of T.tasks(q)) {
        const r = el('div', t.ok ? 'ok' : '', list); el('i', '', r, t.ok ? '✔' : ''); el('span', '', r, esc(t.text));
        if (t.n > 1) { el('em', '', r, `${fmt(t.v)}/${fmt(t.n)}`); if (!t.ok) el('u', '', r).style.width = (100 * t.v / t.n) + '%'; }
      }
      links(text, q, go);
      const foot = el('div', 'jc-foot', box), rw = el('div', 'jc-rew' + (st === 'done' ? ' got' : ''), foot); el('span', '', rw, st === 'done' ? 'Got it' : 'Reward');
      for (const [n, c] of q.get) slot(rw, n, c);
      const bt = el('div', 'jc-btns', foot);
      if (q.tale && !J.flags.tale) el('button', 'btn small primary', bt, 'Read the page').onclick = () => { A.play('page'); T.flag('tale'); T.now(); redraw(); };
      if (st === 'ready') el('button', 'btn small gift', bt, 'Claim').onclick = () => { if (T.claim(q)) { A.play('levelup'); redraw(); } };
      else if (st !== 'done') {
        const on = T.following() === q, b = el('button', 'btn small' + (on ? ' primary' : ''), bt, on ? 'Following' : 'Follow'); b.title = 'Shows this goal on your screen';
        b.onclick = () => { T.follow(on ? 'none' : q.id); A.play('click'); redraw(); };
      }
    };
    const links = (box, q, go) => {
      const next = GOALS.filter(x => x.after.includes(q.id)), row = (label, list) => {
        if (!list.length) return; const r = el('div', 'jc-links', box); el('span', '', r, label);
        for (const x of list) { const b = el('button', '', r, T.state(x) === 'secret' ? '???' : esc(x.t)); b.style.setProperty('--c', chapter(x).col); b.onclick = () => { A.play('click'); go(x); }; }
      };
      row('Comes after', q.after.map(a => GOAL[a])); row('Leads to', next);
    };
    const first = () => GOALS.find(q => T.state(q) === 'ready') || T.following() || GOALS.find(q => T.state(q) === 'open') || GOALS[0];

    // ------------------------------------------------------------ the web
    const webPage = (box) => {
      const view = el('div', 'jw', box), side = el('div', 'jc', box), map = el('div', 'jw-map', view), tools = el('div', 'jw-tools', view);
      map.style.width = W + 'px'; map.style.height = H + 'px';
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); map.appendChild(svg);
      for (const k in CHAPTERS) { const C = CHAPTERS[k], t = el('div', 'jw-name', map, C.name); t.style.cssText = `left:${px(C.at[0])}px;top:${py(C.at[1])}px;color:${C.col}`; }
      const lines = [], nodes = new Map();
      for (const q of GOALS) for (const a of q.after) {
        const f = GOAL[a], x0 = px(f.x), y0 = py(f.y), x1 = px(q.x), y1 = py(q.y), p = document.createElementNS(NS, 'path'), flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0), k = 0.5;
        p.setAttribute('d', x0 === x1 || y0 === y1 ? `M${x0} ${y0}L${x1} ${y1}` : flat ? `M${x0} ${y0}C${x0 + (x1 - x0) * k} ${y0} ${x1 - (x1 - x0) * k} ${y1} ${x1} ${y1}` : `M${x0} ${y0}C${x0} ${y0 + (y1 - y0) * k} ${x1} ${y1 - (y1 - y0) * k} ${x1} ${y1}`);
        svg.appendChild(p); lines.push([p, f, q]);
      }
      for (const q of GOALS) {
        const n = el('button', 'jn', map); n.style.cssText = `left:${px(q.x)}px;top:${py(q.y)}px;--c:${chapter(q).col}`; n.dataset.id = q.id;
        const fr = el('span', 'fr', n); icon(fr, q.icon); el('span', 'q', fr, '?'); el('i', '', fr); el('span', 'nm', n, esc(q.t));
        nodes.set(q.id, n); n.onclick = () => { if (dragged) return; A.play('click'); pick(q); };
      }
      let sel = GOAL[last.sel] || first(), v = last.view, dragged = false;
      const zoomUI = () => parseFloat(document.getElementById('ui').style.zoom) || 1;
      const place = () => {
        const w = view.clientWidth, h = view.clientHeight, k = v.k, keep = 140;
        v.x = Math.max(keep - W * k, Math.min(w - keep, v.x)); v.y = Math.max(keep - H * k, Math.min(h - keep, v.y));
        map.style.transform = `translate(${v.x}px,${v.y}px) scale(${k})`; map.classList.toggle('far', k < 0.62); last.view = v;
      };
      // in the middle, but without showing a lot of empty paper past the edge of the web
      const edge = (at, size, room) => (size > room ? Math.max(room - size, Math.min(0, at)) : (room - size) / 2);
      const centre = (q, k = v ? v.k : 1) => { v = { k, x: edge(view.clientWidth / 2 - px(q.x) * k, W * k, view.clientWidth), y: edge(view.clientHeight / 2 - py(q.y) * k, H * k, view.clientHeight) }; place(); };
      const zoom = (f, cx = view.clientWidth / 2, cy = view.clientHeight / 2) => { const k = Math.max(0.3, Math.min(1.5, v.k * f)), r = k / v.k; v = { k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r }; place(); };
      const pick = (q, move) => { sel = q; last.sel = q.id; draw(); if (move) centre(q); };
      const draw = () => {
        const now = T.following();
        for (const q of GOALS) { const n = nodes.get(q.id); n.className = 'jn ' + T.state(q) + (q.main ? ' main' : '') + (q === sel ? ' sel' : '') + (q === now ? ' now' : ''); }
        for (const [p, a, b] of lines) { const on = J.done[a.id] !== undefined, sec = T.state(b) === 'secret'; p.setAttribute('class', (on ? 'on' : '') + (J.done[b.id] !== undefined ? ' full' : '') + (sec ? ' sec' : '')); p.style.stroke = on ? chapter(b).col : ''; }
        card(side, sel, (q) => pick(q, true));
      };
      const b = (t, tip, f) => { const e = el('button', '', tools, t); e.title = tip; e.onclick = f; };
      b('+', 'Closer', () => zoom(1.25)); b('−', 'Further away', () => zoom(0.8));
      b('⌂', 'Back to my goal', () => { const q = first(); A.play('click'); pick(q); centre(q, Math.max(0.8, v.k)); });
      b('▦', 'See the whole web', () => { const k = Math.min(view.clientWidth / W, view.clientHeight / H); centre({ x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, Math.max(0.3, k)); });
      view.addEventListener('wheel', (e) => { e.preventDefault(); const r = view.getBoundingClientRect(), z = zoomUI(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004), (e.clientX - r.left) / z, (e.clientY - r.top) / z); }, { passive: false });
      let from = null;
      view.addEventListener('pointerdown', (e) => { dragged = false; if (e.target.closest('.jw-tools')) return; from = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, id: e.pointerId }; });
      view.addEventListener('pointermove', (e) => {
        if (!from || !(e.buttons & 7)) { from = null; return; }
        const z = zoomUI(), dx = (e.clientX - from.x) / z, dy = (e.clientY - from.y) / z;
        if (!dragged && Math.hypot(dx, dy) < 5) return;
        if (!dragged) { dragged = true; try { view.setPointerCapture(from.id); } catch { /* the pointer is gone already */ } view.classList.add('drag'); }
        v = { k: v.k, x: from.vx + dx, y: from.vy + dy }; place();
      });
      const up = () => { from = null; view.classList.remove('drag'); setTimeout(() => { dragged = false; }, 0); };
      view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
      draw(); if (v) place(); else centre(sel, 1);
      return { draw };
    };

    // ------------------------------------------------------------ the list
    const listPage = (box) => {
      const left = el('div', 'jl', box), side = el('div', 'jc', box), bar = el('div', 'jl-bar', left), rows = el('div', 'jl-rows', left);
      let sel = GOAL[last.sel] || first();
      const pick = (q) => { sel = q; last.sel = q.id; draw(); };
      for (const [id, name] of [['open', 'To do'], ['all', 'Everything'], ['done', 'Done']]) { const b = el('button', 'btn small', bar, name); b.dataset.f = id; b.onclick = () => { last.filter = id; A.play('click'); rows.scrollTop = 0; draw(); }; }
      const draw = () => {
        for (const b of bar.children) b.classList.toggle('primary', b.dataset.f === last.filter);
        const at = rows.scrollTop, now = T.following(); rows.innerHTML = '';
        for (const k in CHAPTERS) {
          const C = CHAPTERS[k], all = GOALS.filter(q => q.ch === k), dn = all.filter(q => J.done[q.id] !== undefined).length;
          const list = all.filter(q => { const s = T.state(q); return last.filter === 'all' || (last.filter === 'done' ? s === 'done' || s === 'ready' : s === 'open' || s === 'later' || s === 'ready'); });
          if (!list.length) continue;
          const h = el('div', 'jl-ch', rows); h.style.setProperty('--c', C.col); el('b', '', h, C.name); el('span', '', h, C.about); el('em', '', h, `${dn}/${all.length}`); el('u', '', h).style.width = (100 * dn / all.length) + '%';
          for (const q of list) {
            const s = T.state(q), r = el('button', `jl-row ${s}${q === sel ? ' sel' : ''}${q === now ? ' now' : ''}`, rows); r.style.setProperty('--c', C.col); r.dataset.id = q.id;
            const p = el('span', 'pic', r); if (s === 'secret') p.textContent = '?'; else icon(p, q.icon);
            el('b', '', r, s === 'secret' ? '???' : esc(q.t));
            const t = s === 'secret' ? null : T.tasks(q).find(x => !x.ok); el('span', 'todo', r, s === 'ready' ? 'Reward waiting!' : s === 'done' ? 'Done' : t ? esc(t.text) + (t.n > 1 ? ` ${fmt(t.v)}/${fmt(t.n)}` : '') : '');
            r.onclick = () => { A.play('click'); pick(q); };
          }
        }
        if (!rows.children.length) el('p', 'soft', rows, last.filter === 'done' ? 'Nothing yet. Your story starts now!' : 'All done. What a journey!');
        rows.scrollTop = at; card(side, sel, (q) => { if (![...rows.children].some(r => r.dataset.id === q.id)) last.filter = 'all'; pick(q); const r = [...rows.children].find(x => x.dataset.id === q.id); if (r) r.scrollIntoView({ block: 'nearest' }); });
      };
      draw(); return { draw };
    };

    // ------------------------------------------------------------ the story so far, written down as it happened
    const storyPage = (box) => {
      const p = el('div', 'js-page', box);
      const draw = () => {
        p.innerHTML = '';
        el('h2', '', p, 'The Old Story');
        if (J.flags.tale) for (const l of TALE) el('p', 'tale', p, esc(l)); else el('p', 'soft', p, 'A page is missing here. Maybe the sea will bring it back. (Goal: The Old Story)');
        el('button', 'btn small', p, 'Watch the Story').onclick = () => playIntro({ settings: game.settings, audio: game.audio });
        el('h2', '', p, 'My Story');
        const ids = Object.keys(J.done); if (!ids.length) el('p', 'soft', p, 'Nothing yet.');
        let day = -1;
        for (const id of ids) { const q = GOAL[id]; if (J.done[id] !== day) { day = J.done[id]; el('h4', '', p, `Day ${fmt(day + 1)}`); } const r = el('div', 'js-row' + (q.main ? ' main' : ''), p); icon(r, q.icon); const t = el('div', '', r); el('b', '', t, esc(q.t)); el('p', '', t, esc(q.say)); }
        const next = T.following(); if (next) { el('h4', '', p, 'What comes next'); el('p', 'soft', p, esc(next.t) + '. ' + esc(next.tip)); }
        const bl = (game.player.blessings || []).filter(k => BLESSINGS[k]);
        if (bl.length) { el('h2', '', p, 'Gifts of the Beasts'); for (const k of bl) { const r = el('div', 'js-gift', p); el('b', '', r, esc(BLESSINGS[k].name)); el('span', '', r, esc(BLESSINGS[k].text)); } }
      };
      draw(); return { draw };
    };

    // ------------------------------------------------------------ creatures, drawn in ink
    const creaturePage = (box) => {
      const kinds = Object.keys(MOBS).filter(k => !HIDDEN.has(k)), met = kinds.filter(k => J.creatures[k] !== undefined), rest = kinds.length - met.length;
      el('div', 'jp-head', box, `<b>Creatures</b><span>${met.length} of ${kinds.length} met. Get close to one and I will draw it.</span>`);
      const grid = el('div', 'jb', box), queue = [];
      for (const k of met) {
        const c = el('div', 'jb-card' + (MOBS[k].type === 'boss' || BLESSINGS[k] ? ' boss' : ''), grid), im = el('img', '', c); im.alt = ''; el('b', '', c, esc(MOBS[k].name)); el('p', '', c, esc(LORE[k] || ''));
        const b = BIOMES[J.creatures[k]], n = J.kills[k] || 0; el('small', '', c, `${b ? 'First seen: ' + esc(b.label) : ''}${n ? `<br>Beaten: ${fmt(n)}` : ''}`); queue.push([k, im]);
      }
      for (let i = 0; i < Math.min(rest, 24); i++) { const c = el('div', 'jb-card un', grid); el('div', 'q', c, '?'); el('b', '', c, '???'); }
      if (rest > 24) el('p', 'soft', grid, `...and ${rest - 24} more out there.`);
      // a drawing takes a few milliseconds: one per frame
      let on = true;
      const step = () => { if (!on || !queue.length || !grid.isConnected) return; const [k, im] = queue.shift(); im.src = sketchModel(modelOf(game, k), 150, 104, k); requestAnimationFrame(step); };
      requestAnimationFrame(step);
      return { stop: () => { on = false; } };
    };

    // ------------------------------------------------------------ places
    const placePage = (box) => {
      const draw = () => {
        box.innerHTML = '';
        const p = game.player, l = el('div', 'jp', box), r = el('div', 'jp side', box);
        el('div', 'jp-head', l, `<b>Places</b><span>${Object.keys(J.found).length} of ${Object.keys(PLACES).length - 1} kinds found</span>`);
        const row = (type, name, x, z) => {
          const e = el('div', 'jp-row', l); el('b', '', e, esc(name)); el('span', '', e, `${x}, ${z}`); el('em', '', e, Math.hypot(x - p.x, z - p.z) < 12 ? 'right here' : `${fmt(Math.hypot(x - p.x, z - p.z))} blocks away`);
          const on = J.track === 'way' && J.way && J.way[1] === x && J.way[2] === z, b = el('button', 'btn small' + (on ? ' primary' : ''), e, on ? 'Showing' : 'Show way'); b.onclick = () => { if (on) T.follow('auto'); else T.showWay(type, x, z); A.play('click'); draw(); };
        };
        if (game.spawn) row('home', PLACES.home, Math.round(game.spawn[0]), Math.round(game.spawn[2]));
        const list = []; for (const t in J.found) for (const [x, z] of J.found[t]) list.push([t, x, z, Math.hypot(x - p.x, z - p.z)]);
        for (const [t, x, z] of list.sort((a, b) => a[3] - b[3])) row(t, PLACES[t], x, z);
        if (!list.length) el('p', 'soft', l, 'Nothing yet. Walk around: everything you find is written down here, so you can always find your way back.');
        const bs = BIOMES.filter((b, i) => b && J.biomes[i]); el('div', 'jp-head', r, `<b>Lands</b><span>${bs.length} of ${BIOMES.filter(Boolean).length} visited</span>`);
        const w = el('div', 'jp-lands', r); for (const b of bs) el('span', '', w, esc(b.label));
        const S = J.stats, st = el('div', 'jp-stats', r); el('div', 'jp-head', st, '<b>So far</b>');
        for (const [k, v] of [['Day', fmt((game.day || 0) + 1)], ['Distance', (S.dist / 1000).toFixed(1) + ' km'], ['Time played', `${Math.floor(S.time / 3600)}h ${Math.floor(S.time / 60) % 60}m`], ['Blocks mined', fmt(S.mined)], ['Blocks placed', fmt(S.placed)], ['Creatures beaten', fmt(S.killed)], ['Foods tasted', fmt(Object.keys(J.foods).length)], ['People met', fmt(Object.keys(J.people).length)], ['Jobs done', fmt(S.jobs)], ['Times knocked out', fmt(S.deaths)]]) { const e = el('div', 'jp-stat', st); el('span', '', e, k); el('b', '', e, v); }
      };
      draw(); return { draw };
    };

    // ------------------------------------------------------------ your own notes
    const notePage = (box) => {
      el('div', 'jp-head', box, '<b>My Notes</b><span>Write down anything you want to remember. It is saved with your world.</span>');
      const t = el('textarea', '', box); t.value = J.notes; t.maxLength = 12000; t.spellcheck = false; t.placeholder = 'The cave behind the waterfall has diamonds...';
      t.onfocus = () => { game.input.textFocus = true; }; t.onblur = () => { game.input.textFocus = false; };
      t.oninput = () => { J.notes = t.value; };
      t.addEventListener('keydown', (e) => { if (e.code === 'Escape') { t.blur(); return; } e.stopPropagation(); });
      return { stop: () => { J.notes = t.value; } };
    };

    ui._journalStop = () => { if (alive && alive.stop) alive.stop(); game.input.textFocus = false; };
    header(); open(last.page);
  });
  ui.container = { onClose: () => { if (ui._journalStop) { ui._journalStop(); ui._journalStop = null; } ui.journalShut = performance.now(); A.play('page'); } };
}

// the shape of a creature: most have one ready, the big ones build theirs when they are made
const SHAPES = new Map();
function modelOf(game, k) {
  if (!SHAPES.has(k)) { let m = null; try { const e = createMob(game, k, 0, -50, 0, {}); m = e.model || MOBS[k].model; } catch (err) { m = MOBS[k].model || null; void err; } SHAPES.set(k, m); }
  return SHAPES.get(k);
}
