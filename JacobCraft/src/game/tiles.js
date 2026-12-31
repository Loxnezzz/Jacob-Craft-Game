// Blocks that hold things (chests, furnaces, alchemy tables, campfires): their sizes, the plain data that is saved or
// sent to other players, and the food shown on a campfire.
import { Entity } from './entities.js';
import { mat4 } from '../core/math.js';

export const TILE_SIZE = { chest: 27, furnace: 3, brewing: 5, campfire: 4, sign: 1 };

// Only plain values: the open screen hangs functions on a tile, and a campfire its picture, which can't be stored.
export function tileData(t) {
  const o = {};
  for (const k in t) {
    const v = t[k], ty = typeof v;
    if (k === 'leased' || k[0] === '_') continue;
    if (ty === 'number' || ty === 'string' || ty === 'boolean') o[k] = v;
    else if (Array.isArray(v) && v.every(x => typeof x === 'number')) o[k] = v.slice();
  }
  o.inv = t.inv.toJSON();
  return o;
}

// food sizzling on a campfire
export class CampfireFood extends Entity {
  constructor(game, tile) { super(game, tile.x + 0.5, tile.y + 0.4, tile.z + 0.5); this.type = 'decor'; this.tile = tile; }
  update() { if (!this.tile.inv.slots.some(Boolean) || this.game.tiles.get(this.tile.x + ',' + this.tile.y + ',' + this.tile.z) !== this.tile) { this.dead = true; this.tile.disp = null; } }
  render(er, F, list) {
    const t = this.tile;
    const l = this.game.world.getLight(t.x, t.y + 1, t.z);
    t.inv.slots.forEach((s, i) => {
      if (!s) return;
      const M = mat4.create();
      const ox = [0.28, 0.72, 0.28, 0.72][i], oz = [0.28, 0.28, 0.72, 0.72][i];
      mat4.translate(M, M, t.x + ox - F.camPos[0], t.y + 0.36 - F.camPos[1], t.z + oz - F.camPos[2]);
      mat4.rotateY(M, M, i * 1.57 + 0.4);
      mat4.rotateX(M, M, -Math.PI / 2);
      mat4.scale(M, M, 0.36, 0.36, 0.36);
      list.push([s.id, M, [(l >> 4) / 15, Math.max(0.8, (l & 15) / 15), 0, 0]]);
    });
  }
}
