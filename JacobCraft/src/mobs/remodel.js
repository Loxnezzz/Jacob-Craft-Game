// Second look at the plainest creatures: real faces, paws, manes, fins and plates instead of bare boxes.
// Loaded after models.js and wildModels.js and before anything that recolours them (variants, champions, cousins).
import { MODELS, PAT, box, part, beast, arthropod, finalize, eyes } from './models.js';
import { ANIMS, set } from './anim.js';

const { fur, flat, noise, skin, scales, stripes, spots, cloth, rock, moss, glow, bark, ice, feathers, belly, eye: EYE } = PAT;
const mir = (bs) => bs.map(b => Object.assign({}, b, { o: [-(b.o[0] + b.s[0]), b.o[1], b.o[2]], pa: b.p === EYE ? -b.pa : b.pa }));
const both = (bs) => bs.concat(mir(bs));

// eyes that look ahead: a living eye on the front of the face, its dark rim just showing round the corner from the side.
// x0 = inner edge, y = bottom, z = front of the face, half = half the width of the head; kind 2 animal, 3 glowing
function front(x0, y, z, half, h, lid, col, kind = 2) {
  const w = half - x0 + 0.06;
  return [
    both([box([x0, y, z - 0.16], [w, h, 0.3], col, EYE, lid, kind), box([half - 0.06, y + 0.06, z - 0.1], [0.14, h - 0.12, 0.55], '#15100d', flat)]),
    both([box([x0 - 0.08, y - 0.08, z - 0.24], [w + 0.16, h + 0.16, 0.3], lid, noise), box([half - 0.05, y - 0.08, z - 0.2], [0.2, h + 0.16, 0.8], lid, noise)]),
  ];
}
// swap a model's side-of-the-head eyes for ones that look ahead
export function faceForward(m, ...args) {
  const [E, Lid] = front(...args);
  const head = m.parts[m.index.head], lids = m.parts[m.index.lids];
  head.boxes = head.boxes.filter(b => b.p !== EYE).concat(E);
  if (lids) lids.boxes = Lid;
}
faceForward(MODELS.cat, 0.95, 0.1, -4, 2.5, 1.35, '#d8892e', '#3ac83a');
faceForward(MODELS.fox, 1.25, 0.9, -4, 3, 1.3, '#d9692a', '#c8861e');
faceForward(MODELS.red_panda, 1.5, 0.1, -4.5, 3.6, 1.45, '#b8542a', '#3a2012');
faceForward(MODELS.bear, 2.9, 0.6, -7.5, 4.6, 1.4, '#6b4327', '#2a1a10');
faceForward(MODELS.polar_bear, 2.9, 0.6, -7.5, 4.6, 1.4, '#f3f1e8', '#2a1a10');

{ // ---------------- wolf: a deep ruff and pale chest, mask and muzzle in two tones, paws, a brush of a tail
  const c = '#8c8c8a', d = '#7c7c7a', w = '#d8d6d0', m = '#a8a6a0', [E, Lid] = front(1.25, 0.7, -4.6, 3, 1.35, c, '#e8b830');
  MODELS.wolf = beast({
    height: 17,
    body: { pivot: [0, 11, 0], boxes: [
      box([-3.2, -3, -4], [6.4, 6.3, 11], c, belly, w), box([-3.6, -2.8, 2.4], [7.2, 5.8, 4.7], c, fur, m),
      box([-4.6, -3.8, -8.2], [9.2, 8.8, 6.5], d, fur, c), box([-3.6, -4.7, -8.7], [7.2, 6, 4.2], w, fur, m), box([-3.4, 4.6, -7.6], [6.8, 1.2, 8.4], d, fur, c),
    ] },
    legs: { x: 2.3, zf: -5, zb: 5.2, top: 8.8, knee: 4.2, w: 2.6, wb: 3.3, w2: 1.9, c, sc: m, hoof: w, hoofH: 1.2, pat: fur },
    head: { pivot: [0, 14, -8], boxes: [
      box([-3, -2.4, -4.6], [6, 5.3, 5.2], c, fur, d),
      box([-1.6, -1.9, -8.4], [3.2, 1.9, 4], w, fur, m), box([-1.25, -0.4, -8.2], [2.5, 1.4, 4], d, fur, c), box([-0.85, -0.4, -8.8], [1.7, 1.1, 0.7], '#1a1a1a', flat),
      box([-1.3, -2.6, -7.8], [2.6, 0.9, 3.6], w, fur, m), box([-1.65, -1.85, -8.1], [3.3, 0.25, 3.4], '#2a2622', flat),
      ...both([box([2.3, -2.9, -3.8], [1.7, 4, 3.4], w, fur, m), box([1.1, 2.1, -4.85], [1.5, 0.75, 0.5], w, fur), box([2.9, -1.9, -1.4], [1.5, 4, 2], d, fur, c)]),
    ].concat(E), lids: Lid },
    ears: { pivot: [1.9, 2.8, -2.4], rx: -0.12, rz: 0.1, boxes: [box([-1.1, 0, -0.6], [2.2, 2.2, 1.2], d, fur, c), box([-0.7, 2.1, -0.5], [1.4, 1.1, 1], d, fur), box([-0.6, 0.3, -0.72], [1.2, 1.7, 0.2], '#c89a9a', flat)] },
    tail: { pivot: [0, 12.6, 7], rx: 0.75, boxes: [box([-1.3, -1.3, -0.4], [2.6, 2.6, 3.6], d, fur, c)], tip: { pivot: [0, 12.6, 9.8], rx: 0.12, boxes: [box([-1.8, -1.8, 0], [3.6, 3.6, 4.8], d, fur, '#e8e6e0'), box([-1.3, -1.3, 4.6], [2.6, 2.6, 1.7], '#e8e6e0', fur)] } },
  });
}

