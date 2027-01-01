// 16x16 pictures for the food items. Every painter gets the sprite `s` (s.set(x, y, colour)); the inner outline is
// added afterwards by drawItemSprite.
const R = {
  crust: ['#6b3f16', '#9a6426', '#c98a3c', '#e3ae5e', '#f6d79a'], choc: ['#2a130a', '#45210f', '#66351a', '#8a4e28', '#b67a48'],
  red: ['#6e0f0c', '#a81c14', '#d8352a', '#f06a50', '#ffb09a'], cherry: ['#4e0614', '#8c0c24', '#c41c3a', '#ec4a64', '#ffa8b4'],
  cheese: ['#9a6208', '#d8950f', '#f6bd2a', '#ffdc66', '#fff2b4'], green: ['#1c4a14', '#2f7420', '#4aa030', '#7ac850', '#b8ec8c'],
  pink: ['#9a2f58', '#d0507e', '#f07ea6', '#ffb0ca', '#ffe2ec'], orange: ['#8a3c04', '#c8620a', '#f58a16', '#ffb44c', '#ffe0a8'],
  yellow: ['#8a6404', '#c89a0e', '#f4cc2c', '#ffe468', '#fff6b8'], purple: ['#2c1040', '#4e2070', '#7a3aa4', '#a868d0', '#dcb0f4'],
  cream: ['#a89878', '#d0c2a0', '#ece2c6', '#faf4e0', '#ffffff'], meat: ['#3a1c0a', '#5e3014', '#844a22', '#a86a34', '#cc9056'],
  peach: ['#a04420', '#dc7038', '#f89a58', '#ffc08a', '#ffe4c8'], spud: ['#5a3c18', '#7e5828', '#a47a3e', '#c49c5c', '#e4c890'],
  gold: ['#6a4a06', '#b48a12', '#e8bc28', '#f8dc5c', '#fff4b0'], wood: ['#3f2c19', '#5e4128', '#7f5a36', '#a07a48', '#bf9a5e'],
  star: ['#1a3a8a', '#2f6ad0', '#5aa8f8', '#a0dcff', '#f0fcff'], fish: ['#8a4a2a', '#c87848', '#f0a070', '#ffc8a0', '#ffe8d4'],
  teal: ['#0c4c54', '#178c98', '#34c8d2', '#8aeef2', '#e0fdff'],
  raw: ['#6e1420', '#a82a36', '#d84c54', '#f28284', '#ffc6c2'], game: ['#2c060e', '#54101c', '#7e1e2c', '#a83c48', '#d87e82'], glaze: ['#3c1206', '#74290c', '#ae4c16', '#e07e2c', '#ffbc64'],
};
const at = (r, t) => r[Math.max(0, Math.min(4, Math.round(t * 4)))];
const each = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y); };

// a rounded lump lit from the upper left
function blob(s, cx, cy, rx, ry, r, lift = 0) {
  each(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v > 1) return;
    s.set(x, y, at(r, 0.56 + lift - u * 0.24 - v * 0.34));
  });
}
const rect = (s, x0, y0, x1, y1, r, t = 0.5) => each(x0, y0, x1, y1, (x, y) => s.set(x, y, typeof r === 'string' ? r : at(r, t + (x === x0 ? 0.2 : x === x1 ? -0.2 : 0) + (y === y0 ? 0.15 : y === y1 ? -0.15 : 0))));
const line = (s, x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) s.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
const dots = (s, c, ...p) => { for (const [x, y] of p) s.set(x, y, c); };
// letters stand for colours; '.' is empty
const map = (s, rows, key, oy = 0) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && key[ch]) s.set(x, y + oy, key[ch]); }));

function bowl(s, r, bits) {
  each(1, 7, 14, 14, (x, y) => { const w = y < 9 ? 7 : 7 - (y - 8) * 0.75; if (Math.abs(x - 7.5) <= w) s.set(x, y, at(R.wood, 0.75 - (x - 2) * 0.045 - (y - 8) * 0.05)); });
  each(1, 4, 14, 9, (x, y) => { const e = ((x - 7.5) / 7) ** 2 + ((y - 6.5) / 2.6) ** 2; if (e <= 1) s.set(x, y, e > 0.72 ? at(R.wood, 0.95) : at(r, 0.55 - (x - 7) * 0.03 + (y < 6 ? 0.12 : 0))); });
  bits && bits();
}
function glass(s, r, garnish) {
  each(4, 3, 11, 14, (x, y) => { const w = 4 - (y - 3) * 0.09; if (Math.abs(x - 7.5) > w) return; s.set(x, y, y < 5 ? '#dff2fa' : y > 13 ? '#a8c4d2' : x === 4 || x === 5 ? at(r, 0.95) : at(r, 0.62 - (x - 6) * 0.07)); });
  garnish && garnish();
}
const straw = (s, c, d = '#ffffff') => { for (let i = 0; i < 6; i++) { s.set(8 + i * 0.6, 6 - i, i & 1 ? c : d); } };
function pie(s, r) {
  each(1, 8, 14, 13, (x, y) => { const w = 7 - (y - 8) * 0.55; if (Math.abs(x - 7.5) <= w) s.set(x, y, at(R.crust, 0.6 - (x - 7) * 0.05 + (x % 2 ? 0.12 : -0.08))); });
  each(0, 3, 15, 10, (x, y) => {
    const e = ((x - 7.5) / 7.4) ** 2 + ((y - 6.5) / 3.6) ** 2; if (e > 1) return;
    s.set(x, y, e > 0.66 ? at(R.crust, 0.85 - (x + y) % 2 * 0.2) : (x + y) % 4 === 0 || (x - y + 20) % 4 === 0 ? at(R.crust, 0.9) : at(r, 0.5));
  });
}
function donut(s, r, sprinkles) {
  each(1, 1, 14, 14, (x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.8); if (d > 6.6 || d < 1.9) return;
    const wob = 5.4 + Math.sin(Math.atan2(y - 7.8, x - 7.5) * 5) * 0.5;
    s.set(x, y, d > wob ? at(R.crust, 0.6 - (y - 8) * 0.05) : at(r, 0.62 - (x + y - 15) * 0.035));
  });
  sprinkles.forEach((c, i) => { const a = i * 2.4; s.set(7.5 + Math.cos(a) * (3.4 + i % 2), 7.6 + Math.sin(a) * (3.4 + i % 2), c); });
}
function cone(s, r, top) {
  each(4, 8, 11, 15, (x, y) => { if (Math.abs(x - 7.5) <= 3.6 - (y - 8) * 0.5) s.set(x, y, (x + y) % 3 === 0 ? R.crust[1] : at(R.crust, 0.75 - (x - 6) * 0.08)); });
  blob(s, 7.5, 5.4, 4.8, 4.2, r, 0.08); rect(s, 3, 8, 12, 8, r, 0.45); s.set(4, 9, r[2]); s.set(10, 9, r[1]);
  top && top();
}
const SPRINKLES = ['#5ae8ff', '#ffe468', '#7ac850', '#ffffff', '#a868d0', '#ff7a3a', '#5ae8ff', '#ffe468'];
const leaf = (s, x, y) => dots(s, R.green[3], [x, y], [x + 1, y - 1], [x + 1, y]);

