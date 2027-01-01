// Jacob Craft bootstrap: creates subsystems, runs the title screen and the game loop.
import { playIntro } from './ui/intro.js';
import { Renderer } from './gfx/renderer.js';
import { EntityRenderer } from './gfx/entityRenderer.js';
import { PrecipRenderer } from './gfx/precip.js';
import { IconFactory } from './ui/icons.js';
import { UI } from './ui/ui.js';
import { Menus } from './ui/menus.js';
import { Backdrop } from './ui/backdrop.js';
import { Input } from './game/input.js';
import { Audio } from './audio/audio.js';
import { SaveDB } from './game/save.js';
import { Game } from './game/game.js';
import { hashString } from './core/noise.js';
import { installExtensions } from './game/extensions.js';
import { Multiplayer } from './ui/multiplayer.js';
import { openCustomizer } from './ui/customize.js';
import { DEFAULT_BINDS } from './game/input.js';
import { PerfKeeper, suggestGraphics } from './game/perf.js';

const DEFAULT_SETTINGS = {
  renderDistance: 8, quality: 'high', fov: 75, sensitivity: 1, invertY: false,
  master: 0.8, music: 0.45, sfx: 1, ambient: 0.8, steps: 0.35, mobs: 1, showFps: true, coords: false, journalNote: true, clouds: true, shadows: true, volumetric: true, ssr: true, viewBob: true, blood: true,
  displayMode: 'windowed', uiScale: 'auto', renderScale: 1, brightness: 1, glare: true, autoPerf: true, perfSet: 0,
  difficulty: 'normal', tooltips: true, autosave: true,
  shake: 1, flashes: true, hurtTilt: true, captions: false, contrastCrosshair: false, binds: null,
  playerName: 'Jacob', look: null,
};

