// First-person arm + held item rig with per-item-type animations.
import { mat4 } from '../core/math.js';
import { ITEMS, I } from './items.js';
import { PAT } from '../mobs/models.js';
import { drawArm, drawShield, armorNames } from '../gfx/human.js';
import { currentLook } from './playerModel.js';
import { heldModel, pushHeldModel, SIGHTS } from '../gfx/heldModels.js';


function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function easeOut(t) { return 1 - (1 - t) * (1 - t); }
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// how an item is held / animated
export function holdKind(it) {
  if (!it) return 'empty';
  const tool = it.tool;
  if (tool) {
    if (tool.type === 'sword' || tool.type === 'dagger' || tool.type === 'knife') return 'sword';
    if (tool.type === 'mace') return 'mace';
    if (['pickaxe', 'axe', 'shovel', 'hoe', 'shears'].includes(tool.type)) return 'tool';
    if (tool.type === 'spear') return 'spear';
    if (tool.type === 'bow') return 'bow';
    if (tool.type === 'crossbow') return 'crossbow';
    if (tool.type === 'gun') return 'gun';
    if (tool.type === 'wand' || tool.type === 'rod' || tool.type === 'igniter') return 'wand';
  }
  if (it.block >= 0 && !it.flatIcon) return 'block';
  if (it.block >= 0 && it.flatIcon) return 'flat';
  return 'item';
}

// swing keyframes: [t, x, y, z, rx, ry, rz, wristX, wristZ]
export const SWINGS = {
  empty: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.12, 0.02, 0.02, 0.05, 0.1, 0, 0, 0, 0], [0.38, -0.14, 0.06, -0.24, -0.2, 0.3, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0]],
  tool: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.2, 0.02, 0.07, 0.04, 0.12, 0, 0, 0.6, -0.08], [0.45, -0.12, 0.03, -0.16, -0.1, 0.15, 0.1, -0.4, 0.15], [1, 0, 0, 0, 0, 0, 0, 0, 0]],
  mace: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.28, 0.03, 0.1, 0.06, 0.2, 0, 0, 0.85, -0.1], [0.52, -0.12, -0.08, -0.18, -0.35, 0.15, 0.12, -1.1, 0.2], [1, 0, 0, 0, 0, 0, 0, 0, 0]],
  sword: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.14, 0.06, 0.07, 0.02, 0.1, -0.2, 0, 0.25, -0.45], [0.42, -0.2, 0.0, -0.12, -0.1, 0.25, 0.15, -0.15, 0.55], [1, 0, 0, 0, 0, 0, 0, 0, 0]],
  spear: [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.2, 0.01, 0.01, 0.1, 0, 0, 0, 0, 0], [0.42, -0.07, 0.05, -0.48, 0, 0.08, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0]],
};
SWINGS.item = SWINGS.flat = SWINGS.block = SWINGS.wand = SWINGS.empty;
SWINGS.bow = SWINGS.crossbow = SWINGS.gun = [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.4, -0.05, 0.03, -0.12, -0.15, 0.1, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0]];