// ---- meat helpers; `c` is true once it has been cooked ----
const bone = (s, x0, y0, x1, y1) => { line(s, x0, y0, x1, y1, R.cream[3]); line(s, x0 + 1, y0, x1 + 1, y1, R.cream[1]); dots(s, R.cream[4], [x1, y1], [x1 - 1, y1], [x1, y1 - 1]); dots(s, R.cream[2], [x1 + 1, y1 + 1], [x1 + 2, y1]); };
function ribs(s, r, c) {
  for (const x of [2, 5, 8, 11, 14]) { s.set(x, 2, R.cream[4]); s.set(x, 3, R.cream[3]); s.set(x - 1, 2, R.cream[2]); }
  each(1, 4, 15, 13, (x, y) => { const top = 4 + (x % 3 === 0 ? 1 : 0), bot = 13 - Math.round(Math.abs(x - 7) * 0.22); if (y < top || y > bot) return; const rib = (x + 1) % 3 === 0; s.set(x, y, y === bot ? at(r, 0.1) : rib ? at(r, 0.86 - (y - 4) * 0.04) : at(r, 0.42 - (y - 4) * 0.02)); });
  if (c) dots(s, R.glaze[4], [4, 6], [7, 5], [10, 7], [13, 6]); else each(1, 12, 13, 12, (x) => x % 2 && s.set(x, 12, '#ffe2dc'));
}
function ham(s, r, c) {
  blob(s, 9, 7.6, 6.4, 5.8, r, c ? 0.04 : 0.08); bone(s, 4, 11, 1, 14);
  if (c) { each(3, 2, 15, 13, (x, y) => { const e = ((x - 9) / 6.4) ** 2 + ((y - 7.6) / 5.8) ** 2; if (e < 0.86 && ((x + y) % 4 === 0 || (x - y + 20) % 4 === 0)) s.set(x, y, at(r, (x + y) % 4 === 0 && (x - y + 20) % 4 === 0 ? 0 : 0.24)); }); dots(s, r[4], [7, 4], [9, 4], [6, 6]); }
  else { each(3, 2, 15, 13, (x, y) => { const e = ((x - 9) / 6.4) ** 2 + ((y - 7.6) / 5.8) ** 2; if (e < 1 && e > 0.74) s.set(x, y, '#fff0ea'); }); blob(s, 10.4, 7.4, 1.6, 1.5, R.cream, 0.2); }
}
function chops(s, r, c) {
  line(s, 7, 8, 11, 1, R.cream[4]); line(s, 8, 8, 12, 1, R.cream[2]); line(s, 12, 9, 15, 3, R.cream[4]);
  for (const [x, y, k] of [[5, 10.4, 4.3], [11.6, 11.8, 3.4]]) { blob(s, x, y, k, k * 0.92, c ? r : R.cream, c ? -0.12 : 0.25); blob(s, x - 0.2, y + 0.1, k * 0.72, k * 0.66, r, c ? 0.14 : 0.04); }
  if (c) dots(s, r[0], [3, 9], [4, 10], [5, 11], [6, 9], [7, 10], [10, 11], [11, 12], [12, 11]);
}
function leg(s, r, c) {
  bone(s, 4, 11, 1, 14);
  each(2, 0, 15, 13, (x, y) => { const u = (x - 11) * -0.707 + (y - 4.4) * 0.707, v = (x - 11) * 0.707 + (y - 4.4) * 0.707; if (u < -5 || u > 9.6) return; const w = 4.9 * Math.sqrt(Math.max(0, 1 - Math.max(0, -u / 5) ** 2)) * (1 - Math.max(0, u) * 0.082); if (Math.abs(v) <= w) s.set(x, y, Math.abs(v) > w - 0.9 && !c ? '#ffe9e2' : at(r, 0.58 - v * 0.07 - u * 0.012)); });
  if (c) { dots(s, r[0], [8, 3], [9, 5], [11, 6], [7, 7], [10, 8]); dots(s, R.green[3], [10, 3], [8, 6], [12, 5], [6, 9]); dots(s, r[4], [9, 2], [10, 2]); }
}
function tbone(s, r, c) {
  each(1, 1, 14, 14, (x, y) => { const e = ((x - 7.5) / 6.9) ** 2 + ((y - (y < 7 ? 6.4 : 6.8)) / (y < 7 ? 5 : 7.6 - Math.abs(x - 6.5) * 0.35)) ** 2; if (e < 1) s.set(x, y, e > 0.72 ? (c ? r[1] : '#fff0ea') : at(r, 0.6 - (x - 6) * 0.03 - (y - 6) * 0.03)); });
  each(4, 3, 11, 4, (x, y) => s.set(x, y, R.cream[y === 3 ? 4 : 2])); each(7, 5, 8, 11, (x, y) => s.set(x, y, R.cream[x === 7 ? 4 : 2]));
  if (c) for (const [a, b2] of [[2, 8], [3, 11], [10, 7], [10, 10]]) line(s, a, b2, a + 2, b2 - 2, r[0]);
}
function wings(s, r, c) {
  for (const [x, y, d] of [[4.6, 5, 1], [10.4, 10.6, 1]]) { blob(s, x - 1.6, y + 1.4, 2.7, 2.3, r, 0.04); blob(s, x + 1.8 * d, y - 0.6, 2.9, 2.2, r, 0.12); line(s, x + 4, y - 2, x + 5, y - 3, R.cream[3]); s.set(x + 5, y - 3, R.cream[4]); if (c) { s.set(x, y, r[0]); s.set(x + 2, y + 1, r[1]); s.set(x - 2, y + 2, r[0]); s.set(x + 1, y - 2, r[4]); } else s.set(x - 2, y, R.cream[4]); }
}
function roast(s, r, c) {
  blob(s, 7.5, 8.4, 7, 5.2, r, c ? 0.02 : 0.05); each(1, 3, 14, 13, (x, y) => { const e = ((x - 7.5) / 7) ** 2 + ((y - 8.4) / 5.2) ** 2; if (e > 1) return; if (x === 4 || x === 7 || x === 10) s.set(x + (y < 5 || y > 11 ? 0 : (x < 7 ? -1 : x > 7 ? 1 : 0)), y, R.cream[y < 8 ? 3 : 1]); });
  blob(s, 1.6, 8.4, 1.5, 3, c ? R.meat : R.cream, 0.2); if (c) dots(s, R.green[3], [6, 4], [9, 5], [5, 6]);
}
function links(s, r, c) {
  for (const [x, y] of [[4.5, 4], [11, 7.4], [5, 11.6]]) { blob(s, x, y, 4.2, 2.4, r, 0.06); if (c) for (let i = -2; i <= 2; i += 2) { s.set(x + i, y - 1, r[0]); s.set(x + i - 1, y, r[0]); } else s.set(x - 1, y - 1, r[4]); }
  dots(s, R.crust[1], [8, 5], [8, 10], [0, 4], [1, 12]);
}
function shank(s, r, c) {
  line(s, 1, 13, 14, 2, R.cream[3]); line(s, 2, 14, 15, 3, R.cream[1]); dots(s, R.cream[4], [0, 13], [1, 14], [1, 12], [14, 1], [15, 2], [13, 1]); dots(s, R.cream[2], [2, 15], [15, 4]);
  blob(s, 7.4, 8.2, 5, 4.8, r, 0.04); each(2, 3, 13, 13, (x, y) => { const e = ((x - 7.4) / 5) ** 2 + ((y - 8.2) / 4.8) ** 2; if (!c && e < 1 && e > 0.78) s.set(x, y, '#ffe9e2'); }); dots(s, c ? r[0] : r[4], [6, 6], [8, 9], [9, 6], [5, 9]);
}
function medallions(s, r, c) {
  for (const [x, y] of [[9.6, 5.4], [5.6, 10]]) { blob(s, x, y + 1, 5, 3.7, r, -0.3); blob(s, x, y, 5, 3.6, r, 0.05); blob(s, x, y, 2.6, 1.7, c ? R.raw : r, c ? -0.1 : 0.22); }
  if (c) { dots(s, R.green[3], [3, 4], [4, 3], [5, 4], [4, 5], [3, 6]); dots(s, R.cherry[3], [12, 11], [13, 12], [11, 13]); }
}

