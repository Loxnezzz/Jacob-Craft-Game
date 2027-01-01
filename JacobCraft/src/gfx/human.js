// The blocky player body: a classic 8x8x8 head, 8x12x4 body and 4x12x4 limbs wrapped in a 64x64 pixel skin, plus the 3D
// extras from skin.js and armour from armorLooks.js. drawHuman() draws anybody (you in third person, other players in
// multiplayer) from a plain state object; drawArm() is the same arm seen from your own eyes; paintHuman() is the
// software-drawn version for the inventory and the customizer.
import { PAT } from '../mobs/models.js';
import { skinLayout, lookBoxes, skinData, normalizeLook, HEIGHTS } from './skin.js';
import { armorLook } from './armorLooks.js';
import { heldModel, pushHeldModel } from './heldModels.js';
import { shieldBoxes } from './shieldModels.js';
import { paintModel } from './portrait.js';
import { ITEMS } from '../game/items.js';
import { BLOCKS, SHAPE, TINT, BLOCK_FACE_TEX, BLOCK_FRONT_TEX, texLayer } from '../world/blocks.js';
import { BIRCH_TINT, PINE_TINT } from '../world/biomes.js';
import { TS } from './texgen.js';
import { mat4 } from '../core/math.js';
import { drawParachute } from '../game/planes.js';
import { emotePose, emoteDrop } from '../game/emotes.js';

const SCALE = 0.9375 / 16, WHITE = [1, 1, 1];
const DEFAULT_TINT = { [TINT.GRASS]: [0.52, 0.74, 0.34], [TINT.FOLIAGE]: [0.42, 0.64, 0.28], [TINT.BIRCH]: BIRCH_TINT, [TINT.PINE]: PINE_TINT, [TINT.WATER]: [0.25, 0.45, 0.85] };
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// one skin-wrapped cuboid; `grow` puffs up the outer layer (hair, jacket, sleeves)
function wrapBox(rect, o, s, grow, outer) {
  return { skin: true, uv: [rect[0], rect[1]], sz: [rect[2], rect[3], rect[4]], o: [o[0] - grow, o[1] - grow, o[2] - grow], s: [s[0] + grow * 2, s[1] + grow * 2, s[2] + grow * 2], outer, p: PAT.skinmap, c: WHITE, c2: WHITE, pa: 0 };
}

// Bare hands under armour: forearm plates end at the wrist instead of swallowing the fist and leaving slivers of skin.
const WRIST = -7, ELBOW = -3.4;
function fitArm(bs) {
  const fore = bs.filter(b => b.o[1] + b.s[1] <= -4);
  if (!fore.length) return bs;
  const lo = Math.min(...fore.map(b => b.o[1])), hi = Math.max(...fore.map(b => b.o[1] + b.s[1])), k = (ELBOW - WRIST) / (hi - lo);
  return bs.map(b => (fore.includes(b) ? Object.assign({}, b, { fore: true, o: [b.o[0], WRIST + (b.o[1] - lo) * k, b.o[2]], s: [b.s[0], b.s[1] * k, b.s[2]] }) : b));
}