{ // ---------------- arctic fox: round cheeks, little ears, a tail as big as the fox
  const c = '#f2f2f0', c2 = '#d8dce4', g = '#c2cad8', [E, Lid] = front(1.3, 0.5, -4, 3, 1.35, c, '#3a3a48');
  MODELS.arctic_fox = beast({
    height: 11,
    body: { pivot: [0, 6.5, 0], boxes: [box([-3, -2.5, -5.5], [6, 5.2, 11], c, fur, c2), box([-3.4, -2.9, -6], [6.8, 5.4, 4.6], '#ffffff', fur, c2), box([-2.3, 2.4, -4], [4.6, 0.7, 9], c2, fur, g)] },
    legs: { x: 1.8, zf: -3.9, zb: 4, top: 4.7, knee: 2.2, w: 2.3, w2: 1.8, c, sc: '#e8e8e6', hoof: g, hoofH: 0.8, pat: fur },
    head: { pivot: [0, 8.7, -5.7], boxes: [
      box([-3, -2, -4], [6, 4.5, 4.4], c, fur, c2), box([-1.35, -2, -6.5], [2.7, 2, 2.8], '#ffffff', fur, c2), box([-0.65, -0.6, -6.9], [1.3, 0.9, 0.6], '#1a1a1a', flat), box([-1.4, -1.5, -6.3], [2.8, 0.2, 2], '#5a5a66', flat),
      ...both([box([2.4, -2.4, -3.4], [1.5, 3.4, 3.2], '#ffffff', fur, c2)]),
    ].concat(E), lids: Lid },
    ears: { pivot: [1.9, 2.3, -1.9], rz: 0.1, boxes: [box([-1, 0, -0.5], [2, 1.7, 1.1], c, fur, c2), box([-0.6, 1.6, -0.4], [1.2, 0.6, 0.9], c, fur), box([-0.55, 0.2, -0.62], [1.1, 1.2, 0.2], '#e0b4b4', flat)] },
    tail: { pivot: [0, 7.6, 5.2], rx: 0.45, boxes: [box([-1.7, -1.7, 0], [3.4, 3.4, 4], c, fur, c2)], tip: { pivot: [0, 7.6, 8.6], rx: -0.1, boxes: [box([-2.3, -2.3, 0], [4.6, 4.6, 5], '#ffffff', fur, c2), box([-1.6, -1.6, 4.8], [3.2, 3.2, 1.6], c2, fur, g)] } },
  });
}

{ // ---------------- shadow jaguar: violet rosettes on near-black, lamp eyes, ringed tail
  const c = '#1f1c26', s = '#4a4468', p = '#393442', [E, Lid] = front(1.05, 0.5, -4.8, 3, 1.25, c, '#ffd23a', 3);
  MODELS.jaguar = beast({
    height: 15,
    body: { pivot: [0, 10, 0], boxes: [box([-3.4, -3, -8], [6.8, 6.4, 16], c, spots, s, 1.5), box([-3.8, -3.4, -8.3], [7.6, 7.4, 5.6], c, spots, s, 1.5), box([-3.7, -2.6, 3.2], [7.4, 6.2, 5], c, spots, s, 1.5), box([-2.8, -3.6, -6], [5.6, 1, 12], p, fur)] },
    legs: { x: 2.4, zf: -6, zb: 6, top: 7.8, knee: 3.7, w: 3, wb: 3.5, w2: 2.4, c, c2: s, hoof: p, hoofH: 1.2, pat: fur },
    head: { pivot: [0, 12.2, -8], boxes: [
      box([-3, -2.4, -4.8], [6, 4.9, 5.2], c, spots, s, 1.3), ...both([box([0.1, -2.4, -6.9], [1.7, 1.9, 2.4], p, fur), box([2.4, -2.2, -3.6], [1.1, 3, 2.8], c, fur, p), box([0.5, -3, -6.7], [0.55, 1.3, 0.55], '#f0ecdf', flat), box([1.7, -1.7, -6.7], [1.6, 0.15, 0.15], '#8a84a0', flat)]),
      box([-0.8, -0.9, -7.05], [1.6, 1, 0.6], '#c8607a', flat), box([-1.1, -0.1, -6.6], [2.2, 0.9, 2.2], c, fur, p), box([-1.5, -2.9, -6.2], [3, 0.7, 2.2], p, fur),
    ].concat(E), lids: Lid },
    ears: { pivot: [2.1, 2.3, -1.6], rz: 0.15, boxes: [box([-0.9, 0, -0.5], [1.8, 1.7, 1], c, fur, p), box([-0.5, 0.2, -0.62], [1, 1, 0.2], s, flat)] },
    tail: { pivot: [0, 11.6, 8], rx: 0.45, boxes: [box([-0.8, -0.8, 0], [1.6, 1.6, 6], c, stripes, s, 2)], tip: { pivot: [0, 11.6, 13.8], rx: -0.5, boxes: [box([-0.8, -0.8, 0], [1.6, 1.6, 5], c, stripes, s, 2), box([-1, -1, 4.6], [2, 2, 1.8], '#12101a', fur)] } },
  });
}

{ // ---------------- capybara: a barrel on short legs with a big square, sleepy face
  const c = '#9a6a3e', c2 = '#7c5230', l = '#b98c5c', [E, Lid] = eyes(2.95, 1.3, -4.4, 0.95, 1.1, c, '#1e140c');
  MODELS.capybara = beast({
    height: 15,
    body: { pivot: [0, 7.5, 0], boxes: [box([-5, -4.3, -7], [10, 9.2, 14], c, fur, c2), box([-5.3, -3.9, 1.5], [10.6, 8.2, 6.2], c, fur, c2), box([-4.3, -4.9, -6], [8.6, 1, 12], l, fur, c), box([-3.8, 4.7, -6], [7.6, 0.7, 12.4], c2, fur, c)] },
    legs: { x: 3.1, zf: -4.8, zb: 5, top: 5.2, knee: 2.5, w: 3, w2: 2.5, c: c2, sc: '#5c3c24', hoof: '#38261a', hoofH: 0.9, pat: fur },
    head: { pivot: [0, 10.4, -6.6], tilt: -0.08, boxes: [
      box([-2.95, -2.8, -5.6], [5.9, 6, 6.2], c, fur, c2), box([-2.6, -3, -9.4], [5.2, 5.3, 4.2], c, fur, l),
      box([-2.1, 0.5, -9.8], [4.2, 1.9, 0.9], '#4a3222', noise), ...both([box([0.5, 1, -9.95], [0.9, 0.8, 0.3], '#160e08', flat), box([1.5, -2.4, -9.7], [1.2, 2.6, 3.4], l, fur, c), box([2.55, 2.1, -4.7], [0.6, 0.55, 1.6], c2, fur)]),
      box([-0.14, -1.2, -9.55], [0.28, 1.8, 0.2], '#3a2416', flat), box([-1.7, -1.4, -9.75], [3.4, 0.25, 0.2], '#3a2416', flat), box([-1.6, -3.3, -8.8], [3.2, 0.8, 3.4], l, fur),
    ].concat(E), lids: Lid },
    ears: { pivot: [2.3, 3, -1.4], rz: 0.25, boxes: [box([-0.7, 0, -0.5], [1.5, 1.4, 1.1], c2, fur), box([-0.35, 0.2, -0.62], [0.8, 0.8, 0.2], '#c89a80', flat)] },
  });
}

