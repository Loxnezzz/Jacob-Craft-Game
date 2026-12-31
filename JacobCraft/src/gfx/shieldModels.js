// Shields as boxes, in the same 1/16-block units as armour. The grip is at the origin and the front faces -z.
// The same boxes are used on the arm, in your own view and in the inventory picture.
import { box, PAT } from '../mobs/models.js';
import { pair } from './skin.js';

const { metal: M, leather: L, scales: S, lava: V, ice: ICE, glow: G, noise: N, bark: BK } = PAT;
const lit = (o, s, c, e = 1) => box(o, s, c, G, c, 0, e);
// a kite: full width at the top, stepping in to a point
const kite = (w, h, z, d, c, p, c2) => [
  box([-w / 2, -h * 0.12, z], [w, h * 0.62, d], c, p, c2), box([-w * 0.38, -h * 0.3, z], [w * 0.76, h * 0.18, d], c, p, c2),
  box([-w * 0.22, -h * 0.44, z], [w * 0.44, h * 0.14, d], c, p, c2), box([-w * 0.09, -h * 0.5, z], [w * 0.18, h * 0.06, d], c, p, c2)];
const grip = (c = '#4e3420') => [box([-1, -2.5, 0.2], [2, 5, 1], c, L), box([-3.4, -0.8, 0.1], [6.8, 1.6, 0.7], c, L)];

// the inside, which is the side you see yourself: a lined panel with studs along the straps
const back = (w, h, c, p, c2, stud) => [...kite(w - 2.2, h - 3, -0.05, 0.2, c, p, c2), ...pair(box([w / 2 - 2.6, h * 0.3, 0], [0.9, 0.9, 0.45], stud, M), box([w / 2 - 2.6, h * 0.02, 0], [0.9, 0.9, 0.45], stud, M)), box([-0.45, h * 0.34, 0], [0.9, 0.9, 0.45], stud, M)];