// parts: [{ name, pi, at (from the parent's joint), pivot (absolute), rest, boxes }]
export function buildHuman(look, armor = []) {
  const L = skinLayout(look.slim), aw = look.slim ? 3 : 4;
  const A = armorLook(armor), helmet = !!armor[0];
  // plates widen the body, so the arms move out by as much and hang beside them, not inside
  const wide = Math.max(4, ...A.body.filter(b => b.o[1] < 8 && b.o[1] + b.s[1] > 0.5).map(b => Math.max(-b.o[0], b.o[0] + b.s[0]))), ax = 4 + aw / 2 + (wide > 4 ? Math.min(1.5, wide - 4 + (A.armR.length ? 0.45 : 0.25)) : 0);
  // glasses leave hair and hat alone, but only one pair fits on a nose
  const X = lookBoxes(A.keepHat && look.glasses !== 'none' ? Object.assign({}, look, { glasses: 'none' }) : look, { helmet: helmet && !A.keepHair, noHat: helmet && !A.keepHat, noBack: A.coversBack, noChest: !!armor[1] });
  const parts = [], index = {};
  const add = (name, parent, at, boxes, extra) => {
    const pi = parent ? index[parent] : -1, pp = pi >= 0 ? parts[pi].pivot : [0, 0, 0];
    if (index[name] === undefined) index[name] = parts.length;
    parts.push(Object.assign({ name, pi, at, pivot: [pp[0] + at[0], pp[1] + at[1], pp[2] + at[2]], boxes }, extra));
  };
  const two = (inner, outer, o, s, g) => [wrapBox(L[inner], o, s, 0, false), wrapBox(L[outer], o, s, g, true)];
  add('body', null, [0, 12, 0], two('body', 'jacket', [-4, 0, -2], [8, 12, 4], 0.25).concat(X.body, A.body));
  // the hair layer is left off under a helmet and pressed flat under a hat, so it never pokes through
  const hair = two('head', 'hat', [-4, 0, -4], [8, 8, 8], X.covered ? 0.28 : 0.5); if (helmet && !A.keepHair) hair.pop();
  add('head', 'body', [0, 12, 0], hair.concat(X.head, A.head));
  // the puffed-up cloth layer comes off under plates, or it would shine through them
  const under = (bs, plates) => (plates.length ? bs.slice(0, 1) : bs).concat(plates);
  add('armR', 'body', [ax, 10, 0], under(two('armR', 'sleeveR', [-aw / 2, -10, -2], [aw, 12, 4], 0.25), fitArm(A.armR)));
  add('armL', 'body', [-ax, 10, 0], under(two('armL', 'sleeveL', [-aw / 2, -10, -2], [aw, 12, 4], 0.25), fitArm(A.armL)));
  add('legR', null, [2, 12, 0], under(two('legR', 'pantR', [-2, -12, -2], [4, 12, 4], 0.25), A.legR));
  add('legL', null, [-2, 12, 0], under(two('legL', 'pantL', [-2, -12, -2], [4, 12, 4], 0.25), A.legL));
  for (const q of X.parts.concat(A.parts)) add(q.name || 'extra' + parts.length, q.parent, q.at, q.boxes, { rest: q.rest, sway: q.sway, flap: q.flap, spin: q.spin });
  return { parts, index, hand: [0, -9, 0] };
}

const lookKeys = new WeakMap();
const keyOf = (look) => { let k = lookKeys.get(look); if (!k) lookKeys.set(look, k = JSON.stringify(look)); return k; };
// the finished model for a look and armour, remembered on `memo` until either changes
function modelFor(memo, look, armor) {
  const key = keyOf(look) + '|' + armor.join(',');
  if (memo.key !== key) { memo.key = key; memo.model = buildHuman(look, armor); memo.mats = memo.model.parts.map(() => mat4.create()); }
  return memo.model;
}

// How somebody stands when they are not busy. Same signs as emotePose: + lifts a limb forward, +z moves the right side out.
function stancePose(id, t, S) {
  const b = Math.sin(t * 5);
  if (id === 'hero') { S('armR', -0.12, 0, 0.34); S('armL', -0.12, 0, -0.34); S('legR', 0, 0, 0.1); S('legL', 0, 0, -0.1); S('head', 0.1); }
  else if (id === 'cool') { S('armR', 0.22, 0, 0.16); S('armL', 0.22, 0, -0.16); S('body', -0.05, 0.12, 0.03); S('legR', 0.2, 0, 0.06); S('head', 0.05, -0.1, -0.09); }
  else if (id === 'bouncy') { S('armR', 0.25 * b, 0, 0.28); S('armL', -0.25 * b, 0, -0.28); S('head', 0, 0, 0.09 * Math.sin(t * 2.5)); S('body', 0, 0.1 * Math.sin(t * 2.5), 0); }
  else if (id === 'shy') { S('armR', 0.42, 0, -0.14); S('armL', 0.42, 0, 0.14); S('head', -0.16, 0.14); S('legR', 0, 0, -0.03); S('legL', 0, 0, 0.03); }
}