class App {
  constructor() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS);
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem('jc_settings') || '{}'), JSON.parse(sessionStorage.getItem('jc_me') || '{}')); } catch (e) { /* ignore */ }
    this.mode = 'boot';
    this.last = performance.now();
  }

  async init() {
    const boot = document.getElementById('boot');
    const status = (t) => { boot.innerHTML = `Jacob Craft<small>${t}</small>`; };
    status('Starting renderer…');
    await new Promise(r => setTimeout(r, 20));
    const canvas = document.getElementById('gl');
    try {
      this.renderer = new Renderer(canvas, this.settings.quality);
    } catch (e) {
      status('Sorry — this browser could not start WebGL2: ' + e.message);
      throw e;
    }
    if (!this.settings.perfSet) { // first start of this version: match the graphics to the computer, once
      this.settings.perfSet = 1;
      const s = suggestGraphics(this.renderer.gpuName);
      if (s) { this.settings.quality = s.quality; this.settings.renderDistance = Math.min(this.settings.renderDistance, s.renderDistance); this.picked = true; }
    }
    this.renderer.setQuality(this.settings.quality);
    status('Painting items…');
    await new Promise(r => setTimeout(r, 10));
    this.icons = new IconFactory(this.renderer.texData).build();
    this.er = new EntityRenderer(this.renderer, this.icons);
    this.precip = new PrecipRenderer(this.renderer);
    this.input = new Input(canvas);
    this.audio = new Audio();
    this.db = new SaveDB();
    await this.db.open().catch(e => console.warn('IndexedDB unavailable', e));
    this.game = new Game({ renderer: this.renderer, er: this.er, precip: this.precip, audio: this.audio, input: this.input, icons: this.icons, db: this.db, settings: this.settings });
    this.ui = new UI(this.game, this.icons);
    this.game.ui = this.ui;
    this.menus = new Menus(this);
    this.game.showDeath = (msg) => { this.input.unlock(); this.menus.death(msg); };
    this.ui.saveSettings = () => this.saveSettings();
    this.game.onScreenClose = () => { if (this.mode === 'game') this.input.lock(); };
    this.game.onChatClose = () => { if (this.mode === 'game') this.input.lock(); };
    installExtensions(this.game);
    this.perf = new PerfKeeper(this);
    this.mp = new Multiplayer(this);
    this.ui.setHudVisible(false);

    this.input.onLockChange = (locked) => {
      if (!locked && this.mode === 'game' && this.game.state === 'playing' && !this.ui.isOpen && !this.ui.chatOpen && !this.game.player.dead) this.pause();
    };
    canvas.addEventListener('mousedown', () => {
      this.audio.init();
      if (this.mode === 'game' && this.game.state === 'playing' && !this.ui.isOpen && !this.ui.chatOpen && !this.game.player.dead) this.input.lock();
    });
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.mode === 'game' && this.game.state === 'paused' && !this.ui.isOpen) { e.preventDefault(); this.resume(); }
    });
    addEventListener('beforeunload', () => { if (this.mode === 'game') this.game.saveWorld(true); });
    window.jc = this; // debug handle
    addEventListener('resize', () => this.applyUIScale());
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && this.settings.displayMode !== 'windowed' && this._wantFs) { /* user left fullscreen with Esc: keep their preference for next launch */ } });
    this.applySettings();

    this.backdrop = new Backdrop(); this.backdrop.show(); this.mode = 'menu';
    // the very first time the game is opened, people set up their player before anything else
    const S = this.settings, first = !S.metPlayer && !S.look;
    if (!S.metPlayer) { S.metPlayer = 1; this.saveSettings(); }
    if (first) openCustomizer(this.menus, () => this.menus.title(), null, true); else this.menus.title();
    boot.remove();
    this.icons.fillIn();
    this.loop();
  }

  // two tabs share the saved settings, but each remembers who is playing in it
  saveSettings() {
    try { localStorage.setItem('jc_settings', JSON.stringify(this.settings)); } catch (e) { /* storage off or full */ }
    try { sessionStorage.setItem('jc_me', JSON.stringify({ playerName: this.settings.playerName, look: this.settings.look })); } catch (e) { /* storage off */ }
  }
  applySettings(changed) {
    const S = this.settings;
    if (this.renderer.quality !== S.quality) this.renderer.setQuality(S.quality);
    if ((this.renderer.userScale ?? 1) !== S.renderScale) { this.renderer.userScale = S.renderScale; this.renderer.resize(true); }
    if (this.game.world) { this.game.world.renderDistance = S.renderDistance; this.game.world.setFastLeaves(this.renderer.lite); }
    this.audio.setVolumes(S.master, S.music, S.sfx, S.ambient, S.steps, S.mobs);
    this.input.binds = Object.assign({}, DEFAULT_BINDS, S.binds || {});
    document.body.classList.toggle('hcCross', !!S.contrastCrosshair);
    document.body.classList.toggle('noTooltips', S.tooltips === false);
    this.applyUIScale();
    if (changed === 'displayMode') this.applyDisplayMode();
    this.saveSettings();
  }

  // UI scale: zoom the whole HTML layer; 'auto' follows the window height, and shrinks further on narrow windows so
  // the inventory screen (about 780px wide at 1x) always fits
  applyUIScale() {
    const S = this.settings;
    const kH = innerHeight >= 1500 ? 1.5 : innerHeight >= 1080 ? 1.25 : innerHeight < 520 ? 0.75 : innerHeight < 640 ? 0.85 : 1;
    const kW = Math.max(0.5, Math.floor(innerWidth / 780 * 20) / 20);
    const auto = Math.min(kH, kW), k = S.uiScale === 'auto' ? auto : +S.uiScale;
    const ui = document.getElementById('ui');
    if (ui.style.zoom !== String(k)) ui.style.zoom = k;
    const root = document.documentElement.style; root.setProperty('--ui-zoom', k); root.setProperty('--tz', Math.max(0.7, Math.min(1.3, k / auto)).toFixed(3));
    // menu windows (worlds, settings...) grow a little with the room there is
    root.setProperty('--dz', Math.max(1, Math.min(1.15, innerHeight / k / 680, innerWidth / k / 1000)).toFixed(3));
  }

  // Windowed / Borderless Fullscreen / Fullscreen (fullscreen also captures system keys where the browser allows it)
  applyDisplayMode() {
    const S = this.settings, de = document.documentElement;
    const kb = navigator.keyboard;
    if (S.displayMode === 'windowed') {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (kb && kb.unlock) kb.unlock();
      return;
    }
    const go = document.fullscreenElement ? Promise.resolve() : (de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : Promise.reject());
    go.then(() => {
      if (S.displayMode === 'fullscreen' && kb && kb.lock) kb.lock().catch(() => {});
      else if (kb && kb.unlock) kb.unlock();
    }).catch(() => {});
  }

  // ---------------- sessions ----------------
  async createWorld(name, seedText, gamemode, story = false) {
    if (!seedText) seedText = String(Math.floor(Math.random() * 2 ** 31));
    const seed = /^-?\d+$/.test(seedText) ? (Number(seedText) >>> 0) : hashString(seedText);
    const meta = { id: 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), name, seedText, seed, ver: 3, gamemode, created: Date.now(), lastPlayed: Date.now() };
    await this.db.putWorld(meta);
    if (story) { this.audio.init(); this.settings.introSeen = true; this.saveSettings(); this.story = playIntro(this); } // the first world comes with the story
    this.playWorld(meta);
  }

  async playWorld(meta) {
    this.menus.loading('Generating terrain…');
    this.backdrop.show(false);
    if (await this.enterWorld(meta, null) && this.hostNext) { this.hostNext = false; this.mp.host(); }
  }
  // play in a friend's world: say hello, then build it here from its seed and whatever has been changed since
  async joinWorld(net, me) {
    let h; try { h = await net.connect(me); } catch (e) { this.menus.message('Could not join', e.message, () => this.mp.title()); return; }
    this.menus.loading('Building terrain…');
    this.backdrop.show(false);
    await this.enterWorld({ id: null, name: h.world, seed: h.seed >>> 0, ver: h.ver === 3 || h.ver === 2 ? h.ver : 1, seedText: String(h.seedText).slice(0, 60), gamemode: h.gamemode, player: h.player, spawn: h.spawn, dayTime: h.time && h.time.t, day: h.time && h.time.d }, net);
  }
  async enterWorld(meta, net) {
    this.audio.init();
    if (this.settings.displayMode !== 'windowed' && !document.fullscreenElement) this.applyDisplayMode();
    this.mode = 'loading';
    try {
      await this.game.startWorld(meta, (f, n) => this.menus.setLoading(f, `Building terrain… (${n} chunks)`), net);
    } catch (e) {
      if (this.story) { this.story.close(); this.story = null; }
      if (e.message === 'left') return false;
      console.error(e);
      this.menus.setLoading(0, 'Failed to load world: ' + e.message);
      return false;
    }
    if (this.story) { this.story.ready(); await this.story.done; this.story = null; }
    this.menus.clear();
    this.backdrop.hide();
    this.mode = 'game';
    this.ui.setHudVisible(true);
    this.applySettings();
    this.perf.reset();
    if (this.picked) { this.picked = false; this.ui.toast('Chromebook graphics on', 'Picked to keep the game smooth. You can change it in Settings, Video.'); }
    this.input.lock();
    return true;
  }
  // the connection to the host ended
  kicked(why) {
    if (this.mode === 'menu') return;
    this.leaveGame();
    this.menus.message('Back to the title screen', why, () => this.menus.title());
  }
  leaveGame() {
    this.ui.closeChat();
    this.ui.closeScreen(true);
    this.game.stopWorld();
    this.ui.setHudVisible(false);
    this.input.unlock();
    this.backdrop.show(); this.mode = 'menu';
  }

  pause() {
    if (this.mode !== 'game') return;
    this.game.state = 'paused';
    this.menus.pause();
    this.game.saveWorld(true);
  }
  resume() {
    this.menus.clear();
    this.game.state = 'playing';
    this.input.lock();
  }
  respawn() {
    this.menus.clear();
    this.game.respawn();
    this.game.state = 'playing';
    this.input.lock();
  }
  async quitToTitle() {
    this.menus.loading('Saving world…');
    await this.mp.stop('The host closed the world.');
    await this.game.saveWorld(true).catch(e => console.warn(e));
    this.leaveGame();
    this.menus.title();
  }

  // ---------------- loop ----------------
  loop() {
    let lastRaf = 0;
    const tick = this.tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.rawDt = (now - this.last) / 1000; this.last = now;
      try { this.frame(dt); } catch (e) { console.error(e); }
      this.input.endFrame();
    };
    const raf = () => { this.lastRaf = lastRaf = performance.now(); tick(); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // fallback when rAF is throttled (hidden preview panes)
    setInterval(() => { if (performance.now() - lastRaf > 250) tick(); }, 33);
  }

  // friends are still playing when this tab is hidden and the browser has stopped drawing it
  backgroundTick() { const now = performance.now(); if (this.mode === 'game' && now - (this.lastRaf || 0) > 250 && now - this.last > 40) this.tick(); }

  frame(dt) {
    this.fpsAcc = (this.fpsAcc || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
    if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    if (this.mode === 'menu' || this.mode === 'loading') return;                                            // the backdrop looks after itself
    if (this.mode === 'game') {
      const g = this.game;
      g.update(dt);
      // nothing moves behind the open journal, so the picture of the world is not drawn again: easy on small computers
      const still = !g.net && (this.ui.screen === 'journal' || this.ui.screen === 'ending'); this.stillN = still ? (this.stillN || 0) + 1 : 0;
      if (!(g.net && document.hidden) && this.stillN < 3) g.render(dt);
      if (g.state === 'playing' && !still) this.perf.frame(this.rawDt);
      this.ui.updateHUD(dt);
      if (g.net) g.net.labels();
      this.ui.setFPS(`${Math.round(this.fps || 0)} fps`, this.settings.showFps);
      this.ui.setCoords(this.settings.coords && !this.ui.showDebug);
      if (this.ui.showDebug) this.ui.setDebug(this.debugText());
    }
  }

  debugText() {
    const g = this.game, p = g.player, w = g.world, r = this.renderer;
    const t = g.interaction.target;
    const W = g.weather;
    const hours = Math.floor(((g.dayTime + 0.25) % 1) * 24), mins = Math.floor((((g.dayTime + 0.25) % 1) * 24 % 1) * 60);
    return [
      `Jacob Craft  ${Math.round(this.fps || 0)} fps  quality: ${r.quality}${r.lite ? ' ' + Math.round(r.dyn * 100) + '%' : ''}`,
      `XYZ: ${p.x.toFixed(2)} / ${p.y.toFixed(2)} / ${p.z.toFixed(2)}`,
      `Chunk: ${Math.floor(p.x / 16)}, ${Math.floor(p.z / 16)}  loaded ${w.chunks.size}  drawn ${r.stats.drawn}  shadow ${r.stats.shadowDrawn}`,
      `Biome: ${g.currentBiome ? g.currentBiome.label : '?'}   Light: sky ${w.skyLight(p.x, p.eyeY, p.z)} block ${w.blockLight(p.x, p.eyeY, p.z)}`,
      `Day ${g.day + 1}  ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}   Weather: ${W.state} (rain ${W.localRain.toFixed(2)} snow ${W.localSnow.toFixed(2)} fog ${W.fogDensity.toFixed(4)} wet ${W.wetness.toFixed(2)})`,
      `Facing: ${['N', 'W', 'S', 'E'][Math.round(((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 2)) % 4]}  Entities: ${g.entities.list.length}${g.mobs ? ' mobs ' + g.mobs.list.length : ''}  Particles: ${g.particles.list.length}`,
      t ? (t.type === 'block' ? `Target: ${t.x} ${t.y} ${t.z}  ${w.getBlock(t.x, t.y, t.z)}` : `Target: ${t.e.type}`) : 'Target: none',
      `Seed: ${g.meta ? g.meta.seedText : ''}  Mode: ${p.gamemode}`,
    ].join('\n');
  }
}

new App().init().catch(e => console.error(e));