function samplePose(KF, t) {
  let i = 0;
  while (i < KF.length - 2 && t > KF[i + 1][0]) i++;
  const a = KF[i], b = KF[i + 1];
  const u = easeInOut(clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
  const out = new Array(8);
  for (let k = 0; k < 8; k++) out[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * u;
  return out;
}

export class FirstPerson {
  constructor(game) {
    this.g = game;
    this.equip = 1; this.lastId = -1;
    this.lagX = 0; this.lagY = 0; this.prevYaw = 0; this.prevPitch = 0;
    this.kick = 0;
    this.time = 0;
    // tuning (view-space metres); exposed for live debugging via jc.game.hands.cfg
    this.cfg = {
      A: {
        empty: [0.3, -0.24, -0.58], block: [0.3, -0.27, -0.62], flat: [0.29, -0.26, -0.6], item: [0.29, -0.26, -0.6],
        tool: [0.3, -0.29, -0.6], sword: [0.3, -0.29, -0.6], mace: [0.3, -0.29, -0.6], spear: [0.27, -0.27, -0.58], wand: [0.3, -0.28, -0.6],
        bow: [0.17, -0.15, -0.62], crossbow: [0.17, -0.2, -0.55], gun: [0.18, -0.19, -0.56],
      },
      armY: 0.95, armX: 0.75, armYr: 1.25, armXr: 0.9, armSize: 0.036,
      arm: [0.044, 0.05, 0.015, 0.02, 0.6, 0.8, 0.3], // empty hand: size of a pixel, offset x/y/z, turn y/x/z
      tool: [0.45, -0.5, -0.3, 0.55, 0.2, 0.17], // rotY, rotX, rotZ, scale, grip x, grip y
      bowRot: [-0.55, 1.2, 0.2, 0.46, 0.22, -0.22], // rotY, rotZ, rotY per draw, scale, grip x, grip y
      // 3D held models: aim yaw, pitch, roll, offset x/y/z, scale
      // shield: x, y, z, turn y/x/z at rest and raised; size of a pixel
      shield: { rest: [-0.52, -0.42, -0.64, 0.95, 0.12, 0.14], up: [-0.2, -0.2, -0.52, 0.16, -0.04, 0.05], size: 0.027 },
      model: { crossbow: [0.05, 0.03, 0, 0, 0, 0, 1], gun: [0.06, 0.03, 0, 0, 0.02, 0, 1.2], lobber: [0.07, 0.03, 0, 0.035, -0.04, -0.04, 0.82], spear: [0.08, 0.06, 0, 0, 0, 0, 1] },
    };
  }

  ammoId(kind) {
    const p = this.g.player;
    const id = kind === 'gun' ? (I.lead_shot ?? I.arrow) : I.arrow;
    if (id === undefined) return null;
    return p.creative || p.inventory.count(id) > 0 ? id : null;
  }

  update(dt) {
    const p = this.g.player;
    this.time += dt;
    const held = p.held();
    const id = held ? held.id : 0;
    if (id !== this.lastId) { this.lastId = id; this.equip = 0; }
    this.equip = Math.min(1, this.equip + dt * 4.5);
    // look inertia (item lags behind camera rotation)
    let dy = p.yaw - this.prevYaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const dp = p.pitch - this.prevPitch;
    this.prevYaw = p.yaw; this.prevPitch = p.pitch;
    const k = 1 - Math.exp(-dt * 10);
    this.lagX += (clamp(dy * 1.6, -0.08, 0.08) - this.lagX) * k;
    this.lagY += (clamp(-dp * 1.6, -0.08, 0.08) - this.lagY) * k;
    if (this.kick > 0) this.kick = Math.max(0, this.kick - dt * 3);
  }

  draw(gl, r, F) {
    const g = this.g, p = g.player, er = g.er;
    const held = p.held();
    const it = held ? ITEMS[held.id] : null;
    const kind = holdKind(it);
    const handProj = mat4.perspective(mat4.create(), 70 * Math.PI / 180, r.W / r.H, 0.03, 10);
    const vp = mat4.multiply(mat4.create(), handProj, r.view);
    const lt = g.world.getLight(Math.floor(p.x), Math.floor(p.eyeY), Math.floor(p.z));
    const light = [(lt >> 4) / 15, (lt & 15) / 15, 0, 0];

    // ---- shared motion: equip, bob, idle sway, look lag ----
    const G = mat4.create();
    const eq = easeOut(this.equip);
    const modern = !!(it && it.tool && it.tool.modern), fa = g.firearms;
    const ads = modern && fa ? easeInOut(fa.aim) : 0, steady = 1 - ads * 0.85;
    const bobX = Math.sin(p.bobPhase) * 0.028 * p.bobAmt, bobY = -Math.abs(Math.cos(p.bobPhase)) * 0.032 * p.bobAmt;
    const sway = Math.sin(this.time * 1.7) * 0.005;
    mat4.translate(G, G, (bobX - this.lagX) * steady, (bobY + sway - this.lagY) * steady - (1 - eq) * 0.55, 0);
    if (p.sprinting && p.onGround && !p.swing) { mat4.rotateZ(G, G, -0.08); mat4.translate(G, G, 0.02, -0.03, 0); }

    // swing progress 0..1 (0 = idle)
    const t = p.swing > 0 ? 1 - p.swing : 0;
    const eat = g.interaction.eating ? g.interaction.eating.t : 0;
    const draw = g.interaction.bowDraw || 0;

    // anchor of the grip in view space
    const A = this.cfg.A[kind];

    const H = mat4.create(); // hand group transform (applied to arm + item)
    H.set(G);
    mat4.translate(H, H, A[0], A[1], A[2]);

    // ---- per-kind swing animation ----
    // keyframed pose: hand offset (x,y,z), hand rotation (rx,ry,rz), wrist rotation of the held item (wx,wz)
    const Wr = mat4.create();
    const applyPose = (q) => {
      mat4.translate(H, H, q[0], q[1], q[2]);
      if (q[4]) mat4.rotateY(H, H, q[4]);
      if (q[3]) mat4.rotateX(H, H, q[3]);
      if (q[5]) mat4.rotateZ(H, H, q[5]);
      if (q[6]) mat4.rotateX(Wr, Wr, q[6]);
      if (q[7]) mat4.rotateZ(Wr, Wr, q[7]);
    };
    const gear = g.gear, raise = gear && it && it.optic ? easeInOut(gear.look) : 0;
    if (raise > 0) applyPose([-0.27 * raise, 0.22 * raise, 0.2 * raise, 0, 0.5 * raise, 0, 0, 0]);
    else if (eat > 0) {
      const b = Math.abs(Math.sin(eat * 16)) * 0.035;
      const e = easeOut(clamp(eat * 4, 0, 1));
      applyPose([-0.22 * e, (0.13 - b) * e, 0.1 * e, 0.35 * e, 0.55 * e, 0, 0, 0]);
    } else if (t > 0) {
      const KF = SWINGS[kind] || SWINGS.empty;
      applyPose(samplePose(KF, t));
    } else if (kind === 'bow') {
      const d = easeOut(clamp(draw / 1.0, 0, 1));
      const shake = draw > 0.95 ? Math.sin(this.time * 45) * 0.004 * Math.min(1, (draw - 0.95) * 4 + 0.3) : 0;
      mat4.translate(H, H, -0.12 * d + shake, 0.05 * d + shake * 0.5, 0.06 * d);
      if (this.kick > 0) mat4.translate(H, H, 0, 0, 0.05 * this.kick);
    } else if (kind === 'spear' && draw > 0) {
      // wind the spear back over the shoulder for a throw
      const d = easeOut(clamp(draw / 0.9, 0, 1));
      const shake = draw > 0.9 ? Math.sin(this.time * 40) * 0.003 : 0;
      mat4.translate(H, H, 0.04 * d + shake, 0.17 * d, 0.2 * d);
      mat4.rotateX(H, H, 0.28 * d);
    } else if (modern) {
      // bring the sights to the middle of the screen while aiming; dip and roll the gun through a reload
      const S = SIGHTS[it.tool.gun], big = it.tool.gun === 'launcher';
      const T = [0, -(S.y * S.scale + this.cfg.model.gun[4] * (1 - ads)), S.z];
      const hp = S.hip, hk = 1 - ads;
      mat4.translate(H, H, (T[0] - A[0]) * ads + hp[0] * hk, (T[1] - A[1]) * ads + hp[1] * hk, (T[2] - A[2]) * ads + hp[2] * hk);
      const load = g.interaction.loadT || 0;
      const dip = load > 0 ? Math.min(1, load * 6, (1 - load) * 6) : 0, d = easeInOut(clamp(dip, 0, 1));
      const bump = load > 0 ? Math.max(0, 1 - Math.abs(load - 0.56) * 18) * 0.03 : 0;
      mat4.translate(H, H, -0.03 * d, -0.05 * d + bump, 0.03 * d);
      mat4.rotateX(H, H, 0.22 * d + (big ? 0.2 : 0.075) * this.kick * (1 - ads * 0.65)); mat4.rotateZ(H, H, 0.42 * d); mat4.rotateY(H, H, 0.2 * d);
      mat4.translate(H, H, 0, 0, (big ? 0.12 : 0.055) * this.kick);
    } else if (kind === 'crossbow' || kind === 'gun') {
      const load = g.interaction.loadT || 0;
      mat4.translate(H, H, 0, -0.12 * load, 0.06 * load);
      mat4.rotateX(H, H, -0.6 * load + 0.4 * this.kick);
      mat4.translate(H, H, 0, 0, 0.12 * this.kick);
    }

    gl.depthRange(0, 0.04);
    const model = it ? heldModel(it, { load: g.interaction.loadT || 0, loaded: !!(held && held.loaded), ammo: held ? held.ammo ?? 1 : 0, ads }) : null;
    // ---- arm ----
    er.beginBoxes();
    const showArm = kind !== 'bow' || true;
    if (showArm) {
      const AM = mat4.create(); AM.set(H);
      // forearm goes back, right and down from the fist
      const C = this.cfg;
      if (kind === 'bow' || kind === 'crossbow' || kind === 'gun') { mat4.rotateY(AM, AM, C.armYr); mat4.rotateX(AM, AM, C.armXr); }
      else { mat4.rotateY(AM, AM, C.armY); mat4.rotateX(AM, AM, C.armX); }
      // one chunky cuboid arm wearing the same skin (and armour) as the third-person body
      const look = currentLook(g.settings), worn = armorNames(p.armor), A1 = C.arm;
      if (kind === 'empty') { AM.set(H); mat4.translate(AM, AM, A1[1], A1[2], A1[3]); mat4.rotateY(AM, AM, A1[4]); mat4.rotateX(AM, AM, A1[5]); mat4.rotateZ(AM, AM, A1[6]); }
      drawArm(er, r.invView, AM, look, worn, light, kind === 'empty' ? A1[0] : C.armSize);
      if (modern) {
        // the off hand steadies the front of the gun, and goes for the magazine during a reload
        const load = g.interaction.loadT || 0, reach = load > 0 ? clamp(Math.min(load * 7, (0.8 - load) * 7), 0, 1) : 0;
        const LM = AM; LM.set(H);
        const big = it.tool.gun === 'launcher';
        mat4.translate(LM, LM, -0.02, (big ? -0.03 : 0.02) - 0.16 * reach, (big ? -0.27 : -0.35) + 0.2 * reach);
        mat4.rotateY(LM, LM, -0.85); mat4.rotateX(LM, LM, 0.78);
        drawArm(er, r.invView, LM, look, worn, light, C.armSize * 0.9, true, 1.9);
      }
      if (model) {
        const Q0 = this.cfg.model[it.tool.gun === 'lobber' ? 'lobber' : kind] || this.cfg.model.gun;
        const Q = modern ? [Q0[0] * (1 - ads), Q0[1] * (1 - ads), 0, 0, Q0[4] * (1 - ads), 0, SIGHTS[it.tool.gun].scale] : Q0;
        const MM = mat4.create(); MM.set(H);
        mat4.translate(MM, MM, Q[3], Q[4], Q[5]);
        mat4.rotateY(MM, MM, Q[0]); mat4.rotateX(MM, MM, Q[1]); if (Q[2]) mat4.rotateZ(MM, MM, Q[2]);
        if (Q[6] !== 1) mat4.scale(MM, MM, Q[6], Q[6], Q[6]);
        pushHeldModel(er, model, MM, r.invView, light);
      }
      // ---- the shield on the left arm: resting low at the side, or held up in front ----
      const sh = gear && gear.shield;
      if (sh) {
        const u = clamp(gear.up, 0, 1), both = modern || kind === 'bow' || kind === 'crossbow' || kind === 'gun', low = (both ? 0.5 : 0) * (1 - u), Q = this.cfg.shield;
        if (!(both && u < 0.05)) {
          const SM = mat4.create(), mix = (i) => Q.rest[i] + (Q.up[i] - Q.rest[i]) * u, bash = gear.bashT > 0.5 ? Math.sin((0.8 - gear.bashT) / 0.3 * Math.PI) : 0;
          SM.set(G);
          mat4.translate(SM, SM, mix(0) + (gear.kick || 0) * 0.02, mix(1) - low, mix(2) + (gear.kick || 0) * 0.07 - bash * 0.22);
          const LM = mat4.create(); LM.set(SM);
          mat4.rotateY(SM, SM, mix(3)); mat4.rotateX(SM, SM, mix(4) - (gear.kick || 0) * 0.12); mat4.rotateZ(SM, SM, mix(5));
          mat4.scale(SM, SM, Q.size, Q.size, Q.size);
          drawShield(er, r.invView, SM, ITEMS[sh.id].name, light);
          if (u > 0.15) { mat4.translate(LM, LM, -0.01, -0.01, 0.05); mat4.rotateY(LM, LM, -0.75); mat4.rotateX(LM, LM, 0.75); drawArm(er, r.invView, LM, look, worn, light, C.armSize * 0.85, true, 1.6); }
        }
      }
      const vpSave = r.viewProj; r.viewProj = vp;
      er.drawBoxes(F, false);
      r.viewProj = vpSave;
    }

    // ---- held item ----
    if (it && !(kind === 'empty') && !model) {
      const M = mat4.create(); M.set(H);
      mat4.multiply(M, M, Wr);
      const sprite = !(kind === 'block');
      if (kind === 'block') {
        mat4.translate(M, M, -0.05, 0.1, -0.05);
        mat4.rotateY(M, M, Math.PI / 4 + 0.2);
        mat4.rotateX(M, M, 0.1);
        mat4.scale(M, M, 0.22, 0.22, 0.22);
      } else if (kind === 'tool' || kind === 'sword' || kind === 'mace' || kind === 'wand') {
        // tool rises up-left from the fist, tilted forward, seen at a 3/4 angle
        const TC = this.cfg.tool;
        mat4.rotateY(M, M, TC[0]);
        mat4.rotateX(M, M, TC[1]);
        mat4.rotateZ(M, M, TC[2]);
        const s = TC[3] * (kind === 'mace' ? 0.82 : 1);
        mat4.scale(M, M, s, s, s);
        mat4.rotateY(M, M, Math.PI);                 // mirror: handle bottom-right, head top-left
        if (it.tool && (it.tool.type === 'axe' || it.tool.type === 'hoe')) {
          // swap across the handle diagonal so the blade faces the target, not the player
          const sw = mat4.create(); sw[0] = 0; sw[1] = 1; sw[4] = 1; sw[5] = 0;
          mat4.multiply(M, M, sw);
        }
        mat4.translate(M, M, TC[4], TC[5], 0);       // put the handle grip into the fist
      } else if (kind === 'spear') {
        mat4.rotateY(M, M, Math.PI / 2 + 0.12);
        mat4.rotateZ(M, M, -Math.PI / 4 + 0.08);
        mat4.scale(M, M, 1.1, 1.1, 1.1);
        mat4.translate(M, M, -0.05, 0.05, 0);
      } else if (kind === 'bow') {
        // limbs vertical, bulge pointing away from the player, grip in the fist
        const d = clamp(draw, 0, 1);
        const BC = this.cfg.bowRot;
        mat4.rotateY(M, M, BC[0] + BC[2] * d);
        mat4.rotateZ(M, M, BC[1]);
        mat4.scale(M, M, BC[3], BC[3], BC[3]);
        mat4.translate(M, M, BC[4], BC[5], 0);
      } else {
        // small items rest in the open hand
        mat4.translate(M, M, -0.03, 0.07, -0.05);
        mat4.rotateY(M, M, 0.5);
        mat4.rotateX(M, M, -0.25);
        const s = kind === 'flat' ? 0.36 : 0.3;
        mat4.scale(M, M, s, s, s);
        mat4.rotateY(M, M, Math.PI);
      }
      void sprite;
      const W = mat4.multiply(mat4.create(), r.invView, M);
      er.beginItems(F, { viewProj: vp, noFog: true });
      gl.disable(gl.CULL_FACE);
      const glint = held.ench && Object.keys(held.ench).length ? 0.6 : 0;
      const pulling = kind === 'bow' && draw > 0.04 && I.bow_pulling !== undefined;
      er.drawItem(pulling ? I.bow_pulling : held.id, W, [light[0], light[1], 0, it.glow ? 0.5 : 0], glint);
      if (pulling) this.drawBowString(gl, r, F, er, M, H, clamp(draw, 0, 1), light, vp);
      // nocked arrow / loaded bolt
      if ((kind === 'bow' && draw > 0.08) || (kind === 'crossbow' && held.loaded)) {
        const arrowId = this.ammoId(kind);
        if (arrowId != null) {
          const AM2 = mat4.create(); AM2.set(H);
          if (kind === 'bow') mat4.translate(AM2, AM2, -0.015, 0.01, -0.06 + 0.2 * easeOut(clamp(draw, 0, 1)));
          else mat4.translate(AM2, AM2, 0, 0.04, -0.12);
          mat4.rotateY(AM2, AM2, Math.PI / 2 + 0.03);
          mat4.rotateX(AM2, AM2, 0.5); // roll so the fletching is visible
          mat4.rotateZ(AM2, AM2, -Math.PI / 4);
          mat4.scale(AM2, AM2, 0.55, 0.55, 0.55);
          er.drawItem(arrowId, mat4.multiply(mat4.create(), r.invView, AM2), [light[0], light[1], 0, 0], 0);
        }
      }
      gl.enable(gl.CULL_FACE);
    }
    gl.depthRange(0, 1);
  }

  // bent bowstring from both limb tips back to the arrow nock
  drawBowString(gl, r, F, er, M, H, d, light, vp) {
    const tipA = [0.34, 0.41, 0, 1], tipB = [-0.41, -0.34, 0, 1];
    const xf = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
    const a = xf(M, tipA), b = xf(M, tipB);
    const n = xf(H, [-0.015, 0.01, 0.23 + 0.2 * easeOut(d), 1]);
    er.beginBoxes();
    const seg = (p0, p1) => {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      // two perpendicular axes for a thin square cord
      let ux = -dz, uy = 0, uz = dx; let ul = Math.hypot(ux, uy, uz);
      if (ul < 1e-4) { ux = 1; uy = 0; uz = 0; ul = 1; }
      const th = 0.006;
      ux = ux / ul * th; uy = uy / ul * th; uz = uz / ul * th;
      const vx = (dy * uz - dz * uy) / len, vy = (dz * ux - dx * uz) / len, vz = (dx * uy - dy * ux) / len;
      const S = mat4.create();
      S[0] = dx; S[1] = dy; S[2] = dz;
      S[4] = ux; S[5] = uy; S[6] = uz;
      S[8] = vx; S[9] = vy; S[10] = vz;
      S[12] = p0[0] - (ux + vx) / 2; S[13] = p0[1] - (uy + vy) / 2; S[14] = p0[2] - (uz + vz) / 2;
      er.pushBox(mat4.multiply(mat4.create(), r.invView, S), [0.86, 0.84, 0.78], PAT.flat, [0.86, 0.84, 0.78], 0, 1, 1, 1, 3, light);
    };
    seg(a, n); seg(b, n);
    const vpSave = r.viewProj; r.viewProj = vp;
    er.drawBoxes(F, false);
    r.viewProj = vpSave;
    er.beginItems(F, { viewProj: vp, noFog: true });
    gl.disable(gl.CULL_FACE);
  }
}
