// The local player's looks: the third-person body, the first-person arm's owner, and the inventory portrait.
// The body itself is built and drawn by gfx/human.js; this file turns the live player into the plain state it wants.
import { drawHuman, paintHuman, armorNames, normalizeLook } from '../gfx/human.js';

// the saved customizer choices, checked once each time they change
let rawLook, look = null;
export function currentLook(settings) {
  if (!look || settings.look !== rawLook) { rawLook = settings.look; look = normalizeLook(rawLook); }
  return look;
}

// everything another screen (or another player's computer) needs to draw this player right now
export function playerState(game) {
  const p = game.player, ia = game.interaction, sl = game.sleeping, bed = sl ? game.world.bedAt(sl.x, sl.y, sl.z) : null;
  return {
    x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, vx: p.vx, vy: p.vy, vz: p.vz, bobPhase: p.bobPhase, bobAmt: p.bobAmt,
    sprinting: p.sprinting, onGround: p.onGround, flying: p.flying, sneaking: p.sneaking, riding: !!p.riding, swing: p.swing, held: p.held(),
    armor: armorNames(p.armor, p.off, game.gear && game.gear.opticName), block: !!(game.gear && game.gear.blocking), optic: !!(game.gear && game.gear.opticName), look: currentLook(game.settings), hurtTime: p.hurtTime, bow: ia.bowDraw || 0, load: ia.loadT || 0, eating: !!ia.eating,
    bed: sl ? bed || { x: p.x, z: p.z, yaw: p.yaw } : null, tilt: p.riding && p.riding.riderTilt ? p.riding.riderTilt() : null, chute: !!p.chute, emote: game.emote,
  };
}

export function installPlayerModel(game) {
  const memo = {};
  game.playerModel = (er, F) => { if (game.player && !game.player.dead) drawHuman(game, er, F, playerState(game), memo); };
}

// the inventory picture: you, in your clothes and armour, holding whatever is in your hand; the head follows the mouse
export function drawPlayerPortrait(canvas, p, lookX = 0, lookY = 0, tex = null) {
  const h = p.held();
  paintHuman(canvas, currentLook(p.game.settings), armorNames(p.armor, p.off), { lookX, lookY, held: h, tex });
}
