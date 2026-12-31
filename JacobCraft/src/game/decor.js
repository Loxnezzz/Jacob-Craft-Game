// Living details for furnishings (flames over braziers and hearths, chimney smoke, moths around a moth lantern), wooden
// signs you can write on, and the two compasses.
import { B } from '../world/blocks.js';
import { ITEMS } from './items.js';

const rnd = (a, b) => a + Math.random() * (b - a);
export const cleanSign = (t) => (typeof t === 'string' ? t.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 90) : '');
const LAIR = { mammoth_valley: ['woolly_mammoth', 'Woolly Mammoth'], warden_grove: ['forest_warden', 'Forest Warden'], desert_temple: ['desert_titan', 'Desert Titan'], frost_spire: ['frost_wyrm', 'Frost Wyrm'], caldera: ['volcanic_behemoth', 'Volcanic Behemoth'] };

export function installDecor(game) {
  const ui = game.ui;

  game.blockFx = (fx, x, y, z) => {
    const P = game.particles;
    if (fx === 'brazier') {
      P.flame(x + 0.5 + rnd(-0.18, 0.18), y + 0.82, z + 0.5 + rnd(-0.18, 0.18));
      if (Math.random() < 0.6) P.ember(x + 0.5, y + 0.9, z + 0.5, 0.35);
      if (Math.random() < 0.5) P.smoke(x + 0.5, y + 1.3, z + 0.5, 1, 0.3);
    } else if (fx === 'hearth') {
      P.flame(x + 0.5 + rnd(-0.2, 0.2), y + 0.25, z + 0.45 + rnd(-0.1, 0.1));
      if (Math.random() < 0.4) P.ember(x + 0.5, y + 0.4, z + 0.45, 0.25);
    } else if (fx === 'chimney') {
      // it smokes when there is a hearth within a few blocks below
      let lit = false;
      for (let d = 1; d <= 8 && !lit; d++) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (game.world.getBlock(x + dx, y - d, z + dz) === B.hearth) { lit = true; break; }
      if (lit) for (let s = 0; s < 2; s++) P.smoke(x + 0.5 + rnd(-0.15, 0.15), y + 1.1 + s * 0.4, z + 0.5 + rnd(-0.15, 0.15), 1, 0.5);
    } else if (fx === 'moths' && Math.random() < 0.7) {
      const a = Math.random() * Math.PI * 2;
      P.add({ x: x + 0.5 + Math.cos(a) * 0.4, y: y + 0.5 + rnd(-0.2, 0.3), z: z + 0.5 + Math.sin(a) * 0.4, vx: -Math.sin(a) * 0.6, vy: rnd(-0.1, 0.2), vz: Math.cos(a) * 0.6, size: 0.04, r: 0.86, g: 0.9, b: 0.78, a: 0.9, a0: 0.9, fade: true, layer: -2, life: 1.4, emis: 0.8 });
    }
  };

  // ------------------------------------------------------------ signs
  const signEl = document.createElement('div'); signEl.id = 'signText'; ui.hud.appendChild(signEl);
  let shownKey = null;
  // the words on a sign, wherever they came from (you, your saved world or a friend)
  game.setSign = (x, y, z, text) => { const t = game.getTile(x, y, z, 'sign'); t.text = cleanSign(text); shownKey = null; };
  game.editSign = (x, y, z) => {
    if (game.world.getBlock(x, y, z) !== B.wooden_sign) return;
    const tile = game.getTile(x, y, z, 'sign');
    ui.openScreen('sign', (root) => {
      const panel = document.createElement('div'); panel.className = 'panel signEdit'; root.appendChild(panel);
      const h = document.createElement('h3'); h.textContent = 'Write on the sign'; panel.appendChild(h);
      const ta = document.createElement('textarea'); ta.maxLength = 90; ta.rows = 3; ta.value = tile.text || ''; ta.placeholder = 'Home sweet home…'; panel.appendChild(ta);
      const done = document.createElement('button'); done.className = 'btn'; done.textContent = 'Done'; panel.appendChild(done);
      const keep = () => { game.input.textFocus = false; const t = cleanSign(ta.value); if (t !== (tile.text || '')) { game.setSign(x, y, z, t); game.net && game.net.sign && game.net.sign(x, y, z, t); } };
      ta.addEventListener('focus', () => { game.input.textFocus = true; });
      ta.addEventListener('blur', () => { game.input.textFocus = false; });
      ta.addEventListener('keydown', (e) => { e.stopPropagation(); if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') { e.preventDefault(); done.click(); } });
      done.addEventListener('mousedown', (e) => e.stopPropagation());
      done.onclick = () => { keep(); ui.closeScreen(); };
      setTimeout(() => ta.focus(), 30);
    });
  };
  const placed = game.onBlockPlaced;
  game.onBlockPlaced = (x, y, z, id) => { placed && placed(x, y, z, id); if (id === B.wooden_sign) setTimeout(() => { if (!ui.isOpen) game.editSign(x, y, z); }, 60); };

  // ------------------------------------------------------------ compasses
  const hud = document.createElement('div'); hud.id = 'compassHud'; ui.hud.appendChild(hud);
  const needle = document.createElement('i'), label = document.createElement('span'); needle.className = 'needle'; hud.append(needle, label);
  let lairT = 0, lair = null, said = '';
  const compass = (dt, pl, it) => {
    const big = it && it.name === 'lair_compass', on = !ui.isOpen && !pl.dead && (big || (it && it.name === 'compass'));
    hud.classList.toggle('on', !!on); hud.classList.toggle('lair', !!big);
    if (!on) { lairT = 0; return; }
    let to = null, name = '';
    if (!big) { const s = game.spawn; if (s) { to = [s[0] + 0.5, s[2] + 0.5]; name = 'Home'; } } else {
      if ((lairT -= dt) <= 0) {
        lairT = 3; lair = null;
        const free = pl.blessings || [], left = Object.values(LAIR).some(([k]) => !free.includes(k)); let bd = 1e12;
        if (!left) lair = { done: true };
        else for (const s of game.locate(pl.x, pl.z, 2600)) { const l = LAIR[s.type]; if (!l || free.includes(l[0])) continue; const d = Math.hypot(s.x - pl.x, s.z - pl.z); if (d < bd) { bd = d; lair = { x: s.x, z: s.z, name: l[1] }; } }
      }
      if (lair && lair.done) name = 'All five great beasts are free'; else if (lair) { to = [lair.x, lair.z]; name = lair.name; } else name = 'It only spins. Try further away';
    }
    if (to) {
      const a = Math.atan2(-(to[0] - pl.x), -(to[1] - pl.z)) - pl.yaw, d = Math.hypot(to[0] - pl.x, to[1] - pl.z);
      needle.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; name += d < 4 ? ': here' : `: ${Math.round(d)} blocks`;
    } else needle.style.transform = `rotate(${Math.round((game.time * 400) % 360)}deg)`;
    if (name !== said) label.textContent = said = name;
  };

  const prevHud = ui.updateHUD.bind(ui);
  ui.updateHUD = (dt) => {
    prevHud(dt);
    const t = game.interaction && game.interaction.target, pl = game.player;
    let key = null, text = '';
    if (t && t.type === 'block' && t.id === B.wooden_sign && !ui.isOpen) { const k = t.x + ',' + t.y + ',' + t.z, tile = game.tiles.get(k); if (tile && tile.type === 'sign' && tile.text) { key = k; text = tile.text; } }
    if (key !== shownKey) { shownKey = key; signEl.textContent = text; signEl.classList.toggle('on', !!key); }
    if (pl) { const h = pl.held(); compass(dt, pl, h ? ITEMS[h.id] : null); }
  };
}