export const FOOD_ART = {
  // ---- meat, every cut with its own shape ----
  raw_ribs(s) { ribs(s, R.raw); }, bbq_ribs(s) { ribs(s, R.glaze, true); },
  raw_ham(s) { ham(s, R.raw); }, roast_ham(s) { ham(s, R.glaze, true); },
  raw_lamb_chops(s) { chops(s, R.raw); }, lamb_chops(s) { chops(s, R.meat, true); },
  raw_lamb_leg(s) { leg(s, R.raw); }, roast_lamb_leg(s) { leg(s, R.meat, true); },
  raw_tbone(s) { tbone(s, R.raw); }, tbone_steak(s) { tbone(s, R.meat, true); },
  raw_wings(s) { wings(s, R.peach); }, crispy_wings(s) { wings(s, R.glaze, true); },
  raw_boar(s) { roast(s, R.game); }, boar_roast(s) { roast(s, R.meat, true); },
  raw_sausage(s) { links(s, R.raw); }, sausage(s) { links(s, R.glaze, true); },
  raw_mutton(s) { shank(s, R.raw); }, cooked_mutton(s) { shank(s, R.meat, true); },
  raw_venison(s) { medallions(s, R.game); }, cooked_venison(s) { medallions(s, R.meat, true); },
  ham_sandwich(s) { each(1, 2, 14, 5, (x, y) => { if (y === 2 && (x < 3 || x > 12)) return; s.set(x, y, y === 2 ? R.crust[1] : at(R.crust, 0.72 - (x - 4) * 0.02)); }); each(0, 6, 15, 6, (x) => s.set(x, 6, x % 3 ? R.green[2] : R.green[3])); each(1, 7, 14, 9, (x, y) => s.set(x, y + (x % 5 === 0 ? 1 : 0), y === 8 ? '#ffd0cc' : R.raw[3])); each(1, 10, 14, 10, (x) => s.set(x, 10, R.cheese[3])); dots(s, R.cheese[2], [4, 11], [9, 11]); each(1, 11, 14, 13, (x, y) => { if (!((x === 4 || x === 9) && y === 11)) s.set(x, y, y === 13 ? R.crust[1] : R.crust[3]); }); },
  lamb_stew(s) { bowl(s, R.meat, () => { blob(s, 5, 5.6, 1.9, 1.2, R.meat, 0.3); blob(s, 10, 6.2, 2, 1.2, R.spud, 0.3); dots(s, R.orange[2], [7, 5], [8, 7], [3, 6]); dots(s, R.green[3], [6, 7], [11, 5]); line(s, 11, 5, 14, 1, R.cream[4]); }); },
  shepherds_pie(s) { each(0, 8, 15, 14, (x, y) => { const w = 7.6 - (y - 8) * 0.4; if (Math.abs(x - 7.5) <= w) s.set(x, y, y < 9 ? R.teal[3] : at(R.teal, 0.42 - (x - 7) * 0.02)); }); for (const [x, y] of [[3, 7], [6, 6], [9, 6.4], [12, 7], [4.6, 5], [7.6, 4], [10.6, 5]]) { blob(s, x, y, 2.3, 2, R.cream, 0.1); s.set(x, y - 1, R.crust[3]); s.set(x + 1, y - 1, R.crust[2]); } dots(s, R.meat[2], [2, 8], [5, 8], [10, 8]); dots(s, R.green[2], [6, 3], [9, 5]); },
  bbq_platter(s) { blob(s, 7.5, 10.4, 7.6, 4.6, R.wood, 0.14); each(1, 2, 9, 9, (x, y) => { if ((x + 1) % 3 === 0 && y < 4) s.set(x, y, R.cream[4]); else if (y >= 4) s.set(x, y, (x + 1) % 3 === 0 ? R.glaze[3] : R.glaze[1]); }); blob(s, 12, 6, 2.4, 2.2, R.glaze, 0.14); s.set(14, 3, R.cream[4]); s.set(13, 4, R.cream[3]); blob(s, 5, 11, 3.6, 1.6, R.glaze, 0); dots(s, R.glaze[0], [3, 11], [5, 11], [7, 11]); each(9, 9, 14, 12, (x, y) => { if (((x - 11.5) / 2.9) ** 2 + ((y - 10.5) / 1.8) ** 2 < 1) s.set(x, y, (x + y) % 2 ? R.yellow[3] : R.yellow[1]); }); dots(s, R.green[3], [8, 10], [9, 12]); },
  // ---- picked and dug up ----
  orange(s) { blob(s, 7.5, 8.5, 5.8, 5.6, R.orange); dots(s, R.orange[1], [5, 9], [9, 7], [8, 11], [11, 9], [6, 12]); s.set(7, 3, R.wood[1]); leaf(s, 8, 3); },
  banana(s) {
    each(1, 1, 15, 15, (x, y) => { const d = Math.hypot(x - 3.2, y - 1.6), a = Math.atan2(y - 1.6, x - 3.2); if (a < -0.12 || a > 1.75) return; const w = 2.1 * Math.sin((a + 0.25) / 2.1 * Math.PI) + 0.6; if (Math.abs(d - 9.6) < w) s.set(x, y, at(R.yellow, 0.72 - (d - 9.6) * 0.17)); });
    dots(s, R.choc[1], [13, 1], [12, 1], [1, 11], [1, 12]);
  },
  coconut(s) { blob(s, 7.5, 8, 6.4, 6.2, R.choc, 0.06); each(3, 4, 12, 13, (x, y) => { const e = ((x - 7.8) / 4.4) ** 2 + ((y - 8.6) / 4) ** 2; if (e < 1) s.set(x, y, e > 0.55 ? R.cream[4] : e > 0.4 ? R.cream[3] : R.cream[1]); }); },
  cherries(s) { line(s, 4, 9, 9, 2, R.green[1]); line(s, 11, 10, 9, 2, R.green[1]); leaf(s, 10, 3); s.set(12, 2, R.green[2]); blob(s, 4.2, 11, 3, 3, R.cherry); blob(s, 11, 11.6, 3, 3, R.cherry); dots(s, '#ffffff', [3, 10], [10, 10]); },
  peach(s) { blob(s, 7.5, 8.8, 5.8, 5.4, R.peach); line(s, 8, 4, 7, 10, R.peach[1]); each(9, 7, 12, 12, (x, y) => { if (Math.hypot(x - 7.5, y - 8.8) < 5.2) s.set(x, y, '#f0745a'); }); s.set(8, 3, R.wood[1]); leaf(s, 9, 3); },
  grapes(s) { for (const [x, y] of [[4, 6], [7.5, 6], [11, 6], [5.8, 9], [9.4, 9], [7.6, 12]]) blob(s, x, y, 2.1, 2.1, R.purple, 0.05); line(s, 8, 1, 7, 4, R.wood[2]); leaf(s, 9, 3); s.set(11, 3, R.green[2]); },
  starfruit(s) { each(0, 0, 15, 15, (x, y) => { const dx = x - 7.5, dy = y - 8, a = Math.atan2(dy, dx) + Math.PI / 2, d = Math.hypot(dx, dy), w = 3.4 + 3.8 * Math.max(0, Math.cos(a * 5) * 0.5 + 0.5) ** 1.3; if (d < w) s.set(x, y, at(R.star, 0.95 - d / w * 0.6)); }); dots(s, '#ffffff', [7, 7], [8, 8], [7, 4]); },
  pine_nuts(s) { for (const [x, y] of [[5, 6], [10, 5], [7.5, 10], [12, 10.5], [3.4, 11]]) { blob(s, x, y, 1.9, 2.5, R.crust, 0.08); s.set(x, y - 2, R.crust[0]); } },
  cocoa_beans(s) { for (const [x, y] of [[5, 5], [10.5, 7], [5.5, 11]]) { blob(s, x, y, 3, 2.2, R.choc, 0.12); line(s, x - 1, y, x + 1, y, R.choc[0]); } },
  potato(s) { blob(s, 7.5, 8.4, 6.4, 4.9, R.spud); dots(s, R.spud[1], [5, 7], [9, 10], [11, 7], [7, 12], [4, 10]); },
  baked_potato(s) { blob(s, 7.5, 9.2, 6.6, 4.9, R.spud, -0.14); each(3, 6, 12, 10, (x, y) => { if (((x - 7.5) / 4.6) ** 2 + ((y - 7.8) / 2) ** 2 < 1) s.set(x, y, R.cheese[4]); }); rect(s, 6, 6, 9, 8, R.cheese, 0.6); dots(s, R.green[2], [4, 8], [10, 7], [11, 8], [5, 9]); },
  tomato(s) { blob(s, 7.5, 9, 6, 5.2, R.red); dots(s, R.green[2], [5, 4], [6, 5], [7, 4], [8, 4], [9, 5], [10, 4], [7, 5], [8, 5]); s.set(8, 2, R.green[1]); s.set(8, 3, R.green[1]); dots(s, '#ffffff', [4, 7]); },
  corn(s) { each(0, 0, 15, 15, (x, y) => { const u = (x - y + 1) * 0.707, v = (x + y - 15) * 0.707; if (u > -4 && u < 8.6 && Math.abs(v) < 2.9 - Math.max(0, u - 5) * 0.55) s.set(x, y, (Math.round(u) + Math.round(v)) % 2 ? R.yellow[3] : R.yellow[1]); if (u > -8.4 && u < 0.5 && Math.abs(v) < 3.4 - Math.max(0, u + 1.5) * 0.9 && (Math.abs(v) > 1.4 || u < -3)) s.set(x, y, at(R.green, 0.55 - v * 0.12)); }); },
  grilled_corn(s) { each(0, 0, 15, 15, (x, y) => { const u = (x - y + 1) * 0.707, v = (x + y - 15) * 0.707; if (u > -5 && u < 8.6 && Math.abs(v) < 2.9 - Math.max(0, u - 5) * 0.55) s.set(x, y, (x * 7 + y * 5) % 9 < 3 ? R.choc[2] : (Math.round(u) + Math.round(v)) % 2 ? R.yellow[2] : R.orange[1]); if (u <= -5 && u > -9 && Math.abs(v) < 0.8) s.set(x, y, R.wood[3]); }); },
  // ---- from the farm ----
  hen_egg(s) { each(2, 1, 13, 14, (x, y) => { const v = (y - 8.6) / 5.9, u = (x - 7.5) / (4.6 - (v < 0 ? -v * 1.1 : 0)); if (u * u + v * v < 1) s.set(x, y, at(R.cream, 0.7 - u * 0.2 - v * 0.25)); }); },
  fried_egg(s) { blob(s, 7.5, 8.6, 7, 5.2, R.cream, 0.3); dots(s, R.cream[2], [2, 7], [13, 11], [4, 13]); blob(s, 7.2, 8, 2.9, 2.6, R.orange, 0.15); s.set(6, 7, '#fff6d8'); },
  sugar(s) { each(1, 5, 14, 14, (x, y) => { if (Math.abs(x - 7.5) < (y - 4) * 0.72) s.set(x, y, (x * 5 + y * 3) % 7 === 0 ? '#c8d4e2' : (x * 3 + y) % 5 === 0 ? '#ffffff' : '#eef3fa'); }); },
  cheese(s) { each(1, 3, 14, 13, (x, y) => { const top = 9 - x * 0.42; if (y >= top && y <= 12) s.set(x, y, y < top + 1.6 ? R.cheese[4] : at(R.cheese, 0.6)); }); for (const [x, y] of [[5, 10], [9, 8], [12, 11]]) { blob(s, x, y, 1.3, 1.2, R.cheese, -0.4); } },
  raw_rabbit(s) { blob(s, 8.5, 7, 5, 4.4, R.pink, -0.02); line(s, 4, 11, 1, 14, R.cream[3]); line(s, 5, 11, 2, 14, R.cream[2]); dots(s, R.cream[4], [1, 13], [2, 15], [7, 5], [10, 8]); },
  cooked_rabbit(s) { blob(s, 8.5, 7, 5, 4.4, R.meat, 0.05); line(s, 4, 11, 1, 14, R.cream[3]); line(s, 5, 11, 2, 14, R.cream[2]); dots(s, R.cream[4], [1, 13], [2, 15]); dots(s, R.meat[0], [7, 6], [9, 8], [11, 6]); },
  bacon(s) { for (const oy of [2, 8]) each(1, 0, 14, 5, (x, y) => { const w = Math.round(Math.sin(x * 0.9) * 1); if (y < 5) s.set(x, oy + y + w, y === 0 || y === 4 ? R.red[1] : y === 2 ? '#f6c8a8' : R.red[2 - (y & 1)]); }); },
  // ---- bakery ----
  toast(s) { each(2, 2, 13, 13, (x, y) => { if (y < 4 && (x < 3 || x > 12)) return; const e = x === 2 || x === 13 || y === 2 || y === 13; s.set(x, y, e ? R.crust[1] : at(R.crust, 0.78 - ((x * 7 + y * 3) % 5 === 0 ? 0.18 : 0))); }); rect(s, 6, 6, 9, 8, R.cheese, 0.75); },
  cookie(s) { blob(s, 7.5, 7.8, 6.2, 6, R.crust, 0.02); dots(s, R.choc[1], [5, 5], [6, 5], [9, 4], [10, 7], [11, 7], [4, 9], [7, 8], [8, 8], [9, 11], [6, 12], [10, 10]); },
  banana_bread(s) { each(1, 4, 14, 13, (x, y) => { if (y < 6 && (x < 3 || x > 12)) return; s.set(x, y, y < 7 ? at(R.crust, 0.35 - (y - 4) * 0.02) : at(R.crust, 0.72 - (x - 7) * 0.02)); }); for (const x of [4, 8, 12]) blob(s, x, 5.4, 1.5, 1.2, R.yellow, 0.2); dots(s, R.crust[1], [3, 10], [7, 11], [10, 9], [12, 12]); },
  donut(s) { donut(s, R.pink, SPRINKLES); },
  choc_donut(s) { donut(s, R.choc, SPRINKLES); },
  cupcake(s) { each(3, 9, 12, 14, (x, y) => { if (Math.abs(x - 7.5) < 4.9 - (y - 9) * 0.3) s.set(x, y, x & 1 ? R.teal[2] : R.teal[3]); }); blob(s, 7.5, 8, 5.4, 2.4, R.pink, 0.1); blob(s, 7.5, 5.4, 3.8, 2.2, R.pink, 0.15); blob(s, 7.5, 3.4, 2, 1.5, R.pink, 0.2); s.set(7, 1, R.cherry[2]); s.set(8, 1, R.cherry[3]); s.set(8, 2, R.cherry[2]); dots(s, '#ffe468', [4, 7], [9, 5]); dots(s, '#5ae8ff', [10, 8], [6, 4]); },
  pancakes(s) { for (const y of [12, 10, 8]) blob(s, 7.5, y, 6.8, 1.9, R.crust, 0.02); blob(s, 7.5, 6.6, 6.6, 2.1, R.crust, 0.18); each(2, 6, 13, 12, (x, y) => { if ((x === 3 && y < 10) || (x === 6 && y < 12) || (x === 11 && y < 11) || (y === 6 && x > 3 && x < 12)) s.set(x, y, R.orange[1]); }); rect(s, 6, 4, 9, 6, R.cheese, 0.8); },
  waffle(s) { each(2, 2, 13, 13, (x, y) => { if ((x < 3 || x > 12) && (y < 3 || y > 12)) return; s.set(x, y, (x - 2) % 3 === 2 || (y - 2) % 3 === 2 ? R.crust[3] : R.crust[1]); }); each(4, 4, 11, 9, (x, y) => { if ((x + y) % 5 < 2) s.set(x, y, R.orange[1]); }); rect(s, 6, 6, 8, 7, R.cheese, 0.85); },
  apple_pie(s) { pie(s, R.cheese); },
  cherry_pie(s) { pie(s, R.cherry); },
  // ---- meals ----
  pizza(s) { each(1, 1, 14, 15, (x, y) => { const w = (15 - y) * 0.52; if (Math.abs(x - 7.5) > w) return; s.set(x, y, y < 3 ? at(R.crust, 0.7 - (y - 1) * 0.3) : at(R.cheese, 0.62 + ((x * 3 + y * 5) % 4 === 0 ? 0.2 : 0))); }); for (const [x, y] of [[5, 5.4], [10, 5], [7.6, 9.4]]) blob(s, x, y, 1.6, 1.5, R.red, 0); dots(s, R.green[2], [8, 6], [7, 12], [6, 8]); },
  burger(s) { each(1, 1, 14, 5, (x, y) => { if (((x - 7.5) / 6.8) ** 2 + ((y - 5.5) / 4.6) ** 2 < 1) s.set(x, y, at(R.crust, 0.72 - (x - 5) * 0.04)); }); dots(s, R.cream[4], [5, 3], [8, 2], [10, 4], [7, 4], [3, 5]); each(1, 6, 14, 6, (x) => s.set(x, 6, x % 3 ? R.green[3] : R.green[2])); each(1, 7, 14, 7, (x) => s.set(x, 7, R.red[2])); each(1, 8, 14, 9, (x, y) => s.set(x, y, at(R.meat, 0.35 + (x * 3 + y) % 3 * 0.12))); each(2, 10, 13, 10, (x) => s.set(x, 10, R.cheese[2])); dots(s, R.cheese[2], [4, 11], [9, 11], [10, 11]); each(1, 11, 14, 13, (x, y) => { if (y === 13 && (x < 2 || x > 13)) return; if (!s.has(x, y)) s.set(x, y, at(R.crust, 0.6 - (y - 11) * 0.12)); }); },
  hot_dog(s) { each(0, 0, 15, 15, (x, y) => { const u = (x - y) * 0.707, v = (x + y - 15) * 0.707; const e = (u / 8.4) ** 2 + (v / 4.1) ** 2; if (e < 1) s.set(x, y, at(R.crust, 0.72 - v * 0.08)); if ((u / 9.6) ** 2 + (v / 1.9) ** 2 < 1) s.set(x, y, at(R.red, 0.4 - v * 0.12)); if (Math.abs(u) < 7 && Math.abs(v - Math.sin(u * 1.5) * 0.9) < 0.5) s.set(x, y, R.cheese[3]); }); },
  sandwich(s) { each(1, 3, 14, 5, (x, y) => s.set(x, y, y === 3 ? R.crust[1] : R.crust[4])); each(0, 6, 15, 6, (x) => s.set(x, 6, x % 3 ? R.green[2] : R.green[3])); each(1, 7, 14, 7, (x) => s.set(x, 7, R.red[2])); each(1, 8, 14, 9, (x, y) => s.set(x, y, y === 8 ? R.cream[2] : R.crust[3])); each(1, 10, 14, 12, (x, y) => s.set(x, y, y === 12 ? R.crust[1] : R.crust[4])); dots(s, R.crust[0], [8, 1], [8, 2]); s.set(8, 0, R.red[3]); },
  grilled_cheese(s) { each(1, 3, 14, 5, (x, y) => s.set(x, y, at(R.crust, 0.42 + (x % 4 === 0 ? -0.22 : 0)))); each(1, 6, 14, 8, (x, y) => s.set(x, y, R.cheese[y === 6 ? 3 : 2])); dots(s, R.cheese[2], [3, 9], [3, 10], [3, 11], [8, 9], [8, 10], [12, 9], [12, 10], [12, 11], [12, 12]); each(1, 9, 14, 11, (x, y) => { if (!s.has(x, y)) s.set(x, y, at(R.crust, 0.38 + (x % 4 === 1 ? -0.2 : 0))); }); },
  taco(s) { each(0, 2, 15, 13, (x, y) => { const d = Math.hypot((x - 7.5) / 7.2, (y - 12.5) / 8.6); if (d < 1 && y < 13) s.set(x, y, at(R.yellow, 0.42 - (x - 7) * 0.02 + ((x * 5 + y * 3) % 7 === 0 ? -0.15 : 0))); }); each(1, 1, 14, 9, (x, y) => { const d = Math.hypot((x - 7.5) / 7.2, (y - 12.5) / 10.4); if (d < 1 && !s.has(x, y)) s.set(x, y, [R.green[3], R.red[2], R.meat[2], R.cheese[3], R.green[2]][(x * 2 + y) % 5]); }); },
  nachos(s) { for (const [ox, oy, k] of [[1, 5, 0], [7, 2, 1], [5, 8, 2]]) each(0, 0, 8, 6, (x, y) => { if (Math.abs(x - 4) <= y * 0.7) s.set(ox + x, oy + y, at(R.yellow, 0.42 + k * 0.1 - (x > 4 ? 0.1 : 0))); }); dots(s, R.cheese[3], [5, 9], [6, 9], [6, 10], [11, 6], [11, 7], [10, 7], [9, 12], [10, 12], [9, 13], [8, 11]); dots(s, R.green[2], [4, 10], [12, 8]); dots(s, R.red[2], [10, 10], [7, 12]); },
  spaghetti(s) { bowl(s, R.yellow, () => { each(2, 2, 13, 7, (x, y) => { if (((x - 7.5) / 6) ** 2 + ((y - 6.4) / 4) ** 2 < 1) s.set(x, y, (x + Math.round(Math.sin(y * 2 + x) * 1.4)) % 2 ? R.yellow[3] : R.yellow[1]); }); blob(s, 7.5, 3.8, 3.4, 1.8, R.red, 0); dots(s, R.meat[1], [6, 3], [9, 4]); s.set(7, 2, R.green[3]); }); },
  mac_cheese(s) { bowl(s, R.cheese, () => { for (const [x, y] of [[3, 6], [6, 5], [9, 6], [12, 6], [5, 7], [8, 7], [10, 4], [7, 4], [4, 5]]) { s.set(x, y, R.cheese[4]); s.set(x + 1, y, R.cheese[1]); } }); },
  ramen(s) { bowl(s, R.orange, () => { for (let x = 3; x < 13; x++) s.set(x, 6 + (x % 3 === 0 ? 1 : 0), R.yellow[3]); blob(s, 5, 5.4, 1.9, 1.4, R.cream, 0.3); s.set(5, 5, R.orange[2]); blob(s, 10.4, 5.4, 2, 1.2, R.pink, -0.1); dots(s, R.green[2], [8, 5], [7, 7], [12, 7]); line(s, 9, 4, 14, 0, R.wood[3]); line(s, 11, 4, 15, 1, R.wood[2]); }); },
  sushi(s) { for (const [x, y] of [[4, 5], [11, 6], [7, 11]]) { blob(s, x, y, 3.3, 3.1, ['#0c1410', '#142018', '#1c2c20', '#26402c', '#2e5236'], 0); blob(s, x, y - 0.4, 2.4, 2, R.cream, 0.35); blob(s, x, y - 0.4, 1.2, 1, R.fish, 0); } },
  kebab(s) { line(s, 1, 14, 14, 1, R.wood[3]); for (const [x, y, r] of [[4, 11, R.meat], [6, 9, R.red], [8, 7, R.meat], [10, 5, R.green], [12, 3, R.meat]]) blob(s, x, y, 2.3, 2.3, r, 0.14); },
  fries(s) { for (const [x, y] of [[3, 3], [5, 1], [7, 2], [9, 0], [11, 2], [12, 4], [4, 4], [8, 3], [10, 3]]) each(x, y, x + 1, 9, (a, b) => s.set(a, b, a === x ? R.yellow[3] : R.yellow[1])); each(2, 7, 13, 14, (x, y) => { if (Math.abs(x - 7.5) < 6 - (y - 7) * 0.2 && y > 7 + (Math.abs(x - 7.5) < 4 ? 1 : 0)) s.set(x, y, x % 4 < 2 ? R.red[2] : R.cream[4]); }); },
  fish_and_chips(s) { for (const [x, y] of [[8, 1], [10, 2], [12, 3], [13, 5]]) each(x, y, x + 1, 9, (a, b) => s.set(a, b, a === x ? R.yellow[3] : R.yellow[1])); blob(s, 5.4, 6, 5, 3.3, R.crust, 0.1); dots(s, R.crust[1], [3, 6], [6, 5], [7, 7], [5, 8]); each(1, 9, 14, 14, (x, y) => { if (Math.abs(x - 7.5) < 7 - (y - 9) * 0.7) s.set(x, y, (y === 11 && x % 3) || (y === 13 && x % 2) ? '#9aa4ac' : '#eef0ea'); }); },
  chicken_nuggets(s) { for (const [x, y] of [[4.5, 5], [11, 6], [6, 11], [12, 11.6]]) { blob(s, x, y, 3.2, 2.6, R.crust, 0.06); s.set(x, y, R.crust[1]); s.set(x - 2, y + 1, R.crust[1]); s.set(x + 1, y - 1, R.crust[4]); } },
  popcorn(s) { for (const [x, y] of [[4, 5], [7, 3.4], [10.6, 4.4], [12, 6.4], [6, 6], [9, 6.4]]) { blob(s, x, y, 2.1, 1.8, R.cream, 0.3); s.set(x, y, R.cheese[3]); } each(2, 7, 13, 15, (x, y) => { if (y > 7 && Math.abs(x - 7.5) < 5.6 - (y - 7) * 0.24) s.set(x, y, x % 4 < 2 ? R.red[2] : R.cream[4]); }); },
  omelette(s) { each(0, 3, 15, 13, (x, y) => { if (((x - 7.5) / 7.2) ** 2 + ((y - 12.4) / 8.4) ** 2 < 1 && y < 13) s.set(x, y, at(R.cheese, 0.68 - (y - 8) * 0.05 + ((x * 3 + y * 7) % 9 === 0 ? -0.35 : 0))); }); dots(s, R.green[2], [4, 9], [9, 7], [11, 11]); dots(s, R.red[2], [6, 11], [10, 9]); dots(s, R.choc[3], [7, 7], [3, 11], [12, 9]); },
  breakfast(s) { blob(s, 7.5, 8.4, 7.4, 6, R.cream, 0.32); each(0, 0, 15, 15, (x, y) => { const e = ((x - 7.5) / 7.4) ** 2 + ((y - 8.4) / 6) ** 2; if (e < 1 && e > 0.8) s.set(x, y, '#a8bccc'); }); blob(s, 5, 6.4, 2.6, 2, R.cream, 0.4); blob(s, 5, 6.4, 1.2, 1, R.orange, 0.1); rect(s, 9, 4, 12, 7, R.crust, 0.6); for (let x = 3; x < 9; x++) { s.set(x, 10 + (x & 1), R.red[1]); s.set(x, 11 + (x & 1), '#f6c8a8'); } blob(s, 11, 10.6, 1.9, 1.7, R.red, 0.05); },
  feast(s) { each(0, 9, 15, 14, (x, y) => { if (((x - 7.5) / 7.6) ** 2 + ((y - 10.6) / 3.6) ** 2 < 1) s.set(x, y, at(R.gold, 0.7 - (x - 6) * 0.05)); }); blob(s, 7, 6.8, 5, 4, R.crust, -0.02); blob(s, 11.6, 8, 2.4, 1.8, R.crust, 0.02); s.set(14, 6, R.cream[4]); s.set(15, 6, R.cream[4]); s.set(14, 7, R.cream[3]); dots(s, R.crust[4], [5, 5], [6, 4]); blob(s, 2.6, 10, 1.6, 1.6, R.red, 0); blob(s, 5.4, 11, 1.4, 1.3, R.green, 0.05); blob(s, 12.4, 11, 1.5, 1.4, R.purple, 0.05); blob(s, 9, 11.4, 1.3, 1.2, R.orange, 0); },
  crab_cakes(s) { for (const [x, y] of [[5.4, 6], [10.4, 10]]) { blob(s, x, y + 1.4, 4.6, 2.6, R.crust, -0.25); blob(s, x, y, 4.6, 2.6, R.crust, 0.08); dots(s, R.red[3], [x - 2, y], [x + 1, y - 1], [x + 2, y + 1]); dots(s, R.green[2], [x, y + 1], [x - 1, y - 1]); } },
  // ---- bowls ----
  tomato_soup(s) { bowl(s, R.red, () => { blob(s, 7.5, 6, 2.4, 0.9, R.cream, 0.2); dots(s, R.green[3], [5, 6], [10, 7]); }); },
  chicken_soup(s) { bowl(s, R.yellow, () => { dots(s, R.orange[2], [4, 6], [8, 5], [11, 7]); dots(s, R.cream[4], [6, 5], [6, 6], [9, 7], [10, 7], [5, 7]); dots(s, R.green[2], [7, 7], [10, 5], [3, 7]); }); },
  veggie_stew(s) { bowl(s, R.meat, () => { dots(s, R.orange[2], [4, 6], [5, 6], [10, 5]); dots(s, R.green[3], [7, 5], [8, 7], [12, 6]); dots(s, R.yellow[3], [6, 7], [9, 6], [3, 7]); dots(s, R.red[3], [11, 7], [6, 5]); }); },
  beef_stew(s) { bowl(s, R.choc, () => { for (const [x, y] of [[4, 6], [8, 5], [10, 7]]) blob(s, x, y, 1.5, 1.1, R.meat, 0.2); dots(s, R.orange[2], [6, 7], [12, 6]); dots(s, R.spud[4], [6, 5], [7, 7], [3, 7]); }); },
  fish_chowder(s) { bowl(s, R.cream, () => { dots(s, R.fish[2], [4, 6], [5, 6], [9, 5], [10, 7]); dots(s, R.yellow[2], [7, 7], [12, 6]); dots(s, R.green[2], [7, 5], [8, 7], [3, 7]); }); },
  dragon_chili(s) { bowl(s, R.red, () => { dots(s, R.choc[1], [4, 6], [8, 7], [11, 6], [6, 5]); dots(s, R.orange[3], [5, 7], [9, 5]); }); map(s, ['.....Y...R......', '....YOY.ROR.....', '....OR.YOR......', '.....R..R.......'], { Y: '#ffe468', O: '#ff9a2a', R: '#f0402a' }); },
  fruit_salad(s) { bowl(s, R.pink, () => { blob(s, 4.4, 5.4, 2, 1.8, R.orange, 0.1); blob(s, 8, 4.4, 2.1, 2, R.red, 0.05); blob(s, 11.2, 5.6, 1.9, 1.7, R.purple, 0.1); blob(s, 6.4, 7, 1.7, 1.2, R.yellow, 0.2); blob(s, 9.6, 7, 1.6, 1.1, R.green, 0.2); }); },
  // ---- sweets ----
  chocolate(s) { each(3, 1, 12, 14, (x, y) => { const foil = y > 8 + (x % 3 === 0 ? 1 : 0); s.set(x, y, foil ? (x === 3 ? R.cherry[3] : (x + y) % 5 === 0 ? '#ffe468' : R.cherry[2]) : (x - 3) % 5 === 4 || (y - 1) % 4 === 3 ? R.choc[1] : (x - 3) % 5 === 0 || (y - 1) % 4 === 0 ? R.choc[4] : R.choc[3]); }); },
  ice_cream(s) { cone(s, R.pink, () => dots(s, '#c41c3a', [5, 4], [8, 5], [10, 6], [6, 7])); },
  choc_ice_cream(s) { cone(s, R.choc, () => { SPRINKLES.slice(0, 6).forEach((c, i) => s.set([5, 8, 10, 6, 9, 4][i], [4, 3, 5, 6, 7, 6][i], c)); }); },
  popsicle(s) { each(4, 0, 11, 11, (x, y) => { if (y < 2 && (x < 5 || x > 10)) return; s.set(x, y, y < 4 ? at(R.red, 0.62 - (x - 6) * 0.06) : y < 8 ? at(R.orange, 0.7 - (x - 6) * 0.06) : at(R.star, 0.6 - (x - 6) * 0.06)); }); each(5, 2, 5, 9, (x, y) => s.set(x, y, '#ffffff', 200)); rect(s, 7, 12, 8, 15, R.wood, 0.8); },
  candy_apple(s) { line(s, 8, 6, 12, 0, R.wood[3]); line(s, 9, 6, 13, 0, R.wood[2]); blob(s, 7, 9.4, 5.6, 5.2, R.red, 0.05); dots(s, '#ffffff', [4, 7], [5, 6], [4, 8]); },
  lollipop(s) { line(s, 9, 9, 13, 15, R.cream[4]); each(1, 0, 13, 12, (x, y) => { const d = Math.hypot(x - 7, y - 6); if (d < 6) { const k = (Math.atan2(y - 6, x - 7) / 6.283 * 4 + d * 0.32 + 8) % 2; s.set(x, y, k < 0.5 ? '#ff5a8a' : k < 1 ? '#ffffff' : k < 1.5 ? '#5ae8ff' : '#ffe468'); } }); },
  cotton_candy(s) { line(s, 7, 10, 7, 15, R.cream[4]); line(s, 8, 10, 8, 15, R.cream[2]); for (const [x, y, r] of [[7.5, 6, 5], [4.4, 7.6, 3], [10.8, 7.4, 3], [7, 3, 3.2]]) blob(s, x, y, r, r * 0.85, x > 8 ? R.star : R.pink, 0.16); },
  marshmallow(s) { rect(s, 3, 4, 8, 9, R.cream, 0.78); rect(s, 8, 7, 13, 12, R.cream, 0.7); dots(s, '#ffd0dc', [5, 7], [10, 10]); },
  toasted_marshmallow(s) { line(s, 1, 15, 8, 8, R.wood[2]); line(s, 2, 15, 9, 8, R.wood[1]); each(6, 1, 14, 9, (x, y) => { if (Math.hypot(x - 10, y - 5) < 4.6) s.set(x, y, y > 7 || x > 12 ? R.crust[1] : at(R.crust, 1.05 - (x + y - 12) * 0.09)); }); },
  smore(s) { each(1, 3, 14, 5, (x, y) => s.set(x, y, (x * 3 + y) % 6 === 0 ? R.crust[1] : at(R.crust, 0.55))); each(1, 6, 14, 7, (x, y) => s.set(x, y, R.cream[4])); dots(s, R.cream[4], [3, 8], [9, 8], [10, 8]); each(1, 8, 14, 9, (x, y) => { if (!s.has(x, y)) s.set(x, y, R.choc[y === 8 ? 3 : 2]); }); dots(s, R.choc[2], [5, 10], [12, 10], [12, 11]); each(1, 10, 14, 12, (x, y) => { if (!s.has(x, y)) s.set(x, y, (x * 5 + y) % 7 === 0 ? R.crust[1] : at(R.crust, 0.5)); }); },
  // ---- drinks ----
  apple_juice(s) { glass(s, R.cheese, () => { straw(s, '#f0402a'); blob(s, 3.6, 3.6, 2, 1.8, R.red, 0.05); }); },
  orange_juice(s) { glass(s, R.orange, () => { straw(s, '#4aa030'); blob(s, 3.8, 3.6, 2.3, 2.1, R.orange, 0.2); s.set(4, 4, R.orange[4]); }); },
  berry_smoothie(s) { glass(s, R.pink, () => { straw(s, '#5ae8ff'); dots(s, R.cherry[2], [5, 7], [8, 9], [9, 6], [6, 11]); blob(s, 4, 3.4, 1.7, 1.6, R.cherry, 0.1); }); },
  coconut_cooler(s) { blob(s, 7, 9.6, 6.4, 5.2, R.choc, 0.1); each(2, 4, 12, 8, (x, y) => { if (((x - 7) / 5) ** 2 + ((y - 6.4) / 2) ** 2 < 1) s.set(x, y, R.cream[y < 6 ? 4 : 2]); }); line(s, 9, 6, 12, 0, '#ff5a8a'); each(1, 0, 7, 4, (x, y) => { if (Math.hypot((x - 4) / 3.6, (y - 4) / 3.6) < 1) s.set(x, y, x % 2 ? '#34c8d2' : '#ffe468'); }); line(s, 4, 4, 5, 7, R.wood[3]); },
  hot_chocolate(s) { each(2, 5, 11, 14, (x, y) => { if (y === 14 && (x < 3 || x > 10)) return; s.set(x, y, x < 4 ? '#ff8a7a' : x > 9 ? '#a81c14' : '#d8352a'); }); each(12, 7, 14, 11, (x, y) => { if (x === 14 || y === 7 || y === 11) s.set(x, y, '#d8352a'); }); each(2, 4, 11, 6, (x, y) => { if (((x - 6.5) / 5) ** 2 + ((y - 5) / 1.8) ** 2 < 1) s.set(x, y, R.choc[2]); }); dots(s, '#ffffff', [5, 5], [7, 4], [8, 5], [6, 4], [4, 5]); dots(s, '#e8eef4', [5, 2], [6, 1], [9, 2], [8, 1]); },
  milkshake(s) { glass(s, R.pink, () => { blob(s, 7.5, 3.4, 4.4, 2.6, R.cream, 0.3); straw(s, '#ff5a8a'); s.set(6, 0, R.cherry[2]); s.set(7, 0, R.cherry[3]); s.set(6, 1, R.cherry[2]); }); },
  // ---- golden ----
  golden_apple(s) { blob(s, 7.5, 9, 5.8, 5.4, R.gold, 0.08); dots(s, '#ffffff', [4, 7], [5, 6], [11, 5], [13, 3]); s.set(8, 3, R.wood[1]); s.set(8, 2, R.wood[1]); leaf(s, 9, 3); s.set(11, 1, '#fff4b0'); s.set(2, 3, '#fff4b0'); },
  golden_carrot(s) { each(0, 0, 15, 15, (x, y) => { const u = (x - y + 4) * 0.707, v = (x + y - 15) * 0.707; if (u > -6 && u < 5 && Math.abs(v) < 0.6 + (u + 6) * 0.24) s.set(x, y, at(R.gold, 0.72 - v * 0.12 - (Math.round(u) % 3 === 0 ? 0.25 : 0))); }); dots(s, R.green[3], [11, 4], [12, 3], [13, 2], [11, 2], [14, 4], [12, 5]); dots(s, R.green[2], [12, 4], [13, 3], [12, 2], [13, 5]); s.set(4, 4, '#fff4b0'); s.set(13, 12, '#fff4b0'); },
};