const TMP = mat4.create(), NUM = [0, 0, 0], WHITE2 = [1, 1, 1];
function pushParts(er, m, mats, layer, light, only, foreOnly = false) {
  const glow = [light[0], light[1], light[2], 0];
  for (let i = 0; i < m.parts.length; i++) {
    if (only && !only.has(i)) continue;
    const part = m.parts[i], M = mats[i];
    for (let k = 0; k < part.boxes.length; k++) {
      const b = part.boxes[k];
      if (foreOnly && !b.skin && !b.fore) continue;
      TMP.set(M);
      mat4.translate(TMP, TMP, b.o[0], b.o[1], b.o[2]);
      mat4.scale(TMP, TMP, b.s[0], b.s[1], b.s[2]);
      if (b.skin) { NUM[0] = b.uv[0]; NUM[1] = b.uv[1]; NUM[2] = b.outer ? 1 : 0; er.pushBox(TMP, NUM, PAT.skinmap, WHITE2, layer, b.sz[0], b.sz[1], b.sz[2], 0, light); }
      else { glow[3] = b.e || 0; er.pushBox(TMP, b.c, b.p, b.c2, b.pa, b.s[0], b.s[1], b.s[2], (i * 3 + k) % 97, b.e ? glow : light); }
    }
  }
}

// what to draw on a body: the four armour slots, then the shield, then binoculars held to the eyes
export const armorNames = (inv, off = null, optic = null) => { const n = inv.slots.map(s => s ? ITEMS[s.id].name : null), s = off && off.slots[0]; if (s || optic) n.push(s ? ITEMS[s.id].name : null); if (optic) n.push(optic); return n; };