{ // ---------------- pig: round cheeks, a proper snout and smile, ears that flop over, a curl of a tail
  const c = '#e8a3a2', c2 = '#d88a8c', l = '#f4bcbc', [E, Lid] = front(2.25, 0.7, -7, 4, 1.4, c, '#4a2a2a');
  MODELS.pig = beast({
    height: 16,
    body: { pivot: [0, 9, 0], boxes: [box([-5, -4.4, -8], [10, 9, 16], c, spots, c2, 3.6), box([-5.35, -3.8, 2.4], [10.7, 7.4, 5.2], c, spots, c2, 3.6), box([-4.2, 4.4, -6.4], [8.4, 0.8, 12.6], c, skin, c2), box([-4.4, -5, -6.4], [8.8, 1, 12.6], l, skin, c)] },
    legs: { x: 3, zf: -5.2, zb: 5.2, top: 6, knee: 3, w: 3.4, w2: 2.9, c, sc: c2, hoof: '#8a5a50', hoofH: 1.1, pat: skin },
    head: { pivot: [0, 11, -7.5], tilt: -0.08, boxes: [
      box([-4, -3.8, -7], [8, 7.8, 7.5], c, skin, c2),
      box([-2.4, -3, -9], [4.8, 3.5, 2.4], l, skin, c2), box([-2.15, -2.75, -9.35], [4.3, 3, 0.5], c2, skin), ...both([box([0.5, -1.9, -9.45], [1, 1.3, 0.2], '#7a3a3a', flat), box([2.7, -2.7, -7.5], [1.9, 2.4, 2.4], l, skin, c2)]),
      box([-1.9, -3.5, -7.5], [3.8, 0.6, 1.2], c2, skin), box([-2.5, -3.15, -7.2], [5, 0.25, 0.35], '#9a5054', flat), box([-1.1, 3.8, -5.6], [2.2, 0.7, 3.2], l, skin),
    ].concat(E), lids: Lid },
    ears: { pivot: [2.7, 3.5, -4], rx: 0.5, rz: 0.22, boxes: [box([-1.5, 0, -2.2], [3, 0.8, 2.8], c2, skin), box([-1.3, -1.9, -2.7], [2.6, 2.6, 0.8], c2, skin), box([-0.8, -1.5, -2.82], [1.6, 1.8, 0.2], l, flat)] },
    tail: { pivot: [0, 11.8, 8], rx: -0.2, boxes: [box([-0.45, -0.45, 0], [0.9, 0.9, 1.3], c2, skin), box([-0.45, 0.2, 1], [0.9, 1.5, 0.9], c2, skin), box([-0.1, 1.3, 0.3], [1.3, 0.8, 1.3], c2, skin), box([0.6, 0.3, 0.2], [0.7, 1.5, 0.8], c2, skin)] },
  });
}

{ // ---------------- bat: a small face with huge ears, and wings of skin stretched over long fingers
  const c = '#5a4034', c2 = '#3c2a22', m = '#7e4a44', b = '#2c1e1a';
  const wing = [box([0, 0.5, -0.35], [5.6, 0.7, 0.7], b, fur), box([0, -3.2, -0.1], [5.4, 3.9, 0.25], m, cloth, '#5e3430', 0), box([2.6, -3.5, -0.22], [0.4, 4.2, 0.45], b, flat), box([0.6, -4, -0.1], [1.6, 1, 0.25], m, cloth), box([3.4, -3.9, -0.1], [1.6, 0.9, 0.25], m, cloth)];
  const tip = [box([0, 0.5, -0.3], [5, 0.55, 0.6], b, fur), box([-0.1, -2.9, -0.1], [4.4, 3.5, 0.25], m, cloth, '#5e3430', 0), box([-0.1, -3.7, -0.22], [0.4, 4.4, 0.45], b, flat), box([2.4, -2.9, -0.22], [0.35, 3.5, 0.45], b, flat), box([4.3, -1.5, -0.1], [0.9, 2.1, 0.25], m, cloth), box([0.7, -3.6, -0.1], [1.4, 0.9, 0.25], m, cloth), box([4.7, 0.9, -0.25], [0.4, 0.9, 0.5], '#e0d4c0', flat)];
  MODELS.bat = finalize({
    anim: 'bat', height: 6,
    parts: [
      part('body', null, [0, 3, 0], [box([-1.6, -2.2, -1.4], [3.2, 4, 2.8], c, fur, c2), box([-1.15, -1.5, -1.75], [2.3, 3, 0.6], '#9a7458', fur, c), box([-1.1, -3, -0.3], [0.6, 1, 0.6], b, flat), box([0.5, -3, -0.3], [0.6, 1, 0.6], b, flat)]),
      part('head', 'body', [0, 4.6, -0.2], [box([-1.7, 0, -1.7], [3.4, 2.7, 3], c, fur, c2), box([-0.9, 0.2, -2.3], [1.8, 1.1, 0.9], '#9a7458', fur), box([-0.4, 0.95, -2.5], [0.8, 0.5, 0.4], '#1c1110', flat),
        ...both([box([0.55, 1.25, -1.85], [0.95, 0.9, 0.25], '#ff5a3a', glow), box([0.85, 1.5, -1.92], [0.3, 0.4, 0.2], '#200808', flat), box([0.3, -0.35, -2.2], [0.3, 0.65, 0.3], '#f4ecdc', flat), box([0.55, 2.5, -0.9], [1.5, 2.9, 0.8], c2, fur, c), box([0.8, 2.7, -1], [1, 2.1, 0.2], '#d08a7e', flat), box([0.9, 5.3, -0.8], [0.8, 0.7, 0.6], c2, fur)])]),
      part('wingL', 'body', [-1.4, 4.1, 0], mir(wing)), part('wingR', 'body', [1.4, 4.1, 0], wing),
      part('wingL2', 'wingL', [-6.8, 4.1, 0], mir(tip)), part('wingR2', 'wingR', [6.8, 4.1, 0], tip),
    ],
  });
  ANIMS.bat = (m2, P, t) => {
    const f = Math.sin(t * 24), g = Math.sin(t * 24 - 1);
    set(m2, P, 'wingL', 0, f * 0.3, f * 0.85); set(m2, P, 'wingR', 0, -f * 0.3, -f * 0.85);
    set(m2, P, 'wingL2', 0, 0, g * 0.75); set(m2, P, 'wingR2', 0, 0, -g * 0.75);
    set(m2, P, 'head', -0.1 + (m2.headPitch || 0) * 0.5, (m2.headYaw || 0) * 0.5);
  };
}