export const SHIELDS = {
  wooden_shield: () => [ // round planks, iron rim and boss
    box([-3, -7, -1.4], [6, 14, 1.2], '#8a5f38', BK, '#5e4128'), ...pair(box([3, -5.6, -1.4], [2.4, 11.2, 1.2], '#9a7044', BK, '#6a4a2c'), box([5.4, -3.6, -1.4], [1.6, 7.2, 1.2], '#7a5432', BK, '#4e3420')),
    ...pair(box([-0.1, 6.6, -1.7], [3.4, 0.9, 1.8], '#aeb2ba', M, '#6e737c'), box([-0.1, -7.5, -1.7], [3.4, 0.9, 1.8], '#aeb2ba', M, '#6e737c'), box([3, 5, -1.7], [2.8, 0.9, 1.8], '#aeb2ba', M, '#6e737c'), box([3, -5.9, -1.7], [2.8, 0.9, 1.8], '#aeb2ba', M, '#6e737c'),
      box([5.4, 3.2, -1.7], [1.8, 0.9, 1.8], '#aeb2ba', M, '#6e737c'), box([5.4, -4.1, -1.7], [1.8, 0.9, 1.8], '#aeb2ba', M, '#6e737c'), box([6.7, -3.6, -1.7], [0.9, 7.2, 1.8], '#aeb2ba', M, '#6e737c')),
    box([-2, -2, -2.3], [4, 4, 1.2], '#c4c8d0', M, '#8a8e96'), box([-1.1, -1.1, -3], [2.2, 2.2, 1], '#dfe3ea', M, '#a8adb6'), ...grip()],
  iron_shield: () => [ // a knight's kite in blue and white with a golden lion cross
    ...kite(12.6, 18, -1, 1, '#c4c8d0', M, '#8a8e96'), ...kite(11, 15.6, -1.5, 0.8, '#2c4f9e', PAT.cloth, '#203c7c'),
    box([-1, -6, -1.9], [2, 14, 0.7], '#f0f2f6', PAT.cloth, '#c8ccd6'), box([-5.4, 2, -1.9], [10.8, 2, 0.7], '#f0f2f6', PAT.cloth, '#c8ccd6'),
    box([-1.9, 1.1, -2.7], [3.8, 3.8, 1], '#f0c838', M, '#b48a12'), ...pair(box([4.6, 6.4, -2], [1, 1, 0.8], '#f0c838', M), box([4.6, -0.8, -2], [1, 1, 0.8], '#f0c838', M)), box([-6.3, 8.6, -1.8], [12.6, 0.9, 2], '#dfe3ea', M, '#a8adb6'), ...back(12.6, 18, '#7a4a2c', BK, '#5a3420', '#f0c838'), ...grip()],
  frost_shield: () => [ // one huge snow crystal
    ...kite(12, 17, -1, 1, '#7ec4f0', ICE, '#4a8ec4'), box([-0.8, -8.2, -2], [1.6, 17.6, 1.2], '#e8f8ff', ICE, '#a8dcf8'), box([-7, 1.4, -2], [14, 1.6, 1.2], '#e8f8ff', ICE, '#a8dcf8'),
    ...pair(box([2.6, 4.6, -1.9], [1.4, 3.8, 1], '#cfeeff', ICE, '#8fd0ee'), box([2.6, -4, -1.9], [1.4, 3.8, 1], '#cfeeff', ICE, '#8fd0ee'), box([6, 0.4, -1.8], [1.6, 3.6, 1.6], '#ffffff', ICE, '#bfe8ff'), box([4.6, 8, -1.2], [1.4, 3, 1.2], '#e8f8ff', ICE, '#a8dcf8')),
    box([-0.9, 9, -1.4], [1.8, 3.6, 1.4], '#ffffff', ICE, '#bfe8ff'), lit([-1.7, 0.5, -2.9], [3.4, 3.4, 1.2], '#9ff4ff', 1.7), lit([-0.7, 1.4, -0.1], [1.4, 1.6, 0.5], '#9ff4ff', 1.2), ...back(12, 17, '#4a8ec4', ICE, '#2c6aa0', '#e8f8ff'), ...grip('#2c4a68')],
  mirror_shield: () => [ // polished diamond glass in a silver frame
    ...kite(12.8, 17.6, -0.9, 0.9, '#e6ebf2', M, '#a8b0bc'), box([-5, -1, -1.5], [10, 8.4, 0.9], '#a8f0f4', PAT.metal, '#5ad0da'), box([-3.6, -4.2, -1.5], [7.2, 3.4, 0.9], '#8ae4ec', PAT.metal, '#48c0cc'), box([-1.8, -6.4, -1.5], [3.6, 2.4, 0.9], '#7adce6', PAT.metal, '#3cb0be'),
    box([-3.8, 1.4, -1.8], [1.4, 5, 0.4], '#ffffff', PAT.flat), box([-1.6, 3.6, -1.8], [0.8, 3, 0.4], '#ffffff', PAT.flat), box([1.6, -2.6, -1.8], [1, 3.2, 0.4], '#dffcff', PAT.flat),
    ...pair(box([5, 6.6, -2], [1.8, 1.8, 1.4], '#ffffff', M, '#c8ccd6'), box([5.1, -1.6, -2], [1.5, 1.5, 1.3], '#ffffff', M, '#c8ccd6')), box([-1.2, 7.6, -2.2], [2.4, 2.4, 1.5], '#7a4adc', M, '#5a30b0'), ...back(12.8, 17.6, '#2f8f9c', S, '#206a78', '#ffffff'), ...grip('#4a4e56')],
  ember_shield: () => [ // a dragon's face, jaws glowing
    ...kite(12.8, 17.4, -1, 1, '#2a1c1e', V, '#ff7a20'), ...pair(box([1, 3.4, -2.2], [4.4, 3.2, 1.4], '#3a2426', S, '#1e1214'), lit([1.7, 3.6, -2.9], [2.4, 1.3, 1], '#ffd040', 2), box([0.8, 5.6, -2.6], [4.4, 1.3, 1.6], '#171012', N, '#2a1c1e'),
      box([4.6, 7.6, -1.6], [1.8, 3.6, 1.6], '#d8c4a0', N, '#a88c64'), box([5.8, 10.4, -1.4], [1.2, 2.8, 1.2], '#d8c4a0', N, '#a88c64'), box([1.6, -3.6, -2.6], [1, 2.2, 1], '#f0e6cc', N, '#cbbf9f'), box([0.2, -1.4, -3], [1.8, 2.6, 1.6], '#3a2426', S, '#1e1214')),
    lit([-2.8, -3, -1.9], [5.6, 1.7, 0.8], '#ff8a28', 1.6), lit([-1.6, -4.6, -1.8], [3.2, 1.4, 0.7], '#ffb040', 1.8), lit([-0.5, 1.4, -0.1], [1, 5, 0.4], '#ff8a28', 1), ...grip('#1e1214')],
  scarab_shield: () => [ // a lapis scarab with golden legs, holding up the sun
    ...kite(12.6, 17.4, -1, 1, '#d8a828', M, '#a8781c'), ...pair(box([0.3, -6.4, -2.2], [4.6, 10.2, 1.5], '#2f6fd0', S, '#1c4a98'), box([4.9, -3.8, -1.9], [1, 6.4, 1.1], '#2258ae', S, '#1c4a98'),
      box([5.6, 1.6, -1.7], [2.4, 0.8, 0.8], '#f0c838', M, '#b48a12'), box([5.6, -1.4, -1.7], [2.2, 0.8, 0.8], '#f0c838', M, '#b48a12'), box([4.6, -4.8, -1.7], [2, 0.8, 0.8], '#f0c838', M, '#b48a12')),
    box([-3.4, 3.8, -2.4], [6.8, 2.4, 1.6], '#1c4a98', S, '#123f7c'), box([-0.3, -6.6, -2.4], [0.6, 10.4, 0.5], '#f0c838', M, '#b48a12'), lit([-1.8, 6.4, -2.4], [3.6, 3.4, 1.2], '#40e8d0', 1.7), lit([-0.6, 1, -0.1], [1.2, 3, 0.4], '#40e8d0', 1), ...back(12.6, 17.4, '#a8781c', M, '#7a5410', '#40e8d0'), ...grip('#5e4128')],
  storm_shield: () => [ // Stormjaw's hide with a beating storm heart
    ...kite(13, 18, -1, 1, '#2c2458', S, '#46389a'), box([-6.5, 8.4, -1.7], [13, 1.2, 2], '#f0c838', M, '#b48a12'), ...pair(box([5.7, -0.8, -1.6], [0.9, 9.6, 1.8], '#f0c838', M, '#b48a12'), box([4, -3.8, -1.6], [0.9, 3.4, 1.8], '#f0c838', M, '#b48a12'),
      box([6, 8.6, -1.4], [1.3, 4, 1.4], '#c0a4ff', ICE, '#8460e8'), box([2.8, 9.4, -1.2], [1.1, 2.6, 1.2], '#c0a4ff', ICE, '#8460e8')),
    lit([0.2, 4.2, -2], [2.6, 1.3, 0.8], '#e8dcff', 2.2), lit([-1, 1.6, -2], [2.6, 3, 0.8], '#e8dcff', 2.2), lit([-2.6, -0.4, -2], [3.2, 1.3, 0.8], '#c8a8ff', 2), lit([-1.6, -4.4, -2], [1.4, 4.2, 0.8], '#c8a8ff', 2), lit([-0.6, 1, -0.1], [1.2, 3, 0.4], '#c8a8ff', 1.4), ...grip('#1c1440')],
};
export const shieldBoxes = (name) => (SHIELDS[name] || SHIELDS.iron_shield)();