// s: { x, y, z, yaw, pitch, vx, vy, vz, bobPhase, bobAmt, sprinting, onGround, flying, sneaking, riding, swing, held: {id, loaded, ammo},
//      armor: [names], block (shield up), optic (binoculars up), look, hurtTime, bow, load, eating, bed: {x, z, yaw} when asleep }   memo: any object kept between frames
export function drawHuman(game, er, F, s, memo) {
  const look = s.look, m = modelFor(memo, look, s.armor), mats = memo.mats, t = game.time;
  const dtF = F.dt || 0.016;
  if (memo.bodyYaw === undefined) memo.bodyYaw = s.yaw;
  // the body follows movement; standing still it lags behind the head by up to ~50 degrees
  const speed = Math.hypot(s.vx, s.vz), moving = speed > 0.5;
  let target = moving ? Math.atan2(-s.vx, -s.vz) : memo.bodyYaw;
  if (moving && Math.abs(wrap(s.yaw - target)) > 1.2) target = s.yaw;                                  // walking backwards keeps facing the view
  const lag = wrap(s.yaw - memo.bodyYaw);
  if (!moving && Math.abs(lag) > 0.85) target = s.yaw - Math.sign(lag) * 0.85;
  if (s.riding) target = s.yaw - clamp(lag, -1, 1);
  if (s.tilt) { memo.bodyYaw = s.tilt[2]; target = memo.bodyYaw; }
  memo.bodyYaw += wrap(target - memo.bodyYaw) * Math.min(1, dtF * (moving ? 10 : 6));
  const headYaw = clamp(wrap(s.yaw - memo.bodyYaw), -1.1, 1.1);

  const P = m.parts.map(pt => pt.rest ? [pt.rest[0], pt.rest[1], pt.rest[2], 0, 0, 0] : [0, 0, 0, 0, 0, 0]);
  // rx > 0 tips a part forward and swings a hanging limb back; rx < 0 raises it forward
  const S = (n, rx = 0, ry = 0, rz = 0, tx = 0, ty = 0, tz = 0) => { const i = m.index[n]; if (i === undefined) return; const q = P[i]; q[0] -= rx; q[1] += ry; q[2] += rz; q[3] += tx; q[4] += ty; q[5] += tz; };
  const amt = s.bobAmt || 0, walk = Math.sin(s.bobPhase || 0) * amt * (s.sprinting ? 1.15 : 0.85);
  const held = s.held && s.held.id && !s.tilt && !s.chute && !s.optic && !s.emote ? s.held : null, it = held ? ITEMS[held.id] : null, tool = it && it.tool;
  if (s.bed) { S('armL', 0, 0, -0.04); S('armR', 0, 0, 0.04); }
  else {
    if (s.riding) { S('legL', -1.4, 0.3); S('legR', -1.4, -0.3); }
    else if (!s.onGround && !s.flying && !s.sneaking) { S('legL', walk * 0.5 - 0.3); S('legR', -walk * 0.5 + 0.2); }
    else { S('legL', walk); S('legR', -walk); }
    S('armL', -walk * 0.9 + Math.sin(t * 1.3) * 0.04, 0, -0.05 - Math.cos(t * 1.1) * 0.02);
    S('armR', walk * 0.9 - Math.sin(t * 1.3) * 0.04, 0, 0.05 + Math.cos(t * 1.1) * 0.02);
    if (s.sprinting && !s.riding) S('body', 0.1 * amt);
    if (s.sneaking && !s.riding) { S('body', 0.45, 0, 0, 0, -1.6, 2.6); S('head', -0.45); S('legL', 0, 0, 0, 0, 0, 3); S('legR', 0, 0, 0, 0, 0, 3); S('armL', -0.2); S('armR', -0.2); }
    if (s.flying && !s.riding) { S('armL', 0.2, 0, -0.25); S('armR', 0.2, 0, 0.25); S('legL', 0.1); S('legR', 0.16); }
    if (s.swing > 0) { const k = Math.sin((1 - s.swing) * Math.PI); S('armR', -1.9 * k, 0.4 * k, 0); S('body', 0, -0.25 * k, 0); }
    if (tool && tool.type === 'bow' && s.bow > 0) { S('armR', -1.55, 0.1); S('armL', -1.5, -0.55); }
    else if (tool && (tool.type === 'crossbow' || tool.type === 'gun')) { S('armR', -1.4, 0.15); S('armL', -1.42, -0.55); }
    else if (it && !s.swing) S('armR', -0.32);
    if (s.eating) { S('armR', -1.2 + Math.sin(t * 16) * 0.12, 0.5); S('head', 0.15); }
    if (s.optic) { S('armL', -1.95, -0.42); S('armR', -1.95, 0.42); }
    if (s.tilt) { S('armL', -0.95, 0.28); S('armR', -0.62, -0.28); }                                       // both hands on the stick
    if (s.chute) { S('armL', -2.7, 0, 0.2); S('armR', -2.4, 0, -0.2); S('legL', -0.25); S('legR', 0.1); }
    S('head', s.emote ? 0 : -(s.pitch - (s.tilt ? s.tilt[0] : 0)), headYaw);
    if (look.stance !== 'normal' && !moving && !s.emote && !held && !s.riding && s.onGround && !s.sneaking && !s.flying && !s.tilt && !s.chute && !s.optic && !s.block && !(s.swing > 0)) stancePose(look.stance, t, (n, rx = 0, ry, rz) => S(n, -rx, ry, rz));
    if (s.emote) emotePose(s.emote, (n, rx = 0, ry, rz, tx, ty, tz) => S(n, -rx, ry, rz, tx, ty, tz));
    // shield up: the forearm comes forward and the shield turns to face the danger
    const b = memo.guard = (memo.guard || 0) + ((s.block ? 1 : 0) - (memo.guard || 0)) * Math.min(1, dtF * 14), sh = m.index.shield;
    if (sh !== undefined && b > 0.01) {
      const q = P[m.index.armL], w = P[sh], up = 1.2, nod = clamp(s.pitch, -0.7, 0.7) * 0.6;
      q[0] = q[0] * (1 - b) + (up + nod) * b; q[1] = q[1] * (1 - b) + clamp(headYaw, -0.8, 0.8) * b; q[2] *= 1 - b;
      w[0] -= up * b; w[1] *= 1 - b; w[3] += 6.4 * b; w[4] -= 5 * b; w[5] -= 0.6 * b;
    }
  }
  // things that move on their own: capes lift with speed, wings beat, propellers turn
  for (let i = 6; i < m.parts.length; i++) {
    const pt = m.parts[i], q = P[i];
    if (pt.sway) { const lift = clamp(speed * 0.13 + Math.max(0, -(s.vy || 0)) * 0.05, 0, 1.25); q[0] -= (lift + Math.sin(t * 2.3 + (s.bobPhase || 0)) * (0.03 + lift * 0.08)) * pt.sway * (s.bed ? 0 : 1); }
    if (pt.flap) { const fast = s.flying || !s.onGround; q[1] += pt.flap * Math.sin(t * (fast ? 9 : 1.6)) * (fast ? 0.42 : 0.07); }
    if (pt.spin) q[1] += t * pt.spin * (s.flying ? 3 : 1);
  }

  const cam = F.camPos, W = mat4.create(), bed = s.bed;
  mat4.translate(W, W, (bed ? bed.x : s.x) - cam[0], s.y - cam[1], (bed ? bed.z : s.z) - cam[2]);
  mat4.rotateY(W, W, bed ? bed.yaw : memo.bodyYaw);
  if (bed) { mat4.rotateX(W, W, Math.PI / 2); mat4.translate(W, W, 0, -0.9, -0.14); }
  if (s.tilt) { mat4.rotateX(W, W, s.tilt[0]); mat4.rotateZ(W, W, s.tilt[1]); }
  if (s.riding) mat4.translate(W, W, 0, -0.5, 0);
  if (s.emote) mat4.translate(W, W, 0, -emoteDrop(s.emote), 0);
  const l = game.world.getLight(Math.floor(s.x), Math.floor(s.y + 1), Math.floor(s.z));
  const light = [(l >> 4) / 15, (l & 15) / 15, Math.max(0, s.hurtTime || 0) * 1.6, 0];
  if (s.chute) drawParachute(er, W, light, t);
  const size = SCALE * (HEIGHTS[look.height] || 1);
  mat4.scale(W, W, size, size, size);
  for (let i = 0; i < m.parts.length; i++) {
    const part = m.parts[i], q = P[i], M = mats[i];
    M.set(part.pi >= 0 ? mats[part.pi] : W);
    mat4.translate(M, M, part.at[0] + q[3], part.at[1] + q[4], part.at[2] + q[5]);
    if (q[1]) mat4.rotateY(M, M, q[1]);
    if (q[0]) mat4.rotateX(M, M, q[0]);
    if (q[2]) mat4.rotateZ(M, M, q[2]);
  }
  pushParts(er, m, mats, er.skinLayer(look), light);

  if (!it || bed) return;
  // held item, in the right fist
  const H = mat4.create(); H.set(mats[m.index.armR]);
  mat4.translate(H, H, m.hand[0], m.hand[1], m.hand[2]);
  const model3d = heldModel(it, { loaded: !!held.loaded, load: s.load || 0, ammo: held.ammo ?? 1 });
  if (model3d) {
    // position from the hand, direction from the body: aimed along the view while using ranged weapons
    const G = mat4.create(), hp = [H[12], H[13], H[14]]; G.set(mats[m.index.body]); G[12] = hp[0]; G[13] = hp[1]; G[14] = hp[2];
    const aiming = tool.type === 'crossbow' || tool.type === 'gun' || (tool.type === 'spear' && s.bow > 0);
    mat4.rotateY(G, G, headYaw * (aiming ? 0.8 : 0.3));
    mat4.rotateX(G, G, aiming ? s.pitch : -0.25);
    if (tool.type === 'spear' && !aiming) mat4.rotateX(G, G, 0.9);                                    // carried upright-ish
    mat4.scale(G, G, 16, 16, 16);
    pushHeldModel(er, model3d, G, mat4.create(), light);
  } else {
    placeItem(H, it);
    game.entities.itemDraw.push([held.id, H, [light[0], light[1], 0, it.glow ? 0.5 : 0]]);
  }
}
// turn a fist matrix into the matrix for the item's own model
function placeItem(H, it) {
  const isBlock = it.block >= 0 && !it.flatIcon, isBow = it.tool && it.tool.type === 'bow';
  mat4.rotateX(H, H, -Math.PI / 2);                                                                    // item "up" now points forward from the fist
  if (isBlock) { mat4.translate(H, H, 0, 2.6, -1.6); mat4.rotateY(H, H, Math.PI / 4); mat4.scale(H, H, 6, 6, 6); }
  else { mat4.translate(H, H, 0, isBow ? 0 : it.tool ? 4.6 : 2.8, isBow ? -1.5 : -0.5); mat4.rotateY(H, H, isBow ? -Math.PI / 2 : Math.PI / 2); mat4.rotateZ(H, H, Math.PI / 4); const s = it.tool ? 11 : 7.5; mat4.scale(H, H, s, s, s); }
}

