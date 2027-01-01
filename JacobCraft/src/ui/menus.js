// Title screen, world selection, settings, help, pause and death overlays.
import { el } from './ui.js';
import { TS } from '../gfx/texgen.js';
import { texLayer } from '../world/blocks.js';
import { openCustomizer, characterStand } from './customize.js';

const SPLASHES = [
  'Now with weather!', 'Mammoth-sized!', 'Ray traced-ish!', 'Mind the Frost Wyrm!', 'Made of blocks!', 'Also try fishing!',
  'Dragons are real!', 'Is that a whistle?', 'Kabloo!', 'Beware the Tide Horn!', 'Now with rockets!', 'Something big is coming!', 'Sunsets included!', '100% original creatures!', 'Watch out for lightning!', 'Village life!',
  'Ancient forests await!', 'Hello, Jacob!', 'Volumetric clouds!', 'Lava glows!', 'Wizards know things!', 'Dig straight down? No!',
];

// Title logo: grass-topped stone letters with a dark extrusion. The canvas is sized from the measured text so
// no letter is ever clipped (the old fixed-width canvas cut off the "J").
export function makeLogo(texData, text = 'JACOB CRAFT') {
  const texCanvas = (name, scale) => {
    const pc = document.createElement('canvas'); pc.width = TS; pc.height = TS;
    const pctx = pc.getContext('2d');
    const img = pctx.createImageData(TS, TS);
    const off = texLayer(name) * TS * TS * 4;
    for (let i = 0; i < TS * TS * 4; i++) img.data[i] = texData.albedo[off + i];
    pctx.putImageData(img, 0, 0);
    const big = document.createElement('canvas'); big.width = TS * scale; big.height = TS * scale;
    const bctx = big.getContext('2d'); bctx.imageSmoothingEnabled = false; bctx.drawImage(pc, 0, 0, TS * scale, TS * scale);
    return big;
  };
  const FONT = 'bold 180px Silkscreen, "VT323", monospace';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = FONT; probe.textBaseline = 'middle';
  const m = probe.measureText(text);
  const ext = 24, pad = 20;
  const textW = Math.ceil(Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width)));
  const asc = Math.ceil(m.actualBoundingBoxAscent), desc = Math.ceil(m.actualBoundingBoxDescent);
  const W = textW + pad * 2 + ext, H = asc + desc + pad * 2 + ext;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.font = FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x = (W - ext) / 2, y = pad + asc;
  // soft back glow
  ctx.shadowColor = 'rgba(255, 210, 120, 0.35)'; ctx.shadowBlur = 28;
  ctx.fillStyle = '#000'; ctx.fillText(text, x, y + ext * 0.5);
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  // extrusion
  for (let d = ext; d > 0; d--) {
    const k = 14 + d * 2;
    ctx.fillStyle = `rgb(${k},${k},${k + 6})`;
    ctx.fillText(text, x + d * 0.55, y + d);
  }
  ctx.lineWidth = 13; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0d0d10'; ctx.strokeText(text, x, y);
  // stone body
  ctx.fillStyle = ctx.createPattern(texCanvas('stone', 6), 'repeat'); ctx.fillText(text, x, y);
  // grass cap on the upper part of every letter
  const cap = document.createElement('canvas'); cap.width = W; cap.height = H;
  const cc = cap.getContext('2d');
  cc.font = FONT; cc.textAlign = 'center'; cc.textBaseline = 'middle';
  cc.fillStyle = '#fff'; cc.fillText(text, x, y);
  cc.globalCompositeOperation = 'source-in';
  const grass = texCanvas('moss', 6);
  cc.fillStyle = cc.createPattern(grass, 'repeat');
  cc.fillRect(0, y - asc - 4, W, (asc + desc) * 0.34);
  cc.fillStyle = 'rgba(0,0,0,0)';
  ctx.drawImage(cap, 0, 0);
  // light from above, shade below
  const g = ctx.createLinearGradient(0, y - asc, 0, y + desc);
  g.addColorStop(0, 'rgba(255,255,255,0.32)'); g.addColorStop(0.45, 'rgba(255,255,255,0.0)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = g; ctx.globalCompositeOperation = 'source-atop'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  c.className = 'logoCanvas';
  return c;
}