{ // ---------------- fish: a tapered body, pale belly, fins that row and a forked tail
  const c = '#c8a06a', d = '#a8804a', w = '#f0e6d0';
  const fin = [box([0, -0.2, 0], [0.25, 1.3, 1.9], d, feathers, c), box([0, -0.9, 0.9], [0.25, 1, 1.4], d, feathers, c)];
  MODELS.fish = finalize({
    anim: 'fish', height: 4,
    parts: [
      part('body', null, [0, 2, 0], [
        box([-1.5, -1.6, -2.4], [3, 3.5, 3.8], c, scales, d, 1.5), box([-1.15, -1.1, 1.2], [2.3, 2.5, 2], c, scales, d, 1.5), box([-1.35, -1.3, -4.2], [2.7, 2.9, 2], c, noise, d), box([-1, -1, -4.8], [2, 1.9, 0.8], c, noise, d),
        box([-1.2, -1.95, -3.4], [2.4, 0.8, 5.6], w, flat), box([-0.9, -0.55, -4.95], [1.8, 0.3, 0.4], '#5a3a2a', flat), box([-1.56, -1.1, -2.5], [3.12, 2.4, 0.3], d, flat),
        box([-0.2, 1.8, -2], [0.4, 1.7, 1.5], d, feathers, c), box([-0.2, 1.7, -0.6], [0.4, 1.1, 2.2], d, feathers, c), box([-0.2, -2.7, 0.2], [0.4, 1.2, 1.5], d, feathers, c),
        box([-1.5, 0, -4], [0.22, 1.25, 1.25], '#d8b040', EYE, d, -2), box([1.28, 0, -4], [0.22, 1.25, 1.25], '#d8b040', EYE, d, 2)]),
      part('tail', 'body', [0, 2, 3], [box([-0.6, -0.7, -0.3], [1.2, 1.6, 1.3], c, scales, d, 1.5), box([-0.2, 0.3, 0.8], [0.4, 1.9, 1.7], d, feathers, c), box([-0.2, 1.4, 1.8], [0.4, 1.3, 1.5], d, feathers, c), box([-0.2, -2, 0.8], [0.4, 1.9, 1.7], d, feathers, c), box([-0.2, -2.5, 1.8], [0.4, 1.3, 1.5], d, feathers, c)]),
      part('finL', 'body', [-1.4, 1.2, -1.9], mir(fin)), part('finR', 'body', [1.4, 1.2, -1.9], fin),
    ],
  });
  const swim = ANIMS.fish;
  ANIMS.fish = (m, P, t) => { swim(m, P, t); const f = 0.55 + Math.sin(t * 7 + m.mid) * 0.35; set(m, P, 'finL', 0, -f); set(m, P, 'finR', 0, f); };
}