// The arm as seen from your own eyes. M: view-space matrix with the fist at the origin and the forearm running back along +z.
const armMemo = {};
export function drawArm(er, invView, M, look, armor, light, size, left = false, stretch = 1) {
  const m = modelFor(armMemo, look, armor), root = m.index[left ? 'armL' : 'armR'], only = armMemo.only || (armMemo.only = {}), k = (left ? 'L' : 'R') + armMemo.key;
  let set = only[k];
  if (!set) { armMemo.only = {}; set = armMemo.only[k] = new Set([root]); }   // only the forearm: shoulder plates would fill the screen
  const A = mat4.create(); mat4.multiply(A, invView, M);
  mat4.rotateX(A, A, Math.PI / 2); mat4.scale(A, A, size, size * stretch, size); mat4.translate(A, A, 0, 8.6 + 1.4 * (1 - 1 / stretch), 0);
  const mats = armMemo.mats;
  mats[root].set(A);
  pushParts(er, m, mats, er.skinLayer(look), light, set, true);
}

// A shield in your own view. M: view-space matrix with the grip at the origin, front facing -z, one unit = one shield pixel.
const shieldMemo = {};
export function drawShield(er, invView, M, name, light) {
  const bs = shieldMemo[name] || (shieldMemo[name] = shieldBoxes(name)), A = mat4.create(), glow = [light[0], light[1], light[2], 0];
  mat4.multiply(A, invView, M);
  bs.forEach((b, k) => {
    TMP.set(A); mat4.translate(TMP, TMP, b.o[0], b.o[1], b.o[2]); mat4.scale(TMP, TMP, b.s[0], b.s[1], b.s[2]);
    glow[3] = b.e || 0; er.pushBox(TMP, b.c, b.p, b.c2, b.pa, b.s[0], b.s[1], b.s[2], k, b.e ? glow : light);
  });
}

