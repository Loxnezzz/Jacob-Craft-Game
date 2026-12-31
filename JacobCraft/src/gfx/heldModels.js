// 3D box models for weapons that are held pointing forward (crossbows, firearms, spears).
// Flat item sprites read badly when seen end-on, so these are built from boxes like creature models.
// Coordinates are metres in the hand frame: fist at the origin, -Z forward (muzzle/tip), +Y up.
import { PAT } from '../mobs/models.js';
import { mat4 } from '../core/math.js';

function C(h) { const v = parseInt(h.slice(1), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; }
const WOOD = C('#7a5432'), WOOD_D = C('#4e3420'), WOOD_L = C('#9a7044');
const IRON = C('#c4c8d0'), IRON_D = C('#6e737c');
const GUN = C('#3a4048'), GUN_L = C('#5e6670');
const BRASS = C('#c89a3a'), BRASS_D = C('#8a6420');
const STRING = C('#dcd8cc'), LEATHER = C('#6a4024'), FEATHER = C('#ece8e0');
const RED = C('#ff3a24'), POLY = C('#2b3338'), POLY_L = C('#46525a'), OLIVE = C('#4c5a34'), OLIVE_D = C('#35402a'), WARHEAD = C('#a83224'), WARHEAD_D = C('#741c14');
const REEF = C('#1d6f72'), REEF_L = C('#4cc7b0'), CORAL = C('#e8708c'), CORAL_D = C('#a83c5c'), COPPER = C('#c06a36'), COPPER_D = C('#8c4622');
const HEADS = { flint_spear: [C('#55555e'), C('#2e2e34')], iron_spear: [C('#d4d6dc'), C('#8a8e96')] };

// the rocket itself, nose along -Z, tail at the origin (shared by the launcher and the rocket in flight)
export function rocketModel(z = 0, lit = false) {
  const out = [];
  const A = (x0, y0, z0, x1, y1, z1, c, p = PAT.metal, c2 = c, e = 0) => out.push({ t: 0, a: [x0, y0, z0 + z], b: [x1, y1, z1 + z], c, p, c2, e });
  A(-0.022, -0.022, -0.2, 0.022, 0.022, 0, OLIVE, PAT.metal, OLIVE_D);
  A(-0.05, -0.05, -0.36, 0.05, 0.05, -0.2, WARHEAD, PAT.metal, WARHEAD_D);
  A(-0.036, -0.036, -0.43, 0.036, 0.036, -0.36, WARHEAD, PAT.metal, WARHEAD_D);
  A(-0.018, -0.018, -0.48, 0.018, 0.018, -0.43, BRASS, PAT.metal, BRASS_D);
  A(-0.07, -0.005, -0.06, 0.07, 0.005, 0.02, IRON_D, PAT.metal);
  A(-0.005, -0.07, -0.06, 0.005, 0.07, 0.02, IRON_D, PAT.metal);
  if (lit) A(-0.03, -0.03, 0.02, 0.03, 0.03, 0.16, C('#ffc050'), PAT.glow, C('#ffc050'), 5);
  return out;
}

// where each modern gun's sights sit, so aiming can bring them exactly to the centre of the screen
// (hip: how far the gun is held out, right and down when not aiming)
export const SIGHTS = { rifle: { y: 0.142, z: -0.40, scale: 1.1, hip: [0.02, -0.02, -0.07] }, launcher: { y: 0.21, z: -0.52, scale: 1.0, hip: [0.1, -0.05, -0.2] } };

// st: { load: 0..1 crank/load progress, loaded: bool, ammo: rounds in the magazine, ads: 0..1 aiming }
export function heldModel(it, st = {}) {
  if (!it || !it.tool) return null;
  const out = [];
  const A = (x0, y0, z0, x1, y1, z1, c, p = PAT.noise, c2 = c) => out.push({ t: 0, a: [x0, y0, z0], b: [x1, y1, z1], c, p, c2 });
  const L = (p0, p1, w, h, c, p = PAT.noise, c2 = c) => out.push({ t: 1, p0, p1, w, h, c, p, c2 });
  const glow = (x0, y0, z0, x1, y1, z1, c, e) => out.push({ t: 0, a: [x0, y0, z0], b: [x1, y1, z1], c, p: PAT.glow, c2: c, e });
  const type = it.tool.type;
  if (type === 'gun' && it.tool.gun === 'rifle') {
    const R = it.tool.reef;
    const B1 = R ? REEF : POLY, B2 = R ? REEF_L : POLY_L, M1 = R ? CORAL : COPPER, M2 = R ? CORAL_D : COPPER_D;
    A(-0.023, 0.03, -0.2, 0.023, 0.093, 0.1, GUN, PAT.metal, GUN_L);          // receiver
    A(0.0232, 0.056, -0.11, 0.0245, 0.08, -0.03, GUN_L, PAT.metal);           // ejection port
    A(-0.026, 0.036, -0.46, 0.026, 0.088, -0.2, B1, PAT.stripes, B2);         // handguard
    A(-0.012, 0.088, -0.45, 0.012, 0.1, 0.08, GUN_L, PAT.metal, GUN);         // top rail
    A(-0.009, 0.054, -0.62, 0.009, 0.072, -0.46, GUN, PAT.metal, GUN_L);      // barrel
    A(-0.016, 0.047, -0.69, 0.016, 0.079, -0.62, GUN_L, PAT.metal, GUN);      // muzzle brake
    A(-0.0165, 0.057, -0.675, 0.0165, 0.069, -0.635, C('#101216'), PAT.flat);
    L([0, 0.04, 0.005], [0, -0.09, 0.055], 0.034, 0.044, B1, PAT.noise, B2);  // grip
    A(-0.004, 0.0, -0.065, 0.004, 0.01, 0.0, GUN_L, PAT.metal);               // trigger guard
    A(-0.003, 0.008, -0.036, 0.003, 0.03, -0.026, IRON_D, PAT.metal);         // trigger
    // magazine: slides out and a fresh one slides in while reloading
    const k = st.load || 0;
    const drop = k <= 0 ? 0 : k < 0.32 ? Math.max(0, (k - 0.12) / 0.2) * 0.34 : k < 0.62 ? Math.max(0, 1 - (k - 0.4) / 0.2) * 0.34 : 0;
    if (!(k > 0.31 && k < 0.41)) {
      L([0, 0.034 - drop, -0.12], [0, -0.075 - drop, -0.14], 0.029, 0.062, M1, PAT.metal, M2);
      L([0, -0.07 - drop, -0.139], [0, -0.15 - drop, -0.172], 0.028, 0.06, M1, PAT.metal, M2);
    }
    if (!(st.ads > 0.6)) {
      A(-0.011, 0.05, 0.1, 0.011, 0.076, 0.24, GUN_L, PAT.metal, GUN);        // stock tube
      A(-0.02, -0.02, 0.2, 0.02, 0.088, 0.27, B1, PAT.noise, B2);             // butt
    }
    // red-dot sight
    A(-0.017, 0.1, -0.085, 0.017, 0.11, -0.01, GUN, PAT.metal);
    A(-0.027, 0.11, -0.055, -0.022, 0.172, -0.035, GUN, PAT.metal); A(0.022, 0.11, -0.055, 0.027, 0.172, -0.035, GUN, PAT.metal);
    A(-0.027, 0.167, -0.055, 0.027, 0.173, -0.035, GUN, PAT.metal);
    glow(-0.0016, 0.1404, -0.0462, 0.0016, 0.1436, -0.045, R ? C('#5affe0') : RED, 7);
    if (R) { glow(-0.0268, 0.05, -0.42, -0.0262, 0.058, -0.24, REEF_L, 1.6); glow(0.0262, 0.05, -0.42, 0.0268, 0.058, -0.24, REEF_L, 1.6); A(-0.006, 0.1, 0.02, 0.006, 0.122, 0.05, CORAL, PAT.noise, CORAL_D); }
    return out;
  }
  if (type === 'gun' && it.tool.gun === 'launcher') {
    const back = st.ads > 0.6 ? 0.2 : 0.4;                                    // the tail rests on the shoulder, out of view, when aiming
    A(-0.046, 0.055, -0.5, 0.046, 0.147, back, OLIVE, PAT.metal, OLIVE_D);    // tube
    A(-0.054, 0.068, -0.5, 0.054, 0.134, back, OLIVE, PAT.metal, OLIVE_D);
    A(-0.06, 0.05, -0.14, 0.06, 0.152, 0.14, WOOD, PAT.bark, WOOD_D);         // heat guard
    A(-0.064, 0.046, -0.16, 0.064, 0.156, -0.14, BRASS, PAT.metal, BRASS_D); A(-0.064, 0.046, 0.14, 0.064, 0.156, 0.16, BRASS, PAT.metal, BRASS_D);
    A(-0.062, 0.048, -0.53, 0.062, 0.154, -0.5, GUN, PAT.metal, GUN_L);       // front ring
    if (back > 0.3) A(-0.066, 0.044, 0.4, 0.066, 0.158, 0.43, GUN, PAT.metal, GUN_L);
    if (back > 0.3) A(-0.08, 0.03, 0.43, 0.08, 0.172, 0.48, GUN, PAT.metal, GUN_L); // back-blast cone
    L([0, 0.055, 0.0], [0, -0.09, 0.05], 0.036, 0.046, GUN, PAT.metal, GUN_L); // grip
    A(-0.004, 0.0, -0.06, 0.004, 0.01, 0.0, GUN_L, PAT.metal); A(-0.003, 0.008, -0.034, 0.003, 0.055, -0.024, IRON_D, PAT.metal);
    L([0, 0.055, -0.26], [0, -0.06, -0.24], 0.034, 0.04, WOOD, PAT.bark, WOOD_D); // fore grip
    // ring sight with a glowing front post
    A(-0.028, 0.147, -0.03, -0.022, 0.24, -0.02, GUN, PAT.metal); A(0.022, 0.147, -0.03, 0.028, 0.24, -0.02, GUN, PAT.metal); A(-0.028, 0.234, -0.03, 0.028, 0.24, -0.02, GUN, PAT.metal);
    A(-0.003, 0.147, -0.44, 0.003, 0.206, -0.434, GUN, PAT.metal); glow(-0.0036, 0.206, -0.441, 0.0036, 0.214, -0.433, RED, 5);
    const k = st.load || 0;
    if (st.ammo > 0 || k > 0.35) {
      const off = st.ammo > 0 ? 0 : -Math.max(0, 1 - (k - 0.35) / 0.35) * 0.5;
      for (const b of rocketModel(-0.4 + off)) { b.a[1] += 0.101; b.b[1] += 0.101; out.push(b); }
    }
    return out;
  }
  if (type === 'crossbow') {
    A(-0.024, 0.02, -0.40, 0.024, 0.06, 0.10, WOOD, PAT.bark, WOOD_D);       // stock
    A(-0.009, 0.06, -0.40, 0.009, 0.066, -0.03, WOOD_D);                     // bolt groove
    A(-0.03, -0.035, 0.06, 0.03, 0.06, 0.22, WOOD_D, PAT.bark, WOOD);        // butt
    A(-0.018, -0.07, -0.02, 0.018, 0.02, 0.05, WOOD);                        // grip
    A(-0.006, -0.04, -0.06, 0.006, 0.02, -0.035, IRON_D, PAT.metal);          // trigger
    A(-0.032, 0.012, -0.44, 0.032, 0.068, -0.39, IRON, PAT.metal, IRON_D);   // front cap
    A(-0.03, 0.055, -0.08, 0.03, 0.075, -0.03, IRON_D, PAT.metal);            // latch
    const tipL = [-0.21, 0.045, -0.35], tipR = [0.21, 0.045, -0.35];
    L([0, 0.045, -0.415], [-0.11, 0.045, -0.395], 0.024, 0.032, WOOD_L, PAT.bark, WOOD);
    L([-0.11, 0.045, -0.395], tipL, 0.02, 0.028, WOOD_L, PAT.bark, WOOD);
    L([0, 0.045, -0.415], [0.11, 0.045, -0.395], 0.024, 0.032, WOOD_L, PAT.bark, WOOD);
    L([0.11, 0.045, -0.395], tipR, 0.02, 0.028, WOOD_L, PAT.bark, WOOD);
    A(tipL[0] - 0.012, 0.03, tipL[2] - 0.012, tipL[0] + 0.012, 0.06, tipL[2] + 0.012, IRON, PAT.metal);
    A(tipR[0] - 0.012, 0.03, tipR[2] - 0.012, tipR[0] + 0.012, 0.06, tipR[2] + 0.012, IRON, PAT.metal);
    const pull = st.loaded ? 1 : (st.load || 0);
    const nock = [0, 0.066, -0.34 + 0.27 * pull];
    L(tipL, nock, 0.006, 0.006, STRING, PAT.flat);
    L(tipR, nock, 0.006, 0.006, STRING, PAT.flat);
    if (st.loaded) {
      L([0, 0.074, -0.07], [0, 0.074, -0.45], 0.012, 0.012, WOOD_L, PAT.flat, WOOD);
      L([0, 0.074, -0.45], [0, 0.074, -0.5], 0.022, 0.006, IRON, PAT.metal);
      L([0, 0.074, -0.07], [0, 0.074, -0.12], 0.03, 0.004, FEATHER, PAT.flat);
    }
    return out;
  }
  if (type === 'gun' && it.tool.gun === 'lobber') {
    const TUBE = C('#4a5058'), TUBE_L = C('#6a727c'), REDT = C('#c8382c'), REDT_D = C('#8a2018');
    A(-0.055, 0.03, -0.62, 0.055, 0.14, 0.08, TUBE, PAT.metal, TUBE_L);          // fat tube
    for (const z of [-0.6, -0.34, -0.06]) A(-0.064, 0.021, z - 0.035, 0.064, 0.149, z, BRASS, PAT.metal, BRASS_D);   // bands
    A(-0.047, 0.038, -0.632, 0.047, 0.132, -0.615, GUN, PAT.metal);               // dark bore
    if (st.loaded) {
      A(-0.044, 0.041, -0.67, 0.044, 0.129, -0.6, REDT, PAT.cloth, REDT_D);         // the charge, nose out
      A(-0.045, 0.07, -0.674, 0.045, 0.1, -0.6, C('#e8e0c8'), PAT.cloth);         // its paper band
      L([0, 0.085, -0.67], [0, 0.11, -0.71], 0.006, 0.006, STRING, PAT.flat);      // fuse
    }
    A(-0.06, 0.025, 0.08, 0.06, 0.145, 0.12, BRASS, PAT.metal, BRASS_D);         // breech cap
    A(-0.01, 0.14, -0.2, 0.01, 0.175, -0.16, GUN_L, PAT.metal);                  // sight
    A(-0.008, 0.14, -0.58, 0.008, 0.165, -0.56, GUN_L, PAT.metal);
    L([0, 0.035, -0.02], [0, -0.1, 0.04], 0.04, 0.055, WOOD, PAT.bark, WOOD_D);  // grip
    A(-0.03, -0.04, -0.3, 0.03, 0.035, -0.22, WOOD, PAT.bark, WOOD_D);           // fore-grip
    L([0, 0.06, 0.1], [0, -0.03, 0.36], 0.05, 0.08, WOOD, PAT.bark, WOOD_D);     // shoulder stock
    A(-0.004, 0.0, -0.075, 0.004, 0.03, -0.06, GUN_L, PAT.metal);                // trigger
    return out;
  }
  if (type === 'gun' && it.tool.gun === 'shotgun') {
    // side-by-side double barrel: dark steel tubes on a walnut fore-end, a break-open hinge, a long stock
    for (const x of [-0.019, 0.019]) {
      A(x - 0.017, 0.052, -0.66, x + 0.017, 0.086, -0.02, GUN, PAT.metal, GUN_L);
      A(x - 0.012, 0.057, -0.664, x + 0.012, 0.081, -0.655, C('#101216'), PAT.flat);   // bores
    }
    A(-0.004, 0.084, -0.64, 0.004, 0.094, -0.04, GUN_L, PAT.metal);               // rib between the barrels
    A(-0.004, 0.092, -0.65, 0.004, 0.102, -0.628, BRASS, PAT.metal, BRASS_D);      // bead sight
    A(-0.03, 0.026, -0.42, 0.03, 0.058, -0.16, WOOD, PAT.bark, WOOD_D);            // fore-end
    A(-0.033, 0.024, -0.04, 0.033, 0.09, 0.06, GUN_L, PAT.metal, GUN);             // receiver
    for (const x of [-0.016, 0.016]) L([x, 0.08, 0.05], [x, 0.11, 0.075], 0.008, 0.012, GUN, PAT.metal);   // twin hammers
    L([0, 0.05, 0.05], [0, -0.06, 0.4], 0.05, 0.078, WOOD, PAT.bark, WOOD_D);       // stock
    A(-0.027, -0.08, 0.36, 0.027, -0.0, 0.41, C('#2a1a10'), PAT.cloth);            // butt pad
    A(-0.004, -0.004, -0.06, 0.004, 0.026, 0.02, GUN_L, PAT.metal);                // trigger guard
    A(-0.003, 0.006, -0.03, 0.003, 0.026, -0.02, GUN, PAT.metal);
    if (st.load > 0 && !st.loaded) {
      // broken open while loading: shells showing in the breech
      A(-0.04, 0.05, -0.025, -0.002, 0.088, -0.005, C('#c8382c'), PAT.cloth);
      A(0.002, 0.05, -0.025, 0.04, 0.088, -0.005, C('#c8382c'), PAT.cloth);
    }
    return out;
  }
  if (type === 'gun' && it.tool.gun === 'pistol') {
    A(-0.017, 0.05, -0.36, 0.017, 0.084, 0.0, GUN, PAT.metal, GUN_L);       // barrel
    A(-0.021, 0.046, -0.378, 0.021, 0.088, -0.35, BRASS, PAT.metal, BRASS_D); // muzzle ring
    A(-0.02, 0.026, -0.25, 0.02, 0.056, 0.02, WOOD, PAT.bark, WOOD_D);       // forestock
    A(0.017, 0.034, -0.045, 0.026, 0.078, 0.045, BRASS, PAT.metal, BRASS_D); // lock plate
    L([0.004, 0.072, 0.025], [0.004, 0.112, 0.045], 0.012, 0.016, GUN_L, PAT.metal);  // hammer
    A(-0.008, 0.082, -0.03, 0.008, 0.104, -0.008, GUN_L, PAT.metal);         // frizzen
    L([0, 0.045, 0.0], [0, -0.1, 0.075], 0.036, 0.05, WOOD, PAT.bark, WOOD_D); // grip
    L([0, -0.088, 0.07], [0, -0.118, 0.084], 0.044, 0.058, BRASS, PAT.metal, BRASS_D); // butt cap
    A(-0.004, 0.0, -0.065, 0.004, 0.012, -0.005, BRASS, PAT.metal);           // trigger guard
    A(-0.003, 0.008, -0.034, 0.003, 0.03, -0.024, GUN, PAT.metal);            // trigger
    return out;
  }
  if (type === 'gun') {
    A(-0.022, 0.05, -0.58, 0.022, 0.094, 0.02, BRASS, PAT.metal, BRASS_D);  // barrel
    A(-0.03, 0.042, -0.62, 0.03, 0.102, -0.578, BRASS, PAT.metal, BRASS_D); // flare
    A(-0.04, 0.032, -0.652, 0.04, 0.112, -0.618, BRASS, PAT.metal, BRASS_D);
    A(-0.026, 0.02, -0.42, 0.026, 0.056, 0.03, WOOD, PAT.bark, WOOD_D);      // forestock
    A(0.022, 0.03, -0.03, 0.031, 0.082, 0.06, GUN, PAT.metal, GUN_L);        // lock
    L([0.004, 0.08, 0.03], [0.004, 0.122, 0.052], 0.013, 0.018, GUN_L, PAT.metal);
    L([0, 0.045, 0.02], [0, -0.07, 0.38], 0.046, 0.075, WOOD, PAT.bark, WOOD_D); // shoulder stock
    A(-0.004, -0.002, -0.07, 0.004, 0.012, 0.0, GUN_L, PAT.metal);
    A(-0.003, 0.006, -0.04, 0.003, 0.028, -0.03, GUN, PAT.metal);
    return out;
  }
  if (type === 'spear') {
    const [h, h2] = HEADS[it.name] || HEADS.iron_spear;
    L([0, 0, 0.3], [0, 0, -0.86], 0.03, 0.03, WOOD_L, PAT.bark, WOOD);       // shaft
    A(-0.021, -0.021, -0.9, 0.021, 0.021, -0.83, LEATHER, PAT.cloth);        // binding
    A(-0.021, -0.021, -0.05, 0.021, 0.021, 0.05, LEATHER, PAT.cloth);        // hand wrap
    L([0, 0, -0.86], [0, 0, -1.2], 0.09, 0.016, h, PAT.metal, h2);           // leaf blade
    L([0, 0, -0.86], [0, 0, -1.14], 0.016, 0.07, h, PAT.metal, h2);
    L([0, 0, -1.18], [0, 0, -1.26], 0.03, 0.012, h, PAT.metal, h2);          // tip
    A(-0.018, -0.018, 0.3, 0.018, 0.018, 0.33, IRON_D, PAT.metal);            // butt cap
    return out;
  }
  return null;
}

// Push a held model's boxes. H = view-space hand matrix, invView converts view -> camera-relative world.
export function pushHeldModel(er, boxes, H, invView, light) {
  const tmp = mat4.create();
  const base = light;
  for (const b of boxes) {
    const M = mat4.create();
    light = b.e ? [base[0], base[1], base[2], b.e] : base;
    if (b.t === 0) {
      M.set(H);
      mat4.translate(M, M, b.a[0], b.a[1], b.a[2]);
      const sx = b.b[0] - b.a[0], sy = b.b[1] - b.a[1], sz = b.b[2] - b.a[2];
      mat4.scale(M, M, sx, sy, sz);
      er.pushBox(mat4.multiply(tmp, invView, M).slice(), b.c, b.p, b.c2, 0, sx * 16, sy * 16, sz * 16, 3, light);
    } else {
      const dx = b.p1[0] - b.p0[0], dy = b.p1[1] - b.p0[1], dz = b.p1[2] - b.p0[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      // side axis (horizontal, perpendicular to the bar) and up axis
      let sxv = -dz, syv = 0, szv = dx; let sl = Math.hypot(sxv, syv, szv);
      if (sl < 1e-5) { sxv = 1; syv = 0; szv = 0; sl = 1; }
      sxv /= sl; syv /= sl; szv /= sl;
      const ux = (dy * szv - dz * syv) / len, uy = (dz * sxv - dx * szv) / len, uz = (dx * syv - dy * sxv) / len;
      const L = mat4.create();
      L[0] = sxv * b.w; L[1] = syv * b.w; L[2] = szv * b.w;
      L[4] = ux * b.h; L[5] = uy * b.h; L[6] = uz * b.h;
      L[8] = dx; L[9] = dy; L[10] = dz;
      L[12] = b.p0[0] - (sxv * b.w + ux * b.h) / 2; L[13] = b.p0[1] - (syv * b.w + uy * b.h) / 2; L[14] = b.p0[2] - (szv * b.w + uz * b.h) / 2;
      mat4.multiply(M, H, L);
      er.pushBox(mat4.multiply(tmp, invView, M).slice(), b.c, b.p, b.c2, 0, b.w * 16, b.h * 16, len * 16, 3, light);
    }
  }
}
