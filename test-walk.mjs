import { buildSolids, LEVEL } from './src/house.js';
import { createWorld, createPlayer, step, BODY, toggleDoor, placeOf, blocked, groundAt } from './src/physics.js';
const S = buildSolids(); let fails = 0;
const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };
const f = (p) => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(2)})`;
function go(w, p, pts, speed = BODY.walk) {
  for (const [x, y] of pts) {
    let t = 0;
    for (; t < 60 * 20; t++) {
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.25) break;
      step(w, p, [dx / Math.max(d, 1), dy / Math.max(d, 1)], speed, 1 / 60);
      if (blocked(w, p.x, p.y, p.z, BODY.radius - 0.1)) { console.log('  INSIDE WALL', f(p)); fails++; return false; }
    }
    if (t >= 1200) { console.log(`  stuck going to ${x},${y} at`, f(p)); return false; }
  }
  return true;
}
const open = (w, ...ids) => { for (const i of ids) toggleDoor(w, i); const q = createPlayer(70, -20, 0); for (let i = 0; i < 90; i++) step(w, q, [0, 0], 1, 1 / 60); };
const route = (n, start, ids, pts, room, floor) => { const w = createWorld(S, LEVEL), p = createPlayer(...start); open(w, ...ids); const r = go(w, p, pts); const q = placeOf(p, LEVEL); ok(n, r && q.room === room && (!floor || q.floor === floor), `${f(p)} ${q.floor} ${q.room}`); return p; };
const main = [[56, 4.5], [46, 4.5]], G = LEVEL.ground, F = LEVEL.first, T = LEVEL.terrace;
const up = [[37.5, 6.5], [26.2, 6.5], [26.2, 2.5], [37.5, 2.5]];
route('Outside to main porch', [66, 4.5, 0], [], main, 'Main porch');
const inside = [...main, [37.5, 10.7], [30, 11]];
route('Rear unit: passage', [66, 4.5, 0], ['passage'], inside, 'Passage');
route('Rear unit: Room 1', [66, 4.5, 0], ['passage'], [...inside, [19, 11], [19, 4]], 'Room 1');
route('Rear unit: bedroom', [66, 4.5, 0], ['passage'], [...inside, [16, 11.5], [16, 17], [11.4, 18]], 'Rear bedroom');
route('Rear unit: toilet', [66, 4.5, 0], ['passage'], [...inside, [16, 11.5], [16, 17], [2.3, 21], [2.3, 27], [7, 27]], 'Toilet, rear unit');
route('Main entrance to front entrance outdoors', [46, 4.5, G], [], [[56, 4.5], [62, 9], [62, 17.5], [50, 17.5]], 'Front porch');
const fr = [[62, 17.5], [50, 17], [45, 16.9]];
route('Front unit: living', [66, 17.5, 0], ['front'], fr, 'Living room');
route('Front unit: kitchen', [66, 17.5, 0], ['front'], [...fr, [41, 16], [33, 16]], 'Kitchen');
route('Front unit: bedroom', [66, 17.5, 0], ['front'], [...fr, [33, 16], [24, 16]], 'Bedroom');
route('Front unit: toilet', [66, 17.5, 0], ['front'], [...fr, [32, 16], [32, 26.2], [25, 26.2]], 'Toilet');
const f1 = [...main, ...up];
route('Stairs to first floor porch', [66, 4.5, 0], [], f1, 'Porch', 'First floor');
const lv = [...f1, [40.2, 5], [40.4, 12]];
route('First: living', [66, 4.5, 0], ['porch'], lv, 'Living room');
route('First: east balcony', [66, 4.5, 0], ['porch', 'balcony'], [...lv, [43, 22], [50, 22]], 'East balcony');
const kt = [...lv, [36, 16.6], [28, 16.8]];
route('First: kitchen', [66, 4.5, 0], ['porch'], kt, 'Kitchen');
route('First: puja', [66, 4.5, 0], ['porch'], [...kt, [28, 11.5]], 'Puja');
const ps = [...kt, [18, 16]];
route('First: north bedroom', [66, 4.5, 0], ['porch'], [...ps, [18, 6]], 'North bedroom');
route('First: bath', [66, 4.5, 0], ['porch'], [...ps, [13, 18], [13, 22.2], [17.3, 22.2], [17.3, 26]], 'Bath');
route('First: WC', [66, 4.5, 0], ['porch'], [...ps, [13, 18], [13.65, 23], [13.65, 27]], 'WC');
const wb = [...ps, [13, 16.2], [7, 16.2]];
route('First: west bedroom', [66, 4.5, 0], ['porch'], wb, 'West bedroom');
route('First: west balcony', [66, 4.5, 0], ['porch'], [...wb, [3, 15.4], [-1.7, 15.4]], 'West balcony');
const tr = [...f1, [37.5, 6.5], [26.2, 6.5], [26.2, 2.6], [33.5, 2.6], [40, 2.8]];
route('Stairs to terrace', [66, 4.5, 0], ['terrace'], tr, 'Covered sitting area', 'Terrace');
route('Open terrace', [66, 4.5, 0], ['terrace'], [...tr, [42, 20], [10, 20]], 'Open terrace', 'Terrace');
route('Terrace back down to outside', [40, 2.8, T], ['terrace'], [[33.5, 2.6], [26.2, 2.6], [26.2, 6.5], [37.5, 6.5], [37.5, 2.5], [26.2, 2.5], [26.2, 6.5], [38, 6.5], [46, 4.5], [60, 4.5]], 'Outside');
// closed doors stop you
for (const [id, a, dir] of [['front', [50, 16.6, G], [-1, 0]], ['passage', [37, 10.7, G], [-1, 0]], ['rear', [3, 15.4, G], [-1, 0]], ['porch', [40.2, 7, F], [0, 1]], ['balcony', [45, 22, F], [1, 0]], ['terrace', [34, 2.6, T - 0.525], [1, 0]]]) {
  const w = createWorld(S, LEVEL), p = createPlayer(...a); for (let i = 0; i < 180; i++) step(w, p, dir, BODY.fast, 1 / 60);
  ok(`Closed door blocks: ${id}`, Math.hypot(p.x - a[0], p.y - a[1]) < 2.6, f(p));
}
{ const w = createWorld(S, LEVEL), p = createPlayer(11.5, 16, G); for (let i = 0; i < 240; i++) step(w, p, [0, -1], BODY.fast, 1 / 60); ok('Rear bedroom north opening: stops at the edge', p.z === G && p.edge, f(p)); }
{ const w = createWorld(S, LEVEL), p = createPlayer(3, 15.4, G); open(w, 'rear'); for (let i = 0; i < 240; i++) step(w, p, [-1, 0], BODY.fast, 1 / 60); ok('Open rear door: stops at the threshold', p.z === G && p.edge && p.x < 0.6, f(p)); }
// random walking everywhere, at speed, uneven frame rate
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let bad = 0, jumps = 0, n = 0; const seen = new Set();
for (let k = 0; k < 60; k++) {
  const w = createWorld(S, LEVEL); open(w, ...['front', 'passage', 'rear', 'porch', 'balcony', 'terrace'].filter(() => rnd() < 0.85));
  const s = [[40, 5, G], [42, 20, G], [40, 5, F], [40, 20, F], [30, 20, T], [66, 5, 0]][k % 6], p = createPlayer(...s); let a = rnd() * 6.28;
  for (let i = 0; i < 12000; i++) {
    if (rnd() < 0.02) a = rnd() * 6.28; const z = p.z, X=p.x, Y=p.y, dt = 0.008 + rnd() * 0.042;
    step(w, p, [Math.cos(a), Math.sin(a)], BODY.fast, dt); n++;
    if (blocked(w, p.x, p.y, p.z, BODY.radius - 0.1)) { bad++; if (bad < 5) console.log('  wall', X.toFixed(2), Y.toFixed(2), z.toFixed(2), '->', f(p)); } if (Math.abs(p.z - z) > 0.8 || !p.grounded) { jumps++; if (jumps < 14) console.log('  drop', X.toFixed(2), Y.toFixed(2), z.toFixed(2), '->', f(p), dt.toFixed(3)); }
    if (i % 20 === 0) { const q = placeOf(p, LEVEL); seen.add(q.floor + '/' + q.room); }
  }
}
ok(`Random walking, ${n} steps: never inside a wall`, bad === 0, bad); ok('Random walking: never falls', jumps === 0, jumps); console.log([...seen].sort().join(', '));
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