{ // ---------------- rootling: a walking tree stump, rings on top, one brave sprout
  const b = '#6e4e30', b2 = '#4a3420', g = '#7ac04a', gd = '#4e8a30';
  const leg = [box([-1, -5, -1], [2, 5.2, 2], b2, bark, '#33241a'), box([-1.7, -5, -1.9], [1.1, 1.2, 2.2], b2, bark), box([0.6, -5, -1.9], [1.1, 1.2, 2.2], b2, bark), box([-0.5, -5, 0.6], [1, 1, 1.7], b2, bark)];
  const arm = (s) => [box([-0.7, -6, -0.7], [1.4, 7, 1.4], b2, bark, '#33241a'), box([-1, -3.4, -1], [2, 1.2, 2], gd, moss, g), box([-0.9, -7.6, -0.9], [0.5, 1.9, 0.5], b, bark), box([0.4, -7.6, -0.9], [0.5, 1.9, 0.5], b, bark), box([-0.25, -7.4, 0.3], [0.5, 1.7, 0.5], b, bark), box([s * 0.6 - 0.9, 0.8, -0.9], [1.8, 0.5, 1.8], g, moss, gd)];
  MODELS.rootling = finalize({ anim: 'biped', height: 16, parts: [
    part('legL', null, [-1.4, 5, 0], leg), part('legR', null, [1.4, 5, 0], leg),
    part('body', null, [0, 5, 0], [box([-2.4, 0, -1.9], [4.8, 6, 3.8], b, bark, b2), box([-2.9, -0.5, -2.4], [5.8, 1.7, 4.8], gd, moss, g), box([-0.9, 2.3, -2.05], [1.8, 2, 0.3], '#2a1c10', flat), box([-0.55, 2.7, -2.15], [1.1, 1.2, 0.3], '#c0ff60', glow), box([1.5, 4.2, -2.3], [1.4, 1, 0.8], gd, moss, g)]),
    part('armL', 'body', [-3.2, 10, 0], arm(-1)), part('armR', 'body', [3.2, 10, 0], arm(1)),
    part('head', 'body', [0, 11, 0], [
      box([-3.4, 0, -3], [6.8, 5, 6], b, bark, b2), box([-3.7, 0, -3.3], [7.4, 1, 6.6], b2, bark, '#33241a'), box([-3, 5, -2.6], [6, 0.25, 5.2], '#d2aa74', flat), box([-2.1, 5.1, -1.8], [4.2, 0.25, 3.6], '#a87e4c', flat), box([-1.3, 5.2, -1.1], [2.6, 0.25, 2.2], '#d2aa74', flat),
      ...both([box([0.45, 1.7, -3.12], [2.1, 2.2, 0.25], '#1c120a', flat), box([0.85, 1.95, -3.22], [1.3, 1.5, 0.25], '#c0ff60', glow), box([1.2, 2.3, -3.3], [0.55, 0.8, 0.2], '#20300c', flat)]),
      box([-1.1, 0.75, -3.4], [2.2, 0.45, 0.25], '#1c120a', flat), box([-0.35, 5.2, 0.2], [0.7, 2.3, 0.7], gd, flat), box([0.2, 7.1, -0.2], [2.5, 0.45, 1.5], g, moss, gd), box([-2.5, 7.5, -0.2], [2.6, 0.45, 1.5], g, moss, gd), box([-0.5, 7.6, -0.9], [1, 1, 1], '#fff2a8', flat),
      box([3.4, 2.7, -0.6], [1.6, 1, 1], b2, bark), box([4.6, 3.4, -1], [1.5, 1.3, 1.8], g, moss, gd), box([-4.3, 1.4, 0], [1.1, 0.6, 2], '#e0d4b8', flat), box([-4.6, 2, -0.3], [1.5, 0.6, 2.6], '#d8543a', flat),
    ]),
  ] });
}

{ // ---------------- thornling: a briar that stood up, its face in the heart of a blood-red rose
  const b = '#4a3a24', b2 = '#33281a', g = '#3e7a2e', g2 = '#2a5420', th = '#e0cc8c', r1 = '#c42844', r2 = '#8e1630', r3 = '#e0506a';
  const thorn = (x, y, z, sx) => box([x, y, z], [sx, 0.7, 0.7], th, flat);
  const leg = [box([-1.3, -10.4, -1.3], [2.6, 10.6, 2.6], b, bark, b2), box([-1.6, -4.4, -1.6], [3.2, 1, 3.2], g, moss, g2), box([-1.6, -7.6, -1.6], [3.2, 0.9, 3.2], g, moss, g2), box([-1.7, -11, -2.6], [3.4, 1.4, 4.4], b2, bark), thorn(1.2, -5.8, -0.3, 1.1), thorn(-2.3, -2.6, -0.3, 1.1)];
  const arm = [box([-1.1, -11, -1.1], [2.2, 12, 2.2], b, bark, b2), box([-1.4, -3, -1.4], [2.8, 0.9, 2.8], g, moss, g2), box([-1.4, -7.4, -1.4], [2.8, 0.9, 2.8], g, moss, g2), thorn(1, -5, -0.3, 1.2), thorn(-2.2, -8.6, -0.3, 1.2), box([-0.3, -6.2, -2.2], [0.7, 0.7, 1.2], th, flat), ...[-1, -0.2, 0.6].map(x => box([x, -13.6, -0.9], [0.5, 3, 0.6], th, flat))];
  MODELS.thornling = finalize({ anim: 'biped', height: 31, parts: [
    part('legL', null, [-1.9, 11, 0], leg), part('legR', null, [1.9, 11, 0], leg),
    part('body', null, [0, 11, 0], [box([-2.9, 0, -1.8], [5.8, 11, 3.6], b, bark, b2), box([-3.4, 5.6, -2.1], [6.8, 5, 4.2], b, bark, b2), box([-3.1, 2, -2.1], [6.2, 1, 4.2], g, moss, g2), box([-3.6, 4.6, -2.3], [7.2, 1, 4.6], g, moss, g2), box([-1.2, 6.3, -2.3], [2.4, 3, 0.3], '#201408', flat), box([-0.75, 6.8, -2.4], [1.5, 2, 0.3], '#ffd040', glow),
      ...both([box([1.8, 9.8, -2.8], [4, 0.9, 5.6], g, moss, g2), box([4.6, 9, -2], [1.6, 0.9, 4], g2, moss, g), box([0.4, -1.8, -2.3], [2.4, 2.4, 0.6], g, moss, g2)]), ...[2, 5, 8].map(y => box([-0.35, y, 1.8], [0.7, 0.7, 1.7], th, flat))]),
    part('armL', 'body', [-4.6, 21, 0], mir(arm)), part('armR', 'body', [4.6, 21, 0], arm),
    part('head', 'body', [0, 22, 0], [
      box([-2.8, -0.4, -2.8], [5.6, 1.4, 5.6], g, moss, g2), box([-2.7, 0.8, -2.7], [5.4, 5.6, 5.4], '#2a1018', noise),
      box([-3.5, 0.3, -3.9], [7, 1.7, 1.6], r1, cloth, r2), box([-3.9, 5.7, -3.6], [7.8, 1.5, 6.8], r1, cloth, r2), box([-2.6, 7, -2.6], [5.2, 1.1, 5], r3, cloth, r1), box([-1.3, 7.9, -1.3], [2.6, 0.9, 2.6], r1, cloth, r2), box([-3.6, 0.8, 2.5], [7.2, 5.6, 1.6], r1, cloth, r2), box([-4.4, 2.2, 3.6], [8.8, 3.4, 1], r2, cloth, r1),
      ...both([box([2.6, 1, -3.7], [1.5, 5.4, 6.6], r1, cloth, r2), box([3.9, 2, -2.9], [1.2, 3.6, 5.4], r2, cloth, r1), box([2.4, 6.6, -3], [2, 1.8, 4.4], r2, cloth, r1), box([2.9, -0.9, -2], [2.6, 0.8, 3.6], g, moss, g2), box([0.55, 3.3, -2.86], [1.6, 1.1, 0.3], '#ffd040', glow), box([0.5, 4.3, -2.95], [1.9, 0.5, 0.4], '#1a080e', flat), box([0.25, 2.05, -2.9], [0.45, 0.7, 0.3], th, flat), box([1.15, 2.05, -2.9], [0.45, 0.6, 0.3], th, flat)]),
    ]),
  ] });
}

