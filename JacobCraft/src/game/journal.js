// Jacob's journal keeps score here: which goals of the story web (story.js) are done, what the player has met, eaten, found
// and written down, which goal is being followed, and the little note with an arrow on the screen. The book itself is drawn by
// ui/journal.js. Everything is saved with the player, so every friend in a shared world has a journal of their own.
import { GOALS, GOAL, PLACES } from './story.js';
import { ITEMS, I } from './items.js';
import { B } from '../world/blocks.js';
import { MOBS } from '../mobs/defs.js';
import { NPCS } from '../mobs/npcs.js';
import { BIOMES } from '../world/biomes.js';
import { installFinale } from './finale.js';
import { openJournal } from '../ui/journal.js';

const STATS = ['mined', 'placed', 'killed', 'deaths', 'dist', 'time', 'jobs', 'perfect'];
// how close you have to be to have found a place (30 where nothing is said)
const NEAR = { village: 50, castle: 42, dragon_roost: 44, mammoth_valley: 50, warden_grove: 44, caldera: 52, desert_temple: 36, frost_spire: 44, airstrip: 40, sky_island: 24, dungeon: 16, mineshaft: 26, pyramid: 34, brood_den: 26 };
const LAIR = { mammoth_valley: 'woolly_mammoth', warden_grove: 'forest_warden', desert_temple: 'desert_titan', frost_spire: 'frost_wyrm', caldera: 'volcanic_behemoth' };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const num = (v, hi = 1e9) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, v)) : 0);
// keep only what we know: a journal can come from an old save or from a friend's computer
const pick = (src, ok, val) => { const o = {}; for (const [k, v] of Object.entries(obj(src))) if (ok(k)) { const w = val(v); if (w !== undefined) o[k] = w; } return o; };
const word = (k) => /^[a-zA-Z0-9_:#]{1,48}$/.test(k);

export function cleanJournal(d) {
  d = obj(d);
  const J = {
    init: !!d.init, track: typeof d.track === 'string' && word(d.track) ? d.track : 'auto', notes: typeof d.notes === 'string' ? d.notes.slice(0, 12000) : '',
    done: pick(d.done, k => !!GOAL[k], v => num(v)), got: pick(d.got, k => !!GOAL[k], () => 1), flags: pick(d.flags, word, () => 1),
    have: pick(d.have, k => I[k] !== undefined, v => num(v, 1e6)), best: pick(d.best, word, v => num(v, 1e6)),
    creatures: pick(d.creatures, k => !!MOBS[k], v => num(v, 255)), kills: pick(d.kills, k => !!MOBS[k], v => num(v)), biomes: pick(d.biomes, k => !!BIOMES[k], () => 1),
    foods: pick(d.foods, k => I[k] !== undefined, () => 1), people: pick(d.people, k => !!NPCS[k] || k === 'wizard', () => 1),
    found: pick(d.found, k => !!PLACES[k] && k !== 'home', v => (Array.isArray(v) ? v.filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).slice(0, 24).map(q => [Math.round(q[0]), Math.round(q[1])]) : undefined)),
    way: Array.isArray(d.way) && PLACES[d.way[0]] && Number.isFinite(d.way[1]) && Number.isFinite(d.way[2]) ? [d.way[0], d.way[1], d.way[2]] : null, stats: {},
  };
  for (const k of STATS) J.stats[k] = num(obj(d.stats)[k]);
  return J;
}

const count = (o) => { let n = 0; for (const k in o) n++; return n; };
const inTag = (t, name) => (t === '#log' ? name.endsWith('_log') : false);