const BUGS = 'https://github.com/Loxnezzz/Jacob-Craft-Game/issues';

const WHATS_NEW = [
  ['Character Maker', 'A whole new character screen: 56 ready-made looks, 300 pieces to mix, heights, hair dye, and a Paint page where you draw on your skin pixel by pixel. New players start here.'],
  ['Report a Bug', 'Something broken? Press Report a Bug on the title screen or the pause menu and tell us about it.'],
  ['Kabloo Walks Properly', 'It tiptoes on its three feet, leans, nods, and lets its lid and fuse bounce along.'],
  ['Pigs and Sheep', 'You always have some nearby now. When there are none around, a herd wanders in.'],
  ['Real Cuts of Meat', 'Ribs and ham from pigs, lamb chops and leg of lamb from sheep, T-bones from cows, wings from chickens, and boar from wild boars. Each one has a cooked version, and there are sausages too.'],
  ['Blocky Fire', 'Explosions, dragon fire and rockets burn in chunky pixel flames and leave pixel smoke behind.'],
  ['Better Nights and Sunsets', 'Nights are a deep moonlit blue instead of nearly black, and sunsets no longer shine through hills.'],
  ['Faster Again', 'The game starts sooner, and flying over new land stutters much less.'],
  ['Two Games in One', 'Everything from the other Jacob Craft is in here now: its places, bosses, pets, tools and little touches, together in one game.'],
  ['Kabloo', 'Tall, blue and much too friendly. It sneaks up, whistles like a kettle, lifts its lid and blows you into the air. Step back while it whistles and it calms down again.'],
  ['The Sunken Pyramid', 'A huge tomb under the desert with traps, hidden rooms and Ankhuret, the king who would not sleep. In NEW worlds. Type /locate pyramid to find one.'],
  ['Champions', 'Rare monsters with crowns and names. They fight hard and drop Wayfinder Shards for the Lair Compass, which leads you to the great beasts.'],
  ['Nicer Creatures', 'Wolves, foxes, pigs, bats, fish, dolphins, wraiths, scorpions and many more were redrawn. The Mammoth and the Behemoth look much meaner.'],
  ['Emotes', 'Press B to wave, dance, cheer, clap, point, bow, sit or laugh. Villagers wave back and your friends see it too.'],
  ['More Creatures', 'Owls, parrots, camels you can ride, goats, dolphins, glowing jellyfish, the white Glimmerstag and more. Watch out for whatever stands at the edge of the light.'],
  ['New Gear', 'Shotgun, TNT launcher, three knives, the khopesh and the scarab shield.'],
  ['Home Comforts', 'Rails, colored beds, chimneys with smoke, hearths, signs you can write on, shelves, lanterns and glass panes. A torch in your hand lights the way.'],
  ['Livelier Villages', 'Cosier houses, neighbours who stop to chat, and a Hearthwarden who keeps them safe.'],
  ['Easier Crafting', 'The recipe book shows recipes as you find things, with a page for smelting. Drag a stack across slots to share it out.'],
  ['Your Journal', 'Press J. A big web of 73 goals tells the story of the five old hearts and shows you what you could do next, with rewards to claim. Go in any order you like, or follow the list. It also draws the creatures you meet, remembers the places you find and has room for your own notes.'],
  ['An Ending', 'Free all five great beasts, build the Worldheart Keystone and use it on a Runic Altar. What you get at the end is worth looking after.'],
  ['People to Meet', 'Seventeen characters live in castles, lighthouses, treehouses, airstrips, mineshafts and more. Right click to talk. Ask questions, do jobs for rewards and look at their shops. A yellow ! means they need help. They live in land you have not explored yet.'],
  ['Shields', 'Six of them. The best ones freeze, burn, throw lightning or bounce arrows back. Put one in the shield slot and hold F, or right click with a sword. Block at the last moment and you take no damage at all.'],
  ['Glasses', 'Craft sunglasses, heart glasses, star glasses and more. They go in the helmet slot, and some have a little power.'],
  ['Night Vision Goggles', 'Wear them and press N. Dark caves turn bright and green.'],
  ['Binoculars', 'Hold right click to look far away and scroll to zoom. They show what you are looking at and how far it is.'],
  ['So Much Food', 'Pizza, burgers, sushi, ice cream, donuts, pies and lots more, plus a cake you can put down and share. Look under Food in the recipe book.'],
  ['Stormjaw, the Thunder King', 'A brand new giant. Beat the Thunder Drum under open sky, or type /kit to get one. When it charges up, shoot its glowing throat. Keep it far from your house!'],
  ['New Places', 'Castles, pirate ships, lighthouses, windmills, treehouses, jungle temples, igloos, pagodas, dungeons, islands in the sky and more, all with loot. They are in NEW worlds. Type /locate castle to find one.'],
  ['New Creatures', 'Eighteen of them: elephants, giraffes, bears, sharks, pirates, cursed knights and friends. Tame a fox with berries or a red panda with an apple.'],
  ['New Biomes', 'Cherry groves, lavender fields, maple woods, flower meadows, mushroom glades and starlight groves, and far fewer volcanoes. Caves are bigger and hold much more ore. In NEW worlds.'],
  ['Skins', 'Thirty-two ready-made skins, or drop in a Minecraft skin or a picture of one. Your character stands on the title screen now.'],
  ['Dragons', 'Redrawn from horns to tail, in new colors.'],
  ['Emerald Armor', 'A full set with tools to match. Wear all of it for luckier mining.'],
  ['Much Faster', 'Chromebook graphics draw about half as many shapes as before, and new sounds no longer make the game hitch. Turn it on in Settings, Video.'],
  ['Safe Starts', 'New worlds always start you on open ground, and so does coming back to life.'],
  ['Sound Sliders', 'Footsteps are much quieter, and Settings, Audio has its own sliders for footsteps and mobs.'],
  ['Villages', 'Every house has a proper closed roof, and the paths are paved streets. Fixed in your old worlds too.'],
  ['Crash Landings', 'Hit the ground fast in a plane and it goes up like a pile of TNT.'],
  ['Sky and Title Screen', 'Bluer skies, pink dawns and peach sunsets. The title screen plays a film instead of building a world, so it no longer lags.'],
  ['Play With Friends', 'Open your world to friends from the pause menu. Tabs on the same computer find each other by themselves, and a friend on the same Wi-Fi joins with a code. Build, fight bosses, trade and sleep together.'],
  ['Planes', 'The Skyhopper biplane and the Thunderjack warbird. Build one from engines, wings and a propeller, or find one at an airstrip or crash site in land you have not explored yet.'],
  ['Your Character', 'Customize Character on the title screen: skin, hair, eyes, clothes, ready-made looks, or your own skin picture. Players and hands are proper blocky pixel people now.'],
  ['Armor', 'Every set has its own shape and colors, and boss armor like Wyrmscale and Behemoth stands out. The inventory shows what you are holding.'],
  ['Spawn Eggs', 'Fifty-nine of them, one for each creature. Find them in the creative inventory.'],
  ['Smoother', 'New Chromebook graphics, caves you cannot see are skipped, and Auto Smooth adjusts the sharpness by itself.'],
  ['Creatures', 'Villagers, animals and monsters all redrawn, with faces that blink and glance around, fur and wool. They aim, graze and rear up the right way round.'],
  ['Modern Firearms', 'The full-auto Ironstorm AR and the Skybreaker RPG. Left click fires, right click aims, R reloads. Type /kit in chat to try them.'],
  ['Kaiju', 'The first giant: blow the Tide Horn under open sky and face Reefmaw, the Walking Reef: twenty blocks of coral, claws and lure-light. Shoot the lure!'],
  ['Sound', 'Rebuilt gunfire, explosions, creature voices, footsteps and impacts, with muffled distance and rolling echoes.'],
  ['Weapons', 'Crossbows, throwable spears, daggers, maces and fully reworked bows with real draw animations and arrow physics.'],
  ['Flintlocks', 'The Emberlock Pistol and Thunder Blunderbuss — loud, smoky, and fed with Iron Shot and Gunpowder.'],
  ['Gunpowder & TNT', 'Mine Brimstone and Niter, mix your own Gunpowder, and blow things up (responsibly).'],
  ['Alchemy', 'Brew healing, swiftness, strength, fire resistance, night vision and water breathing at the Alchemy Table.'],
  ['Runic Altar', 'Enchant gear with experience levels and Glow Dust. XP orbs now drop from creatures and ores.'],
  ['Building', '50+ new blocks: polished stone, roof shingles, plaster, glazed tiles, stained glass and real furniture you can sit on.'],
  ['Feel', 'New first-person hands, hit-stop, flinches, impact effects, damage direction and a richer soundscape with real birds.'],
  ['Atmosphere', 'Biome-tinted fog, dawn valley mist, sun glare, butterflies by day and fireflies by night.'],
];