{ // ---------------- frost wraith: a hooded robe with nothing inside but two cold lights
  const r = '#7096d2', r2 = '#4c70b0', rd = '#54789f', f = '#eef7ff', e = '#60f0ff';
  const hem = [3.4, 5.6, 4.2, 6.6, 3.8].flatMap((L, i) => [box([-4.4 + i * 1.78, -1 - L, -3.3], [1.62, L + 0.6, 1], i & 1 ? r2 : r, cloth, r2), box([-4.4 + i * 1.78, -1 - (9.6 - L), 2.1], [1.62, 9.6 - L, 1], i & 1 ? r : r2, cloth, r2)]);
  const arm = [box([-0.5, -7, -2], [3.3, 8.2, 4], r, cloth, r2), box([-1, -9.8, -2.7], [4.3, 3.6, 5.4], r2, cloth, r), box([-1.1, -10.2, -2.8], [4.5, 0.8, 5.6], f, fur), box([-0.2, -10, -1.8], [2.7, 0.6, 3.6], '#0e1830', flat), ...[0, 1, 2].map(i => box([-0.1 + i * 0.95, -14 - (i === 1 ? 0.8 : 0), -1 + (i & 1) * 0.6], [0.65, 4.4 + (i === 1 ? 0.8 : 0), 0.65], '#d8f0ff', ice, '#ffffff')), box([0.4, 1, -0.6], [1.2, 3, 1.2], f, ice, '#ffffff'), box([1.8, 0.8, 0.2], [1, 2, 1], '#c8e4ff', ice, '#ffffff')];
  const shard = (x, y) => [box([x, y, -0.9], [1.7, 3.2, 1.7], '#bfe6ff', ice, '#ffffff', 0, 0.35), box([x + 0.4, y - 1.4, -0.5], [0.9, 6, 0.9], '#e8f8ff', ice, '#ffffff', 0, 0.35)];
  MODELS.frost_wraith = finalize({
    anim: 'float', height: 26,
    parts: [
      part('body', null, [0, 8, 0], [box([-4.4, 8.6, -2.8], [8.8, 8, 5.6], r, cloth, r2), box([-3.3, 3.6, -2.4], [6.6, 5.4, 4.8], r, cloth, r2), box([-3.6, 7.6, -2.7], [7.2, 1.2, 5.4], f, ice, '#ffffff'), box([-4.5, -1.2, -3.2], [9, 5.2, 6.4], rd, cloth, r2), box([-0.8, 3.2, -3.35], [1.6, 4.6, 0.5], r2, cloth, r),
        box([-5.9, 14.6, -3.9], [11.8, 2.9, 7.8], f, fur, '#c6d8ee'), box([-4.7, 17, -3.1], [9.4, 1.4, 6.2], f, fur, '#c6d8ee'), box([-1.1, 10.8, -3.2], [2.2, 2.6, 0.6], '#dfeeff', ice), box([-0.65, 11.2, -3.35], [1.3, 1.8, 0.5], e, glow), ...hem]),
      part('head', 'body', [0, 26, 0], [
        box([-3.3, 0, -3.3], [6.6, 6.8, 6], '#0c1428', flat), box([-4.5, 6, -4.7], [9, 2.6, 9], r, cloth, r2), box([-4.2, -0.4, 2.2], [8.4, 7.4, 2.2], r, cloth, r2), box([-3.4, 8.3, -3], [6.8, 1.5, 7.2], r, cloth, r2), box([-2, 8.8, 2.4], [4, 1.8, 3.6], r2, cloth, r), box([-1, 7.4, 5], [2, 1.8, 2.4], r2, cloth, r), box([-4.7, 5.7, -4.95], [9.4, 0.9, 1], f, fur),
        ...both([box([3.1, -0.5, -4.5], [1.5, 7, 8.6], r, cloth, r2), box([3, -0.5, -4.9], [1.5, 6.6, 0.8], f, fur), box([0.6, 2.9, -3.5], [2, 1, 0.4], e, glow), box([1.9, 3.7, -3.48], [1, 0.6, 0.4], e, glow), box([0.3, -0.4, -3.45], [0.5, 1.5, 0.4], '#d8f0ff', ice), box([1.4, -0.1, -3.45], [0.5, 1, 0.4], '#d8f0ff', ice)]),
        ...[-3.6, -1.3, 1.1, 3].map((x, i) => box([x - 0.1, 8.4, -4.2], [0.9, i % 3 ? 3.6 : 2.4, 0.9], '#e8f8ff', ice, '#ffffff'))]),
      part('armL', 'body', [-5, 24, 0], mir(arm)), part('armR', 'body', [5, 24, 0], arm),
      part('shard0', null, [0, 20, 0], shard(8, 0)), part('shard1', null, [0, 20, 0], shard(-9.5, 2)),
    ],
  });
}