export function installJournal(game) {
  const ui = game.ui, el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  let mine = null, J = null; // the player this journal belongs to
  const book = () => {
    const p = game.player; if (!p) return null;
    if (p !== mine || !J || p.journey !== J) { mine = p; J = p.journey = cleanJournal(p.journey); reset(); }
    return J;
  };

  // ---------------------------------------------------------------- how far along is a task?
  let held = {}; // what the player carries right now
  const haveOf = (name) => (name.startsWith('#') ? 0 : Math.max(J.have[name] || 0, held[name] || 0));
  const sumOf = (list) => { let n = 0; for (const k in held) if (list.some(x => x === k || (x[0] === '#' && inTag(x, k)))) n += held[k]; return n; };
  function task(q, i) {
    const t = q.do[i], n = t.n || 1; let v = 0, text = t.t;
    if (t.sets) v = Math.max(...t.sets.map(s => s.reduce((k, x) => k + (haveOf(x) ? 1 : 0), 0)));
    else if (t.item) {
      const list = Array.isArray(t.item) ? t.item : [t.item], key = q.id + ':' + i;
      if (list.length === 1 && list[0][0] !== '#') v = haveOf(list[0]);
      else { v = Math.max(sumOf(list), J.best[key] || 0); if (!v && list.some(x => haveOf(x))) v = 1; if (v > (J.best[key] || 0)) J.best[key] = v; }
      if (!text) text = list[0] === '#log' ? 'Logs' : ITEMS[I[list[0]]].label;
    } else if (t.flag) v = J.flags[t.flag] ? 1 : 0;
    else if (t.kill) v = t.kill.reduce((k, x) => k + (J.kills[x] || 0), 0);
    else if (t.place) v = t.place.some(x => J.found[x] || (LAIR[x] && (game.player.blessings || []).includes(LAIR[x]))) ? 1 : 0; // whoever beat a beast has been to its home
    else if (t.count === 'places') v = count(J.found);
    else if (t.count) v = count(J[t.count]);
    else if (t.stat) v = Math.floor(J.stats[t.stat]);
    else if (t.bless) v = (game.player.blessings || []).includes(t.bless) ? 1 : 0;
    if (J.done[q.id] !== undefined) v = n; // once done, always done
    return { v: Math.min(v, n), n, text, ok: v >= n };
  }
  const tasks = (q) => q.do.map((t, i) => task(q, i));
  // new: not written yet (secret)   later: hangs on something unfinished   open: go for it   ready: reward waiting   done: all finished
  const state = (q) => (J.got[q.id] ? 'done' : J.done[q.id] !== undefined ? 'ready' : q.secret && !q.after.some(a => J.done[a] !== undefined) ? 'secret' : q.after.length && !q.after.every(a => J.done[a] !== undefined) && !q.after.some(a => J.done[a] !== undefined && q.after.length > 1 && !q.main) ? 'later' : 'open');

  // ---------------------------------------------------------------- checking, once a second
  function lookAround() {
    const p = game.player, h = {};
    for (const inv of [p.inventory, p.armor, p.off]) if (inv) for (const s of inv.slots) if (s && ITEMS[s.id]) { const k = ITEMS[s.id].name; h[k] = (h[k] || 0) + s.count; }
    held = h;
    for (const k in h) if (h[k] > (J.have[k] || 0)) J.have[k] = h[k];
    const r = p.riding, F = J.flags;
    if (r) {
      if (r.type === 'boat') F.boat = 1; else if (r.kind === 'horse' && !(r.taming > 0)) F.horse = 1; else if (r.type === 'plane' && r.airT > 1) F.flown = 1; else if (r.kind === 'dragon' && r.flying) F.dragonFly = 1;
    }
    if (p.y < 30 && !p.dead) F.deep = 1;
    if (game.gear && game.gear.nvCur > 0.5) F.nv = 1;
    const t = game.dayTime;
    if (t > 0.8 || t < 0.2) night = true; else if (night && t > 0.23 && t < 0.6) { night = false; if (!p.dead) F.dawn = 1; }
    if (game.currentBiomeId !== undefined && BIOMES[game.currentBiomeId]) J.biomes[game.currentBiomeId] = 1;
    for (const e of game.entities.list) {
      if (e.type !== 'mob' || e.dead || !MOBS[e.kind] || J.creatures[e.kind] !== undefined) continue;
      if (e.distTo(p.x, p.y, p.z) > (e.isBoss ? 60 : e.kind === 'wickwalker' ? 48 : 16) || (e.canSee && !e.isBoss && !e.canSee(p))) continue;
      J.creatures[e.kind] = game.currentBiomeId || 0;
    }
  }
  function lookForPlaces() {
    const p = game.player, floor = game.mobs.groundAt(p.x, p.z), under = floor > 0 && p.y < floor - 6;
    for (const s of game.locate(p.x, p.z, 64)) {
      if (!PLACES[s.type] || Math.hypot(s.x - p.x, s.z - p.z) > (NEAR[s.type] || 30)) continue;
      if ((s.type === 'mineshaft' || s.type === 'dungeon' || s.type === 'brood_den') && !under) continue;
      if (s.type === 'sky_island' && p.y < 118) continue;
      const list = J.found[s.type] || (J.found[s.type] = []);
      if (list.some(q => q[0] === s.x && q[1] === s.z) || list.length >= 24) continue;
      list.push([s.x, s.z]);
      if (list.length === 1 && J.init) { ui.toast('Place found', PLACES[s.type]); game.audio.play('xp'); }
    }
  }
  function check(silent) {
    lookAround();
    let fresh = 0;
    for (const q of GOALS) {
      if (J.done[q.id] !== undefined || !tasks(q).every(t => t.ok)) continue;
      J.done[q.id] = game.day || 0; fresh++;
      if (silent) continue;
      ui.toast('Goal done: ' + q.t, `Press ${keyName()} to claim your reward.`); game.audio.play('levelup');
      if (J.track === q.id) J.track = 'auto';
      wayT = 0;
    }
    if (silent && fresh > 1) ui.toast('Your journal is back', `${fresh} goals are done already. Press ${keyName()} to claim the rewards.`);
    J.init = true;
  }
  const keyName = () => (game.input.binds.journal || 'KeyJ').replace(/^(Key|Digit)/, '');

  // ---------------------------------------------------------------- following a goal
  const following = () => {
    if (J.track === 'none' || J.track === 'way') return null;
    const q = GOAL[J.track]; if (q && J.done[q.id] === undefined) return q;
    return GOALS.find(x => x.main && J.done[x.id] === undefined) || null;
  };
  const places = (q) => { if (!q) return null; const list = []; q.do.forEach((t, i) => { if (t.place && (q.do.length > 1 || !task(q, i).ok)) list.push(...t.place); }); return list.length ? list : null; };
  // looks for the nearest place a little at a time (rings of squares around the player), so the game never stutters
  let seek = null, goal2 = null, wayT = 0, restT = 0;
  const CELL = 384, RINGS = 14;
  function ring(r) { const o = []; if (!r) return [[0, 0]]; for (let i = -r; i < r; i++) o.push([i, -r], [r, i], [-i, r], [-r, -i]); return o; }
  function search(dt) {
    const p = game.player;
    if (J.track === 'way' && J.way) { goal2 = { type: J.way[0], x: J.way[1], z: J.way[2] }; seek = null; return; }
    wayT -= dt;
    const list = places(following()), key = list ? list.join() : '';
    if (!list) { goal2 = null; seek = null; return; }
    if (goal2 && goal2.key !== key) goal2 = null;
    if (seek && seek.key !== key) seek = null;
    if (!seek && (!goal2 || (wayT <= 0 && Math.hypot(p.x - goal2.fx, p.z - goal2.fz) > 160))) { seek = { key, list, fx: p.x, fz: p.z, r: 0, cells: ring(0), best: null, bd: 1e9 }; wayT = 6; }
    if (!seek || (restT -= dt) > 0) return;
    for (let n = 0; n < 2 && seek; n++) {
      if (!seek.cells.length) {
        if (seek.bd < (seek.r + 0.5) * CELL || seek.r >= RINGS) { goal2 = Object.assign({ key, fx: seek.fx, fz: seek.fz, none: !seek.best }, seek.best || {}); seek = null; break; }
        seek.cells = ring(++seek.r);
      }
      const [i, j] = seek.cells[seek.cells.length - 1];
      if (!game.planAhead(seek.fx + i * CELL, seek.fz + j * CELL, CELL / 2)) { restT = 0.05; return; }
      seek.cells.pop();
      for (const s of game.locate(seek.fx + i * CELL, seek.fz + j * CELL, CELL / 2)) {
        if (!seek.list.includes(s.type)) continue;
        const d = Math.hypot(s.x - seek.fx, s.z - seek.fz); if (d < seek.bd) { seek.bd = d; seek.best = s; }
      }
    }
  }

  // ---------------------------------------------------------------- the note on the screen
  const note = el('div', '', ui.hud); note.id = 'jnote';
  const nTitle = el('b', '', note), nList = el('div', '', note), nWay = el('div', 'way', note), arrow = el('i', '', nWay), nDist = el('span', '', nWay), nGift = el('em', '', note);
  let shown = '', giftShown = -1;
  function drawNote() {
    const p = game.player, on = game.settings.journalNote !== false && !ui.isOpen, q = on ? following() : null, way = on && J.track === 'way' && J.way, gifts = on ? waiting() : 0;
    note.classList.toggle('on', !!(q || way || gifts)); ui.hud.classList.toggle('noted', !!(q || way || gifts));
    if (!q && !way && !gifts) return;
    if (gifts !== giftShown) { giftShown = gifts; nGift.textContent = gifts ? `${gifts} reward${gifts > 1 ? 's' : ''} waiting (${keyName()})` : ''; }
    const list = q ? tasks(q).filter(t => !t.ok) : [], s = q ? q.id + list.map(t => t.text + t.v).join() : way ? 'way' + J.way : '';
    if (s !== shown) {
      shown = s; nTitle.textContent = q ? q.t : way ? PLACES[J.way[0]] : ''; nList.textContent = '';
      for (const t of list) el('div', '', nList, t.n > 1 ? `${t.text}: ${t.v}/${t.n}` : t.text);
    }
    const g = goal2 && goal2.x !== undefined ? goal2 : null;
    nWay.style.display = g || (goal2 && goal2.none) || seek ? '' : 'none';
    if (g) {
      let a = Math.atan2(-(g.x - p.x), -(g.z - p.z)) - p.yaw; const d = Math.hypot(g.x - p.x, g.z - p.z);
      arrow.style.display = ''; arrow.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; a = 0;
      nDist.textContent = `${PLACES[g.type]}, ${d < 12 ? 'right here' : Math.round(d / (d > 100 ? 10 : 1)) * (d > 100 ? 10 : 1) + ' blocks'}`;
    } else { arrow.style.display = 'none'; nDist.textContent = seek ? 'Looking for the way...' : 'None close by. Explore!'; }
  }
  const waiting = () => { let n = 0; for (const k in J.done) if (!J.got[k]) n++; return n; };

  // ---------------------------------------------------------------- every frame
  let checkT = 0, placeT = 0, noteT = 0, night = false, lx = null, lz = null;
  function reset() { checkT = 0.5; placeT = 1; noteT = 0; night = false; lx = null; shown = ''; giftShown = -1; seek = null; goal2 = null; held = {}; }
  const hud = ui.updateHUD.bind(ui);
  ui.updateHUD = (dt) => {
    hud(dt);
    const p = game.player; if (!p || !game.world || !book()) return;
    if (game.state === 'playing' && ui.screen !== 'journal') {
      J.stats.time += dt;
      if (lx !== null && !p.dead) { const d = Math.hypot(p.x - lx, p.z - lz); if (d < 12) J.stats.dist += d; }
      lx = p.x; lz = p.z;
      if ((checkT -= dt) <= 0) { checkT = 1; check(!J.init); }
      if ((placeT -= dt) <= 0) { if (!game.planAhead(p.x, p.z, 64)) placeT = 0.2; else { placeT = 2.5; if (!p.dead) lookForPlaces(); } }
      search(dt);
    }
    if ((noteT -= dt) <= 0) { noteT = 0.1; drawNote(); }
  };

  // ---------------------------------------------------------------- things that happen
  const after = (o, k, f) => { const prev = o[k]; o[k] = function (...a) { const r = prev ? prev.apply(this, a) : undefined; if (game.player && book()) f(...a); return r; }; };
  const flag = (k) => { J.flags[k] = 1; checkT = Math.min(checkT, 0.1); };
  after(game, 'onMobKilled', (m) => { J.stats.killed++; if (m && MOBS[m.kind]) { J.kills[m.kind] = (J.kills[m.kind] || 0) + 1; if (J.creatures[m.kind] === undefined) J.creatures[m.kind] = game.currentBiomeId || 0; } });
  after(game, 'onBlockBreak', () => { J.stats.mined++; });
  after(game, 'onBlockPlaced', (x, y, z, id) => { J.stats.placed++; if (id === B.cake) flag('cake'); });
  after(game, 'onPlayerDeath', () => { J.stats.deaths++; night = false; });
  after(game, 'trySleep', () => flag('bed'));
  after(game, 'onCraft', (id, n) => { const k = ITEMS[id] && ITEMS[id].name; if (k) J.have[k] = Math.max(J.have[k] || 0, (held[k] || 0) + n); held[k] = (held[k] || 0) + n; checkT = Math.min(checkT, 0.1); });
  after(game, 'onEaten', (id) => { const it = ITEMS[id]; if (it && it.food) J.foods[it.name] = 1; });
  after(game, 'onTrade', () => flag('trade'));
  after(game, 'onMet', (role) => { if (NPCS[role] || role === 'wizard') J.people[role] = 1; checkT = Math.min(checkT, 0.1); });
  after(game, 'onJobDone', () => { J.stats.jobs++; checkT = Math.min(checkT, 0.1); });
  after(game, 'onEnchanted', () => flag('ench'));
  after(game, 'onPerfectBlock', () => { J.stats.perfect++; });
  after(game, 'onPlaneCrash', () => flag('crash'));
  after(game, 'onTamed', (kind) => { if (kind === 'dragon') flag('dragonTamed'); else if (kind !== 'horse') flag('pet'); });
  after(game, 'onHatched', () => flag('hatched'));

  const api = game.journal = {
    get J() { return book(); }, tasks, state, waiting, following, keyName,
    check: () => { book(); check(!J.init); },
    flag: (k) => { book(); flag(k); },
    now: () => { book(); check(!J.init); },
    follow: (id) => { J.track = id; wayT = 0; goal2 = null; seek = null; shown = ''; },
    showWay: (type, x, z) => { J.track = 'way'; J.way = [type, x, z]; goal2 = null; seek = null; shown = ''; },
    claim: (q) => {
      if (J.done[q.id] === undefined || J.got[q.id]) return false;
      J.got[q.id] = 1; for (const [n, c] of q.get) game.giveItem(I[n], c);
      game.player.xp += q.main ? 15 : 8; giftShown = -1; return true;
    },
    done: () => count(J.done), total: GOALS.length,
  };
  installFinale(game, api);
  ui.openJournal = (page) => { if (!game.player || game.player.dead) return; book(); flag('opened'); check(!J.init); openJournal(game, page); game.input.unlock(); };
}