export class Menus {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.el = null;
  }
  clear() { if (this.el) this.el.remove(); this.el = null; }
  base(withLogo = true) {
    this.clear();
    const m = this.el = el('div', '', this.root); m.id = 'menu';
    el('div', 'shade', m);
    if (withLogo) {
      const wrap = el('div', '', m); wrap.id = 'logo';
      wrap.appendChild(this.logo || (this.logo = makeLogo(this.app.renderer.texData)));
      el('div', 'tagline', wrap, 'A VOXEL ADVENTURE');
      const sp = el('div', '', wrap); sp.id = 'splash'; sp.textContent = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];
    }
    return m;
  }

  title() {
    // fonts may still be loading on first boot: rebuild the logo once they are ready so it measures correctly
    if (!this._fontsReady && document.fonts) { document.fonts.ready.then(() => { this._fontsReady = true; this.logo = null; if (this.app.mode === 'menu' && this.el && this.el.querySelector('#logo')) this.title(); }); }
    const m = this.base(true);
    m.classList.add('titleScreen');
    const b = el('div', 'mbtns', m);
    const btn = (parent, label, fn, cls = '') => { const x = el('button', 'btn ' + cls, parent, label); x.onclick = () => { this.app.audio.init(); this.app.audio.play('click'); fn(); }; return x; };
    btn(b, '<span class="ico">▶</span> Play', () => this.worlds(), 'primary big');
    this.app.hostNext = false;
    btn(b, 'Multiplayer', () => this.app.mp.title());
    const row = el('div', 'brow', b);
    btn(row, 'Customize Character', () => openCustomizer(this, () => this.title()), 'narrowOnly');
    characterStand(this, m, () => this.title());
    btn(row, 'Settings', () => this.settings(() => this.title()));
    const row2 = el('div', 'brow', b);
    btn(row2, 'How to Play', () => this.help(() => this.title()), 'ghost');
    btn(row2, "What's New", () => this.whatsNew(() => this.title()), 'ghost');
    btn(row2, 'Report a Bug', () => this.reportBug(() => this.title()), 'ghost');
    const f = el('div', 'mfoot', m);
    el('span', '', f, 'Jacob Craft · v1.4 “The Showtime Update”');
    el('span', '', f, 'An original voxel adventure');
  }

  whatsNew(back) {
    const m = this.base(false);
    const d = el('div', 'dialog wide', m);
    el('h2', '', d, "What's New in 1.4: The Showtime Update");
    const g = el('div', 'news', d);
    for (const [t, txt] of WHATS_NEW) { const c = el('div', 'item', g); el('b', '', c, t); el('p', '', c, txt); }
    const btns = el('div', 'btns', d);
    el('button', 'btn', btns, 'Back').onclick = back;
  }

  async worlds() {
    const m = this.base(false);
    const d = el('div', 'dialog', m);
    el('h2', '', d, 'Select World');
    const list = el('div', 'wlist', d);
    let sel = null;
    const worlds = await this.app.db.listWorlds();
    if (!worlds.length) el('p', '', list, 'No worlds yet — create one!');
    for (const w of worlds) {
      const row = el('div', 'w', list);
      const info = el('div', '', row);
      el('div', 'nm', info, escapeHtml(w.name));
      el('div', 'meta', info, `${w.gamemode === 'creative' ? 'Creative' : 'Survival'} · seed ${escapeHtml(String(w.seedText))} · ${w.lastPlayed ? new Date(w.lastPlayed).toLocaleString() : 'new'}`);
      row.onclick = () => { [...list.children].forEach(c => c.classList.remove('sel')); row.classList.add('sel'); if (sel !== w) calm(); sel = w; play.disabled = false; del.disabled = false; };
      row.ondblclick = () => this.app.playWorld(w);
    }
    const btns = el('div', 'btns', d);
    const play = el('button', 'btn', btns, 'Play Selected'); play.disabled = true;
    play.onclick = () => sel && this.app.playWorld(sel);
    el('button', 'btn', btns, 'Create New World').onclick = () => this.create();
    const btns2 = el('div', 'btns', d);
    const del = el('button', 'btn danger', btns2, 'Delete'); del.disabled = true;
    let armed = null, disarm = 0;
    const calm = () => { armed = null; clearTimeout(disarm); del.textContent = 'Delete'; };
    del.onclick = async () => {
      if (!sel) return;
      // ask on the button itself: browser pop-ups are blocked when the game runs inside another page
      if (armed !== sel) { armed = sel; del.textContent = `Really delete "${sel.name}" forever?`; clearTimeout(disarm); disarm = setTimeout(calm, 4000); return; }
      clearTimeout(disarm);
      await this.app.db.deleteWorld(sel.id);
      this.worlds();
    };
    el('button', 'btn', btns2, 'Back').onclick = () => this.title();
  }

  create() {
    const m = this.base(false);
    const d = el('div', 'dialog', m);
    el('h2', '', d, 'Create New World');
    const l1 = el('label', '', d, 'World Name');
    const name = el('input', '', l1); name.type = 'text'; name.value = 'New World';
    const l2 = el('label', '', d, 'Seed (leave blank for random)');
    const seed = el('input', '', l2); seed.type = 'text'; seed.placeholder = 'e.g. jacob';
    const l3 = el('label', '', d, 'Game Mode');
    const mode = el('select', '', l3);
    mode.innerHTML = '<option value="survival">Survival — gather, craft, survive</option><option value="creative">Creative — unlimited blocks, flight</option>';
    for (const inp of [name, seed]) {
      inp.addEventListener('focus', () => { this.app.input.textFocus = true; });
      inp.addEventListener('blur', () => { this.app.input.textFocus = false; });
    }
    const btns = el('div', 'btns', d);
    el('button', 'btn', btns, 'Create World').onclick = () => {
      this.app.input.textFocus = false;
      this.app.createWorld(name.value.trim() || 'New World', seed.value.trim(), mode.value, !this.app.settings.introSeen);
    };
    el('button', 'btn', btns, 'Cancel').onclick = () => this.worlds();
    setTimeout(() => name.focus(), 50);
  }

  settings(back, tab = this._setTab || 'video') {
    this._setTab = tab;
    const m = this.base(false);
    const d = el('div', 'dialog wide', m);
    el('h2', '', d, 'Settings');
    const S = this.app.settings;
    const tabs = el('div', 'tabs', d);
    for (const [k, l] of [['video', 'Video'], ['audio', 'Audio'], ['controls', 'Controls'], ['gameplay', 'Gameplay'], ['access', 'Accessibility']]) {
      const t = el('button', 'tab' + (k === tab ? ' on' : ''), tabs, l);
      t.onclick = () => { this.app.audio.play('click'); this.settings(back, k); };
    }
    const grid = el('div', 'setting', d);
    const range = (label, key, min, max, step, fmt = (v) => v, done) => {
      const l = el('label', '', grid);
      const t = el('span', '', l);
      const r = el('input', '', l); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = S[key];
      const upd = () => { t.textContent = `${label}: ${fmt(+r.value)}`; };
      upd();
      r.oninput = () => { S[key] = +r.value; upd(); this.app.applySettings(); };
      if (done) r.onchange = done;
    };
    const toggle = (label, key) => {
      const l = el('label', '', grid);
      const b = el('button', 'btn small', l);
      const upd = () => { b.textContent = `${label}: ${S[key] ? 'ON' : 'OFF'}`; };
      upd();
      b.onclick = () => { S[key] = !S[key]; upd(); this.app.applySettings(); };
    };
    const choice = (label, key, opts) => {
      const l = el('label', '', grid);
      const b = el('button', 'btn small', l);
      const upd = () => { const o = opts.find(o => o[0] === S[key]) || opts[0]; b.textContent = `${label}: ${o[1]}`; };
      upd();
      b.onclick = () => { const i = opts.findIndex(o => o[0] === S[key]); S[key] = opts[(i + 1) % opts.length][0]; upd(); this.app.applySettings(key); };
    };
    const pct = (v) => Math.round(v * 100) + '%';
    if (tab === 'video') {
      choice('Graphics', 'quality', [['lite', 'Chromebook'], ['low', 'Fast'], ['medium', 'Fancy'], ['high', 'Shaders'], ['ultra', 'Ultra RTX']]);
      toggle('Auto Smooth', 'autoPerf');
      choice('Display', 'displayMode', [['windowed', 'Windowed'], ['borderless', 'Borderless Fullscreen'], ['fullscreen', 'Fullscreen']]);
      range('Render Distance', 'renderDistance', 4, 16, 1, (v) => v + ' chunks');
      range('Field of View', 'fov', 50, 110, 1);
      range('Resolution Scale', 'renderScale', 0.5, 1, 0.05, pct);
      choice('UI Scale', 'uiScale', [['auto', 'Auto'], [0.75, '75%'], [1, '100%'], [1.25, '125%'], [1.5, '150%'], [2, '200%']]);
      range('Brightness', 'brightness', 0.6, 1.6, 0.05, pct);
      toggle('Shadows', 'shadows');
      toggle('Volumetric Clouds', 'clouds');
      toggle('God Rays & Mist', 'volumetric');
      toggle('Reflections', 'ssr');
      toggle('Sun Glare', 'glare');
      toggle('View Bobbing', 'viewBob');
      toggle('Show FPS', 'showFps');
    } else if (tab === 'audio') {
      range('Master Volume', 'master', 0, 1, 0.05, pct);
      range('Music', 'music', 0, 1, 0.05, pct);
      const hear = (k) => () => { this.app.audio.init(); this.app.audio.example(k); };
      range('Sound Effects', 'sfx', 0, 1, 0.05, pct, hear('sfx'));
      range('Footsteps', 'steps', 0, 1, 0.05, pct, hear('steps'));
      range('Mobs', 'mobs', 0, 1, 0.05, pct, hear('mobs'));
      range('Birds, Wind & Weather', 'ambient', 0, 1, 0.05, pct);
    } else if (tab === 'controls') {
      range('Mouse Sensitivity', 'sensitivity', 0.2, 3, 0.05, pct);
      toggle('Invert Mouse', 'invertY');
      const kb = el('div', 'keybinds', d);
      const NAMES = { forward: 'Walk Forward', back: 'Walk Backward', left: 'Strafe Left', right: 'Strafe Right', jump: 'Jump / Swim', sneak: 'Sneak', sprint: 'Sprint', inventory: 'Inventory', drop: 'Drop Item', reload: 'Reload Gun', aim: 'Aim (hold)', block: 'Shield Up (hold)', nightVision: 'Night Vision On/Off', journal: 'Journal', emote: 'Emotes', chat: 'Chat', command: 'Command', perspective: 'Camera View', hideHud: 'Hide HUD', debug: 'Debug Info' };
      const binds = this.app.input.binds;
      const pretty = (c) => c.replace(/^Key/, '').replace(/^Digit/, '').replace('ControlLeft', 'L-Ctrl').replace('ShiftLeft', 'L-Shift').replace('Space', 'Space');
      for (const k in NAMES) {
        const r = el('div', 'kb', kb);
        el('span', '', r, NAMES[k]);
        const b = el('button', 'btn small', r, pretty(binds[k]));
        b.onclick = () => {
          b.textContent = '> press a key <'; b.classList.add('listen');
          const h = (e) => {
            e.preventDefault(); e.stopPropagation();
            removeEventListener('keydown', h, true);
            if (e.code !== 'Escape') { binds[k] = e.code; S.binds = Object.assign({}, binds); this.app.saveSettings(); }
            this.settings(back, 'controls');
          };
          addEventListener('keydown', h, true);
        };
      }
      const rb = el('div', 'btns', d);
      el('button', 'btn small', rb, 'Reset Keys').onclick = () => { S.binds = null; this.app.applySettings(); this.settings(back, 'controls'); };
    } else if (tab === 'gameplay') {
      choice('Difficulty', 'difficulty', [['peaceful', 'Peaceful'], ['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]);
      toggle('Impact Effects (stylized blood)', 'blood');
      toggle('Show Coordinates', 'coords');
      toggle('Journal Note on Screen', 'journalNote');
      toggle('Item Tooltips', 'tooltips');
      toggle('Auto-save every 2 min', 'autosave');
    } else {
      range('Camera Shake', 'shake', 0, 1, 0.05, pct);
      toggle('Screen Flashes', 'flashes');
      toggle('Hurt Camera Tilt', 'hurtTilt');
      toggle('Sound Captions', 'captions');
      toggle('High-Contrast Crosshair', 'contrastCrosshair');
    }
    const btns = el('div', 'btns', d);
    el('button', 'btn', btns, 'Done').onclick = () => { this.app.saveSettings(); back(); };
  }

  help(back) {
    const m = this.base(false);
    const d = el('div', 'dialog', m);
    el('h2', '', d, 'How to Play');
    const h = el('div', 'help', d);
    h.innerHTML = `
<p><b>WASD</b> move · <b>Space</b> jump/swim · <b>Shift</b> sneak · <b>Ctrl</b> or double-tap W sprint</p>
<p><b>Left click</b> mine / attack (hold to break blocks)</p>
<p><b>Right click</b> place blocks, use items, open doors & chests, eat (hold)</p>
<p><b>1–9 / wheel</b> hotbar · <b>E</b> inventory & recipe book · <b>Q</b> drop</p>
<p><b>J</b> your journal: the story, a web of goals with rewards, creatures, places and notes. Follow a goal and an arrow shows the way</p>
<p><b>B</b> emotes: wave, dance, cheer, sit and more. Villagers wave back</p>
<p><b>T</b> chat · <b>/</b> commands · <b>F3</b> debug · <b>F5</b> camera · <b>F1</b> hide HUD · <b>Esc</b> pause</p>
<p><b>Creative:</b> double-tap Space to fly, middle-click to pick blocks</p>
<p><b>Getting started:</b> punch a tree for logs → craft planks & sticks → a crafting table → wooden pickaxe → stone tools. Build a shelter before your first night!</p>
<p><b>Crafting:</b> open the inventory (E) and click any recipe in the recipe book to fill the grid automatically. Shift-click to craft in bulk.</p>
<p><b>Smelting:</b> furnaces turn raw ores into ingots, sand into glass and raw food into cooked meals.</p>
<p><b>Friends:</b> press Esc and choose Play With Friends to open your world. On the same computer, open the game in a second tab, then Multiplayer, then Join. On the same Wi-Fi, use Invite a Friend and swap codes. Say <b>/tp</b> and a name to go to a friend. Everyone has to be in bed to skip the night.</p>
<p><b>Planes:</b> right click to get in. <b>W</b> faster, <b>S</b> slower, <b>mouse</b> or <b>A D</b> steer, <b>Space</b> climb, <b>left click</b> guns, <b>Shift</b> get out (hold it in the air for a parachute). <b>/locate airstrip</b> finds one.</p>
<p><b>Giants:</b> <b>/kit</b> gives you the guns, the Tide Horn (Reefmaw) and the Thunder Drum (Stormjaw). Use them under open sky, away from your house. Shoot the part that glows.</p>
<p><b>Finding things:</b> <b>/locate castle</b> works with castle, pirate ship, lighthouse, windmill, treehouse, jungle temple, igloo, pagoda, sky island, dungeon, village, and with biomes such as cherry grove. Settings, Gameplay, Show Coordinates puts your position on screen.</p>
<p><b>Your look:</b> Customize Character on the title screen or the pause menu. Drop a Minecraft skin, or a picture of one, onto it.</p>
<p><b>Running slowly?</b> Settings, Video, Graphics: Chromebook, then turn the render distance down.</p>
<p><b>Weather:</b> storms roll in, lightning can strike nearby, snow falls in cold lands — the world reacts.</p>
<p><b>Explore:</b> ancient forests, frozen peaks, badlands, jungles, swamps and volcanic wastes hide villages, castles, pirate ships, wizards and ruins — and five legendary bosses.</p>`;
    const btns = el('div', 'btns', d);
    el('button', 'btn', btns, 'Back').onclick = back;
  }

  loading(text = 'Generating terrain…') {
    const m = this.base(false);
    m.style.background = 'rgba(10,8,6,0.85)';
    const d = el('div', '', m); d.id = 'loading';
    d.style.background = 'transparent';
    this.loadText = el('div', '', d, text);
    const bar = el('div', 'bar', d);
    this.loadBar = el('i', '', bar);
  }
  setLoading(f, text) { if (this.loadBar) this.loadBar.style.width = Math.round(f * 100) + '%'; if (text && this.loadText) this.loadText.textContent = text; }

  pause() {
    this.clear();
    const m = this.el = el('div', '', this.root); m.id = 'menu';
    m.style.background = 'rgba(0,0,0,0.45)';
    const d = el('div', 'mbtns', m); d.style.marginTop = '18vh';
    const net = this.app.game.net;
    el('h2', '', d, net ? 'Menu' : 'Game Paused').style.cssText = 'font:28px Silkscreen,monospace;text-align:center;margin:0 0 10px;text-shadow:2px 2px 0 #000';
    if (net) el('p', 'mpGoesOn', d, 'The world keeps going while this menu is open.');
    el('button', 'btn', d, 'Back to Game').onclick = () => this.app.resume();
    el('button', 'btn', d, 'Journal').onclick = () => { this.clear(); this.app.game.state = 'playing'; this.app.ui.openJournal(); };
    el('button', 'btn', d, net ? `Players (${net.players.size + 1})` : 'Play With Friends').onclick = () => this.app.mp.hosting();
    el('button', 'btn narrowOnly', d, 'Customize Character').onclick = () => openCustomizer(this, () => this.pause());
    characterStand(this, m, () => this.pause());
    el('button', 'btn', d, 'Settings').onclick = () => this.settings(() => this.pause());
    el('button', 'btn', d, 'How to Play').onclick = () => this.help(() => this.pause());
    el('button', 'btn', d, 'Report a Bug').onclick = () => this.reportBug(() => this.pause());
    el('button', 'btn', d, net && net.client ? 'Leave Game' : 'Save & Quit to Title').onclick = () => this.app.quitToTitle();
  }

  // where to tell us that something is broken. The form on GitHub opens with the version and graphics filled in.
  reportBug(back) {
    const m = this.base(false), d = el('div', 'dialog', m), S = this.app.settings, g = this.app.game;
    el('h2', '', d, 'Report a Bug');
    el('p', '', d, 'Found something broken? Tell us what happened and what you were doing. A screenshot helps a lot!');
    el('p', '', d, 'The report goes on a public page, so leave out your real name and anything private. You need a free GitHub account to send it.');
    const info = `Version 1.4, ${S.quality} graphics, view distance ${S.renderDistance ?? '?'}, screen ${innerWidth}x${innerHeight}${g && g.world && g.meta ? ', seed ' + g.meta.seedText : ''}`;
    el('p', 'bugInfo', d).textContent = info;
    const btns = el('div', 'btns', d), a = el('a', 'btn primary', btns, 'Open the Bug Page');
    a.href = `${BUGS}/new?template=bug.yml&details=${encodeURIComponent(info)}`; a.target = '_blank'; a.rel = 'noopener';
    a.style.cssText = 'text-decoration:none;text-align:center;display:block';
    const c = el('button', 'btn', btns, 'Copy Page Link');
    c.onclick = async () => { try { await navigator.clipboard.writeText(BUGS); c.textContent = 'Copied!'; } catch (e) { c.textContent = BUGS.replace('https://', ''); } };
    el('button', 'btn', btns, 'Back').onclick = back;
  }

  // a short notice with one way on
  message(title, text, back) {
    const m = this.base(false), d = el('div', 'dialog', m);
    el('h2', '', d).textContent = title; el('p', '', d).textContent = text; d.lastChild.style.textAlign = 'center';
    el('button', 'btn', el('div', 'btns', d), 'OK').onclick = back;
  }

  death(msg) {
    this.clear();
    const m = this.el = el('div', '', this.root); m.id = 'death';
    el('h1', '', m, 'You Died!');
    el('p', '', m, escapeHtml(msg || ''));
    const b = el('div', 'mbtns', m); b.style.marginTop = '20px';
    el('button', 'btn', b, 'Respawn').onclick = () => this.app.respawn();
    el('button', 'btn', b, 'Title Screen').onclick = () => this.app.quitToTitle();
  }
}

export function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