{ // ---------------- jungle fowl and farm hens: a sickle tail, wing bars and a neck ruff
  const m = MODELS.chicken, at = (n) => m.parts[m.index[n]];
  at('tail').boxes = [box([-1.6, -1.2, -0.3], [3.2, 4, 2], '#ece8e0', feathers, '#cfc8bc'), box([-1.3, 1.6, 1.1], [2.6, 3.2, 1.3], '#f4f0e8', feathers, '#cfc8bc'), box([-0.9, 4.1, 1.9], [1.8, 1.8, 1.6], '#ece8e0', feathers, '#cfc8bc')];
  at('body').boxes.push(box([-2.6, 2.6, -3.6], [5.2, 1, 6.2], '#f4f0e8', feathers, '#dcd6cc'), box([-2.5, -2.4, -4.5], [5, 4.4, 0.8], '#ffffff', feathers, '#e6e0d6'));
  at('head').boxes.push(box([-2.3, -0.6, -1.8], [4.6, 2, 3.6], '#f4f0e8', feathers, '#dcd6cc'), box([-0.5, 7.2, -1.4], [1, 1, 1], '#d82828', flat), box([-0.5, 6.9, 0.3], [1, 0.9, 1.3], '#d82828', flat));
}

{ // ---------------- dune scorpion: dark shingled back, proper pincers, a sting that drips light
  const c = '#c08440', d = '#8a5226', dk = '#5e3418', tp = '#f0c878';
  const claw = [box([2.6, -1, -3.4], [2.2, 1.9, 4], c, scales, d), box([3, -1.6, -7.6], [3.8, 3.2, 4.6], d, scales, dk), box([3.2, 1.3, -7.2], [3.4, 0.7, 3.8], c, scales, d), box([5.4, -1.2, -10.8], [1.5, 2.2, 3.6], d, scales, dk), box([2.8, -1, -10], [1.3, 1.8, 2.8], d, scales, dk), box([5, -0.8, -11.6], [1, 1.3, 1.2], tp, flat), box([3.2, -0.7, -10.7], [0.9, 1.1, 1.1], tp, flat)];
  MODELS.dune_scorpion = arthropod({
    bodyY: 4, bw: 10, bh: 3.6, bl: 13, hw: 6.4, hh: 3.4, hl: 3.6, legs: 3, legLen: 5,
    colors: { body: c, body2: d, leg: d, eye: '#ffb030' },
    bodyExtra: [0, 1, 2, 3].map(i => box([-5.3 + i * 0.35, 1.3 + (i === 1 ? 0.5 : i === 2 ? 0.4 : 0), -6.4 + i * 3.3], [10.6 - i * 0.7, 1.5, 2.9], i & 1 ? dk : d, scales, dk)).concat([box([-4.6, -2.2, -6], [9.2, 0.6, 12], tp, noise)]),
    headExtra: both(claw).concat(both([box([0.4, -2.2, -4.5], [1, 1.8, 1.3], dk, flat), box([1.6, 1.5, -3.7], [1.2, 0.8, 1.4], dk, scales)])),
    extraParts: [
      part('tail0', 'body', [0, 5, 6.5], [box([-1.8, -0.4, -0.3], [3.6, 3.3, 2.6], c, scales, d), box([-1.5, 0.4, 2], [3, 2.8, 2.6], d, scales, dk)]),
      part('tail1', 'tail0', [0, 6, 10], [box([-1.5, 0, -1.2], [3, 2.9, 2.8], c, scales, d), box([-1.25, 2.6, -1], [2.5, 2.8, 2.4], d, scales, dk)]),
      part('tail2', 'tail1', [0, 11, 9.5], [box([-1.3, 0, -2.6], [2.6, 2.5, 3.8], c, scales, d), box([-1.5, -0.5, -5], [3, 3, 2.7], dk, scales, d), box([-0.9, -0.1, -5.5], [1.8, 1.8, 0.8], '#b8ff4a', glow), box([-0.5, -2, -5.4], [1, 2, 1], tp, flat), box([-0.3, -3.1, -5.2], [0.6, 1.3, 0.6], '#b8ff4a', glow)]),
    ],
    extraH: 9,
  });
}