// ---------------------------------------------------------------- software-drawn portraits
// view: { yaw, pitch, midY, span, lookX, lookY, held: {id}, ground, walk }
export function paintHuman(canvas, look, armor, view = {}) {
  const memo = canvas._human || (canvas._human = {}), m = modelFor(memo, look, armor), data = skinData(look), t = performance.now() / 1000;
  const headYaw = clamp(view.lookX || 0, -0.9, 0.9), headPitch = clamp(view.lookY || 0, -0.6, 0.6), w = view.walk ? Math.sin(t * 6) * 0.7 : 0;
  const it = view.held && view.held.id ? ITEMS[view.held.id] : null, tool = it && it.tool, aim = tool && (tool.type === 'gun' || tool.type === 'crossbow');
  const sway = Math.sin(t * 1.3) * 0.03;
  const POSE = {
    head: [-headPitch, headYaw * 0.7, 0], armL: aim ? [1.15, -0.5, 0] : [w - 0.04 - sway, 0, -0.07], armR: aim ? [1.1, 0.12, 0] : [-w + (it ? 0.42 : 0.04) + sway, 0, 0.07],
    legL: [-w - 0.02, 0, 0], legR: [w + 0.02, 0, 0],
  };
  if (view.emote) {
    for (const k in POSE) POSE[k] = [0, 0, 0];
    POSE.body = [0, 0, 0];
    emotePose(view.emote, (n, rx = 0, ry = 0, rz = 0) => { const q = POSE[n]; q[0] += rx; q[1] += ry; q[2] += rz; });
  }
  if (look.stance && look.stance !== 'normal' && !view.emote && !view.walk && !it) { POSE.body = [0, 0, 0]; stancePose(look.stance, t, (n, rx = 0, ry = 0, rz = 0) => { const q = POSE[n]; q[0] += rx; q[1] += ry; q[2] += rz; }); }
  const extra = it ? heldParts(it, view.held, m, aim, view.tex) : [];
  const poseOf = (pt) => {
    const q = POSE[pt.name], r = pt.rest;
    if (q) return q;
    if (pt.name === 'shield') return [0.12, 0.62, 0.06];                                               // turned so its front can be seen
    if (pt.sway) return [r[0] - (view.walk ? 0.35 : 0.05) - sway, r[1], r[2]];
    if (pt.flap) return [r[0], r[1] + pt.flap * Math.sin(t * 2) * 0.12, r[2]];
    if (pt.spin) return [0, t * pt.spin, 0];
    return r || null;
  };
  const V = Object.assign({ yaw: (aim ? 0.95 : 0.42) + headYaw * 0.3, pitch: -0.12, midY: 15.6, span: 41, time: t, skin: data }, view), tall = HEIGHTS[look.height] || 1;
  V.midY /= tall; V.span /= tall;                                                                      // short people look short: the feet stay where they are
  paintModel(canvas, m.parts.concat(extra), poseOf, V);
}
// the held item as parts for the software painter: 3D weapons from their boxes, everything else from its picture
function heldParts(it, held, m, aim, tex) {
  const tool = it.tool, pi = m.index.armR, hp = m.parts[pi].pivot, at = [hp[0] + m.hand[0], hp[1] + m.hand[1], hp[2] + m.hand[2]];
  const model = heldModel(it, { loaded: true, ammo: held.ammo ?? 1 }), out = [];
  if (model) {
    const grip = { name: 'grip', pi, pivot: at, rest: [aim ? -1.1 : it.tool.type === 'spear' ? 0.75 : -0.7, aim ? 0 : -0.8, 0], boxes: [] }, gi = m.parts.length;
    out.push(grip);
    for (const b of model) {
      if (b.t === 0) grip.boxes.push({ o: b.a.map(v => v * 16), s: [0, 1, 2].map(i => (b.b[i] - b.a[i]) * 16), c: b.c, p: b.p, c2: b.c2, pa: 0 });
      else {
        const d = [0, 1, 2].map(i => (b.p1[i] - b.p0[i]) * 16), len = Math.hypot(...d) || 1;
        out.push({ name: 'bar', pi: gi, pivot: [0, 1, 2].map(i => at[i] + b.p0[i] * 16), rest: [-Math.asin(clamp(d[1] / len, -1, 1)), Math.atan2(d[0], d[2]), 0], boxes: [{ o: [-b.w * 8, -b.h * 8, 0], s: [b.w * 16, b.h * 16, len], c: b.c, p: b.p, c2: b.c2, pa: 0 }] });
      }
    }
    return out;
  }
  if (!tex) return [];
  const H = mat4.create(); mat4.translate(H, H, m.hand[0], m.hand[1], m.hand[2]); mat4.rotateY(H, H, -0.95); if (tool) mat4.rotateX(H, H, 0.75); placeItem(H, it);   // turned outwards, so it is seen side on
  return [{ name: 'item', pi, pivot: hp, M: H, boxes: itemBoxes(it, tex, Math.hypot(H[0], H[1], H[2])) }];
}
// an item as boxes whose faces read their colours from the game's own textures. tex: { albedo, normal, sprites }
function itemBoxes(it, tex, k) {
  const b = it.block >= 0 ? BLOCKS[it.block] : null, tint = b && b.tint ? DEFAULT_TINT[b.tint] : WHITE;
  const texel = (layer, u, v, out) => {
    const i = (layer * TS * TS + Math.min(TS - 1, Math.floor(v * TS)) * TS + Math.min(TS - 1, Math.floor(u * TS))) * 4, a = tex.albedo;
    if (a[i + 3] < 100) return -1;
    const m = tex.normal ? tex.normal[i + 2] / 255 : 1;                                                // how much of the biome colour this texel takes
    for (let c = 0; c < 3; c++) out[c] = a[i + c] / 255 * (1 - m + m * tint[c]);
    return 0;
  };
  if (b && !it.flatIcon) {
    const h = b.shape === SHAPE.SLAB ? 0.5 : b.shape === SHAPE.SNOW_LAYER ? 0.125 : 1;
    const bits = b.shape === SHAPE.MODEL ? b.modelBoxes : b.shape === SHAPE.STAIRS ? [{ lo: [0, 0, 0], hi: [1, 0.5, 1], tex: -1 }, { lo: [0, 0.5, 0], hi: [1, 1, 0.5], tex: -1 }] : [{ lo: [0, 0, 0], hi: [1, h, 1], tex: -1 }];
    const yOff = b.shape === SHAPE.MODEL || b.shape === SHAPE.STAIRS ? 0.5 : h / 2;
    return bits.map(q => ({
      o: [(q.lo[0] - 0.5) * k, (q.lo[1] - yOff) * k, (q.lo[2] - 0.5) * k], s: [0, 1, 2].map(i => (q.hi[i] - q.lo[i]) * k), c: WHITE, c2: WHITE, p: PAT.flat, pa: 0,
      sample: (ax, dir, u, v, out) => {
        const f = ax * 2 + (dir > 0 ? 0 : 1), at = (i, t) => q.lo[i] + (q.hi[i] - q.lo[i]) * t;
        const layer = q.tex >= 0 ? q.tex : f === 4 && BLOCK_FRONT_TEX[b.id] >= 0 ? BLOCK_FRONT_TEX[b.id] : BLOCK_FACE_TEX[b.id * 6 + f];
        return ax === 1 ? texel(layer, at(0, u), at(2, v), out) : texel(layer, ax === 0 ? at(2, u) : at(0, u), 1 - at(1, v), out);
      },
    }));
  }
  const spr = b ? null : tex.sprites[it.id], layer = b ? (b.shape === SHAPE.DOOR ? texLayer('door_bottom') : BLOCK_FACE_TEX[b.id * 6]) : 0;
  const sample = (ax, dir, u, v, out) => {
    if (!spr) return texel(layer, u, 1 - v, out);
    const i = (Math.min(15, Math.floor((1 - v) * 16)) * 16 + Math.min(15, Math.floor(u * 16))) * 4;
    if (spr[i + 3] < 100) return -1;
    out[0] = spr[i] / 255; out[1] = spr[i + 1] / 255; out[2] = spr[i + 2] / 255; return 0;
  };
  return [-0.5, -0.17, 0.17, 0.5].map(z => ({ o: [-0.5 * k, -0.5 * k, z / 16 * k], s: [k, k, 0], c: WHITE, c2: WHITE, p: PAT.flat, pa: 0, sample }));   // thin slices make it look solid
}
export { normalizeLook };
