// Inventory pictures for glasses, goggles, binoculars and shields.
const map = (s, rows, col, x0 = 0, y0 = 0) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (col[r[x]]) s.set(x0 + x, y0 + y, col[r[x]]); });
const shades = (frame, lens, shine) => ({ '#': frame, o: lens, w: shine });

// a kite shield: frame around the edge, `paint(x, y)` for the inside (x -6..6 from the middle, y from the top)
const HALF = [5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 4, 3, 2, 1];
function kite(s, frame, lite, paint) {
  for (let y = 0; y < 16; y++) for (let x = -HALF[y]; x <= HALF[y]; x++) {
    const edge = y === 0 || Math.abs(x) >= HALF[y] - (y > 8 && HALF[y] !== (HALF[y + 1] ?? 0) ? 1 : 0) || y === 15;
    s.set(8 + x, y, edge ? (x < 0 && y < 9 ? lite : frame) : paint(x, y));
  }
}

export const GEAR_ART = {
  round_glasses(s) { map(s, ['.####.....####.', '#oooo#...#oooo#', '#owoo#####owoo#', '#oooo#...#oooo#', '#oooo#...#oooo#', '.####.....####.'], shades('#c06a36', '#bfe4f4', '#ffffff'), 0, 5); },
  sunglasses(s) { map(s, ['################', '#owwoo####owwoo#', '#wwooo#..#wwooo#', '#ooooo#..#ooooo#', '.#ooo#....#ooo#.', '..###......###..'], shades('#14161c', '#2c3450', '#8aa0d0'), 0, 5); },
  heart_glasses(s) { map(s, ['.##.##....##.##.', '#ow#oo#..#ow#oo#', '#ooooo####ooooo#', '#ooooo#..#ooooo#', '.#ooo#....#ooo#.', '..#o#......#o#..', '...#........#...'], shades('#d01e50', '#ff86ac', '#ffffff'), 0, 4); },
  star_glasses(s) { map(s, ['...#........#...', '..#o#......#o#..', '###o###..###o###', '#owooo####owooo#', '.#ooo#....#ooo#.', '.#o#o#....#o#o#.', '.##.##....##.##.'], shades('#d89a10', '#ffe070', '#ffffff'), 0, 4); },
  glasses_3d(s) { map(s, ['################', '#rRrrr####bBbbb#', '#Rrrrr####Bbbbb#', '#rrrrr#..#bbbbb#', '#rrrrr#..#bbbbb#', '#######..#######'], { '#': '#f0f0ea', r: '#e02028', R: '#ff9098', b: '#2070f0', B: '#90c0ff' }, 0, 5); },
  night_goggles(s) {
    map(s, ['ssssssssssssssss', 'sskkkkkkkkkkkkss', '.kkddddkkddddkk.', '.kdggggddggggdk.', '.kdgwggddgwggdk.', '.kdggggddggggdk.', '.kdggGGddggGGdk.', '.kkddddkkddddkk.', '..kkkk.kk.kkkk..'], { s: '#5a5f48', k: '#38424a', d: '#1a1f22', g: '#4cf05c', G: '#22a838', w: '#eaffea' }, 0, 3);
    s.set(8, 2, '#5a5f48'); s.set(7, 2, '#5a5f48'); s.set(12, 4, '#ff4a34');
  },
  binoculars(s) {
    map(s, ['..LLL......LLL..', '..lLl......lLl..', '..kKk.cccc.kKk..', '.kkKkkccccckKkk.', '.kkKkkkccckkKkk.', '.kkKkk.cc.kkKkk.', '.kkKkk....kkKkk.', '.kkKkk....kkKkk.', 'ccccccc..ccccccc', 'cCbbbcc..cCbbbcc', 'cbwbbbc..cbwbbbc', 'cbbbbbc..cbbbbbc', '.ccccc....ccccc.'], { L: '#5a5f68', l: '#3a4048', k: '#5e3a20', K: '#8a5a34', c: '#b0602c', C: '#e09058', b: '#4a8ac8', w: '#e0f4ff' }, 0, 1);
  },
  wooden_shield(s) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7.9) continue;
      const w = Math.floor(x / 3) % 2 ? '#8a5f38' : '#a07a4c';
      s.set(x, y, d > 6.6 ? (x + y < 14 ? '#d0d4dc' : '#7e838c') : d < 2.4 ? (x + y < 14 ? '#f0f2f6' : '#a2a8b2') : x % 3 === 2 ? '#5e4128' : w);
    }
  },
  iron_shield(s) { kite(s, '#8a8e96', '#dfe3ea', (x, y) => { const c = Math.abs(x) <= 1 || y === 5 || y === 6; return Math.hypot(x, y - 5.5) < 2.2 ? (x + y < 5 ? '#ffe680' : '#e0b428') : c ? '#f0f2f6' : x < 0 ? '#3a62b8' : '#2c4f9e'; }); },
  frost_shield(s) { kite(s, '#4a8ec4', '#dff6ff', (x, y) => { const v = y - 6; return Math.hypot(x, v) < 1.6 ? '#ffffff' : x === 0 || v === 0 || Math.abs(x) === Math.abs(v) ? '#e8f8ff' : (Math.abs(x) + Math.abs(v)) % 3 === 0 ? '#a8dcf8' : '#6cb6e6'; }); },
  mirror_shield(s) { kite(s, '#a8b0bc', '#ffffff', (x, y) => { const k = x + y; return y === 1 && Math.abs(x) < 2 ? '#9a6af0' : k === 2 || k === 3 || k === 7 ? '#ffffff' : k < 6 ? '#a8f0f4' : '#5ad0da'; }); },
  ember_shield(s) {
    kite(s, '#171012', '#4a2c2a', (x, y) => { const a = Math.abs(x); if ((y === 5 && a >= 2 && a <= 4) || (y === 6 && a >= 2 && a <= 3)) return y === 5 ? '#ffe070' : '#ffb030'; if (y >= 9 && y <= 11 && a <= 3) return (y === 9 && (a === 1 || a === 3)) ? '#f0e6cc' : '#ff8a28'; if (x === 0 && y > 2 && y < 8) return '#ff7a20'; return (x + y) % 2 ? '#3a2426' : '#2a1c1e'; });
    for (const d of [-1, 1]) { s.set(8 + d * 6, 0, '#d8c4a0'); s.set(8 + d * 5, 0, '#d8c4a0'); s.set(8 + d * 6, 1, '#d8c4a0'); }
  },
  scarab_shield(s) {
    kite(s, '#a8781c', '#ffe070', (x, y) => { const a = Math.abs(x); if (y <= 3 && a <= 1) return '#40e8d0'; if (x === 0) return '#123f7c'; if (y === 4) return '#f0c838'; if (a >= 4 && (y === 6 || y === 9)) return '#f0c838'; return (x + y) % 4 === 0 ? '#4a8ae0' : x < 0 ? '#2f6fd0' : '#2258ae'; });
  },
  storm_shield(s) { kite(s, '#b48a12', '#ffe070', (x, y) => { const B = { 2: [1, 3], 3: [0, 2], 4: [-1, 1], 5: [-2, 2], 6: [-1, 2], 7: [0, 1], 8: [-1, 0], 9: [-2, 0], 10: [-1, -1], 11: [-1, -1] }[y]; return B && x >= B[0] && x <= B[1] ? (y < 6 ? '#ffffff' : '#d8c0ff') : (x * x + y) % 3 === 0 ? '#46389a' : '#2c2458'; }); },
};