// ======================================================================= used by wildlife.js
// --- songbird: a plump little thing with a dark cap, an eye stripe and a flicked-up tail
export const SONGBIRD = (() => {
  const c = '#8a6a3a', d = '#6a4a26', dk = '#4a3218', br = '#f0d040', w = '#f4ecd8';
  const leg = [box([-0.18, -1.6, -0.18], [0.36, 1.8, 0.36], '#c8865a', flat), box([-0.5, -1.6, -0.9], [0.25, 0.25, 1.1], '#c8865a', flat), box([0.25, -1.6, -0.9], [0.25, 0.25, 1.1], '#c8865a', flat), box([-0.12, -1.6, 0], [0.25, 0.25, 0.8], '#c8865a', flat)];
  const wing = [box([0, -2, -1.5], [0.55, 2.3, 3.2], d, feathers, dk), box([0.05, -1.6, 1.4], [0.45, 1.3, 1.9], dk, feathers, d), box([0.1, -0.6, -1.3], [0.55, 0.45, 2.2], w, flat)];
  return finalize({ anim: 'bird', height: 7, parts: [
    part('legL', null, [-0.75, 1.6, 0.2], leg), part('legR', null, [0.75, 1.6, 0.2], leg),
    part('body', null, [0, 3.1, 0], [box([-1.5, -1.6, -2], [3, 3.1, 3.9], c, feathers, d), box([-1.2, -1.3, 1.6], [2.4, 2.3, 1], c, feathers, d), box([-1.3, -1.4, -2.35], [2.6, 2.5, 0.8], br, feathers, br), box([-1.25, -1.85, -1.6], [2.5, 0.7, 3], w, feathers, '#e0d4b8')]),
    part('head', 'body', [0, 4.5, -1.3], [box([-1.25, -0.3, -1.5], [2.5, 2.3, 2.4], c, feathers, d), box([-1.3, 1.45, -1.55], [2.6, 0.75, 2.5], dk, feathers, d), box([-0.9, 2.1, -0.9], [1.8, 0.4, 1.7], dk, feathers, d), box([-0.35, 0.35, -2.7], [0.7, 0.45, 1.3], '#f0a030', flat), box([-0.28, 0.05, -2.3], [0.56, 0.35, 0.9], '#c87820', flat), box([-0.9, -0.35, -1.6], [1.8, 0.75, 0.5], br, feathers, br),
      ...both([box([1.06, 1.18, -0.9], [0.24, 0.26, 1.5], w, flat), box([1.2, 0.35, -1.25], [0.14, 0.75, 0.75], '#120d0a', flat), box([1.28, 0.75, -1.15], [0.1, 0.25, 0.25], '#ffffff', flat)])]),
    part('wingL', 'body', [-1.5, 4.1, 0], mir(wing)), part('wingR', 'body', [1.5, 4.1, 0], wing),
    part('tail', 'body', [0, 3.6, 2.4], [box([-0.75, -0.1, -0.2], [1.5, 0.4, 2], d, feathers, dk), box([-0.95, 0.15, 1.5], [1.9, 0.35, 1.5], dk, feathers, d)], { rest: [0.35, 0, 0] }),
  ] });
})();
// --- bog wisp: a flame with a face, trailing sparks
export const BOG_WISP = finalize({
  anim: 'wisp', height: 8,
  parts: [
    part('body', null, [0, 4, 0], [
      box([-2, -1.9, -2], [4, 3.3, 4], '#7fe060', noise, '#7fe060', 0, 0.75), box([-2.35, -1.4, -1.5], [4.7, 2.2, 3], '#6cd052', noise, '#6cd052', 0, 0.7), box([-1.55, 1.3, -1.4], [3.1, 1.3, 3], '#a4f084', noise, '#a4f084', 0, 0.9), box([-0.9, 2.5, -0.7], [1.9, 1.2, 1.9], '#c8ffa4', noise, '#c8ffa4', 0, 1.1), box([-0.3, 3.6, 0], [0.9, 1.2, 0.9], '#ecffd4', noise, '#ecffd4', 0, 1.4),
      box([-1.6, -2.7, -1.4], [1.2, 1, 1.2], '#4fb244', noise, '#4fb244', 0, 0.6), box([0.3, -3, -0.9], [1.2, 1.3, 1.2], '#4fb244', noise, '#4fb244', 0, 0.6), box([-0.8, -3.2, 0.5], [1.1, 1.5, 1.1], '#3c9a3c', noise, '#3c9a3c', 0, 0.5),
      ...both([box([0.45, -0.75, -2.12], [1, 1.5, 0.3], '#0e2210', flat), box([0.65, 0.1, -2.2], [0.4, 0.45, 0.2], '#f6ffe0', flat), box([2.2, -1.2, -1.2], [0.8, 1, 0.8], '#8fe870', noise, '#8fe870', 0, 0.8)]), box([-0.35, -1.45, -2.12], [0.7, 0.45, 0.3], '#0e2210', flat),
    ]),
    part('ring', 'body', [0, 4, 0], [[3.4, 0.6, 0], [-3.8, -0.6, 0.4], [0.3, 1.2, 3.5], [-0.4, -1.2, -3.9]].map(([x, y, z], i) => box([x, y, z], [0.5 + (i & 1) * 0.2, 0.5 + (i & 1) * 0.2, 0.5 + (i & 1) * 0.2], '#d8ffb0', glow))),
  ],
});
// --- dolphin: dark back, pale flanks, white belly and a built-in smile
export const DOLPHIN = (() => {
  const c = '#5f7ea2', d = '#46617f', s = '#a5bccf', w = '#eef3f6';
  return finalize({ anim: 'swim', height: 5, parts: [
    part('body', null, [0, 2.3, 0], [box([-2.2, -1.7, -7.5], [4.4, 3.9, 11], c, noise, d), box([-1.7, 2, -6.4], [3.4, 0.7, 10], d, noise, c), box([-1.9, -2.4, -7.3], [3.8, 1.4, 10.6], w, noise), box([-1.8, -1.5, 3], [3.6, 3.4, 4.7], c, noise, d),
      box([-0.4, 2.5, -1.2], [0.8, 1.3, 3.6], d, noise), box([-0.35, 3.7, 0], [0.7, 1.1, 2.6], d, noise), box([-0.3, 4.7, 1.2], [0.6, 0.7, 1.7], d, noise),
      ...both([box([2.05, -1.1, -6.8], [0.25, 1.3, 9.6], s, noise), box([1.8, -2, -5], [2.2, 0.5, 2.4], d, noise), box([3.6, -2.2, -4.1], [1.5, 0.45, 2.1], d, noise)])]),
    part('head', 'body', [0, 2.3, -7.5], [box([-1.9, -1.6, -3.4], [3.8, 3.6, 3.7], c, noise, d), box([-1.4, -0.6, -4.3], [2.8, 2.1, 1.2], c, noise, d), box([-1.6, -2.1, -3.2], [3.2, 1, 3.4], w, noise), box([-0.85, -1.2, -7.2], [1.7, 0.85, 3.2], c, noise, d), box([-0.75, -1.9, -6.8], [1.5, 0.65, 3.8], w, noise), box([-0.35, 1.9, -1.6], [0.7, 0.2, 0.9], '#26384c', flat),
      ...both([box([0.75, -1.35, -6.9], [0.2, 0.2, 3.4], '#26384c', flat), box([1.8, -1.2, -3.5], [0.2, 0.2, 1.1], '#26384c', flat), box([1.82, -1, -2.5], [0.18, 0.2, 0.6], '#26384c', flat), box([1.78, -0.3, -2.7], [0.2, 0.95, 0.95], '#2a1a12', EYE, d, 2)])]),
    part('tail', 'body', [0, 2.3, 7.5], [box([-1.45, -1.2, -0.3], [2.9, 2.8, 3], c, noise, d), box([-1, -0.8, 2.5], [2, 2, 2.8], d, noise, c), box([-1.1, -1.5, -0.2], [2.2, 0.6, 2.4], w, noise)]),
    part('fluke', 'tail', [0, 2.4, 12.5], [box([-1.3, -0.3, -0.6], [2.6, 0.6, 1.8], d, noise), ...both([box([0.6, -0.25, 0.2], [2.5, 0.5, 1.9], d, noise), box([2.8, -0.2, 1.1], [1.6, 0.4, 1.9], d, noise)])]),
  ] });
})();
