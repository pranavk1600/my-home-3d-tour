import { buildSolids, LEVEL } from './src/house.js';
import { buildSite } from './src/site.js';
import { createWorld, createPlayer, step, BODY, toggleDoor, placeOf, blocked, groundAt, doorInReach, canClose } from './src/physics.js';
const S = buildSolids().concat(buildSite().blockers); let fails = 0; // the garden and compound wall are always there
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
route('Rear unit: Room 1', [66, 4.5, 0], ['passage'], [...inside, [27, 12.4], [19, 12.4], [19, 4]], 'Room 1');
route('Rear unit: bedroom', [66, 4.5, 0], ['passage', 'rearBedroom'], [...inside, [27, 12.4], [17.4, 12.4], [17.4, 17.4], [11.4, 18]], 'Rear bedroom');
route('Rear unit: toilet', [66, 4.5, 0], ['passage', 'rearBedroom', 'rearToilet'], [...inside, [27, 12.4], [17.4, 12.4], [17.4, 17.4], [2.3, 21], [2.3, 27], [7, 27]], 'Toilet, rear unit');
route('Main entrance to front entrance outdoors', [46, 4.5, G], [], [[56, 4.5], [62, 9], [62, 17.5], [50, 17.5]], 'Front porch');
const fr = [[62, 17.5], [50, 17], [45, 16.9]];
route('Front unit: living', [66, 17.5, 0], ['front'], fr, 'Living room');
route('Front unit: kitchen', [66, 17.5, 0], ['front'], [...fr, [41, 16], [33, 16]], 'Kitchen');
route('Front unit: bedroom', [66, 17.5, 0], ['front', 'frontBedroom'], [...fr, [33, 16], [24, 16]], 'Bedroom');
route('Front unit: toilet', [66, 17.5, 0], ['front', 'frontBedroom', 'toilet'], [...fr, [33, 16], [27.2, 16], [27.2, 27.4], [23, 27.4]], 'Toilet');
route('Front unit: toilet back to bedroom', [23, 27.4, G], ['toilet'], [[27.2, 27.4], [27.2, 20]], 'Bedroom');
const f1 = [...main, ...up];
route('Stairs to first floor porch', [66, 4.5, 0], [], f1, 'Porch', 'First floor');
const lv = [...f1, [40.2, 5], [40.4, 12]];
route('First: living', [66, 4.5, 0], ['porch'], lv, 'Living room');
route('First: east balcony', [66, 4.5, 0], ['porch', 'balcony'], [...lv, [43, 22], [50, 22]], 'East balcony');
const kt = [...lv, [36, 16.6], [28, 16.8]];
route('First: kitchen', [66, 4.5, 0], ['porch'], kt, 'Kitchen');
route('First: puja', [66, 4.5, 0], ['porch'], [...lv, [40.4, 13.8], [36.5, 13.8], [35.8, 11.75], [29, 11.75]], 'Puja');
route('First: puja back to living', [29, 11.75, F], [], [[36, 11.75]], 'Living room');
const ps = [...kt, [18, 16]];
route('First: north bedroom', [66, 4.5, 0], ['porch', 'northBedroom'], [...ps, [15.4, 16], [15.4, 6]], 'North bedroom');
route('First: bath', [66, 4.5, 0], ['porch', 'bath'], [...ps, [13, 18], [13, 22.2], [17.3, 22.2], [17.3, 26]], 'Bath');
route('First: WC', [66, 4.5, 0], ['porch', 'wc'], [...ps, [13, 18], [13.65, 23], [13.65, 27]], 'WC');
route('First: bath back to passage', [17.3, 26, F], ['bath'], [[17.3, 22.2], [13, 22.2]], 'Passage');
route('First: WC back to passage', [13.65, 27, F], ['wc'], [[13.6, 23], [13, 20]], 'Passage');
const wb = [...ps, [13, 16.2], [7, 16.2]];
route('First: west bedroom', [66, 4.5, 0], ['porch', 'westBedroom'], wb, 'West bedroom');
route('First: west balcony', [66, 4.5, 0], ['porch', 'westBedroom', 'westBalcony'], [...wb, [3, 15.4], [-1.7, 15.4]], 'West balcony');
const tr = [...f1, [37.5, 6.5], [26.2, 6.5], [26.2, 2.6], [33.5, 2.6], [40, 2.8]];
route('Stairs to terrace', [66, 4.5, 0], ['terrace'], tr, 'Covered sitting area', 'Terrace');
route('Open terrace', [66, 4.5, 0], ['terrace'], [...tr, [42, 20], [10, 20]], 'Open terrace', 'Terrace');
route('Terrace back down to outside', [40, 2.8, T], ['terrace'], [[33.5, 2.6], [26.2, 2.6], [26.2, 6.5], [37.5, 6.5], [37.5, 2.5], [26.2, 2.5], [26.2, 6.5], [38, 6.5], [46, 4.5], [60, 4.5]], 'Outside');
// closed doors stop you
for (const [id, a, dir] of [['front', [50, 16.6, G], [-1, 0]], ['frontBedroom', [30.5, 16, G], [-1, 0]], ['frontBedroom', [26.8, 16, G], [1, 0]], ['rearBedroom', [17.4, 12.4, G], [0, 1]], ['rearBedroom', [17.4, 16, G], [0, -1]], ['westBalcony', [2.5, 15.4, F], [-1, 0]], ['westBalcony', [-1.4, 15.4, F], [1, 0]], ['passage', [37, 10.7, G], [-1, 0]], ['rear', [3, 15.4, G], [-1, 0]], ['rearOutside', [11.5, 15, G], [0, -1]], ['toilet', [27.2, 23, G], [0, 1]], ['toilet', [27.2, 27, G], [0, -1]], ['porch', [40.2, 7, F], [0, 1]], ['northBedroom', [15.4, 15.6, F], [0, -1]], ['northBedroom', [15.4, 11.9, F], [0, 1]], ['westBedroom', [12.6, 16.2, F], [-1, 0]], ['westBedroom', [8.9, 16.2, F], [1, 0]], ['bath', [13, 22.2, F], [1, 0]], ['bath', [17, 22.2, F], [-1, 0]], ['wc', [13.6, 22.5, F], [0, 1]], ['wc', [13.4, 26.5, F], [0, -1]], ['balcony', [45, 22, F], [1, 0]], ['terrace', [34, 2.6, T - 0.525], [1, 0]]]) {
  const w = createWorld(S, LEVEL), p = createPlayer(...a); for (let i = 0; i < 180; i++) step(w, p, dir, BODY.fast, 1 / 60);
  ok(`Closed door blocks: ${id}`, Math.hypot(p.x - a[0], p.y - a[1]) < 2.6, f(p));
}
{ const w = createWorld(S, LEVEL), p = createPlayer(11.5, 16, G); open(w, 'rearOutside'); for (let i = 0; i < 240; i++) step(w, p, [0, -1], BODY.fast, 1 / 60); ok('Rear bedroom north opening: stops at the edge', p.z === G && p.edge, f(p)); }
{ const w = createWorld(S, LEVEL), p = createPlayer(3, 15.4, G); open(w, 'rear'); for (let i = 0; i < 240; i++) step(w, p, [-1, 0], BODY.fast, 1 / 60); ok('Open rear door: stops at the threshold', p.z === G && p.edge && p.x < 0.6, f(p)); }
// The front toilet opens from the bedroom only. The door leaf is taken away so that only walls can stop the visitor
const noLeaf = () => { const w = createWorld(S, LEVEL); w.doors = w.doors.filter((d) => d.id !== 'toilet'); return w; };
{ let through = 0; for (let y = 17.6; y < 28.3; y += 0.25) { const w = noLeaf(), p = createPlayer(31, y, G); for (let i = 0; i < 180; i++) step(w, p, [-1, 0], BODY.fast, 1 / 60); if (placeOf(p, LEVEL).room !== 'Kitchen') through++; } ok('Kitchen wall: no way through to the toilet', through === 0, through); }
{ // every spot that can be reached from the kitchen without passing the bedroom opening
  const w = noLeaf(); open(w, 'front'); const q = [[132, 80]], seen = new Set(['132,80']), rooms = new Set();
  while (q.length) { const [i, j] = q.pop(); rooms.add(placeOf({ x: i / 4, y: j / 4, z: G }, LEVEL).room); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + a, Y = j + b, k = X + ',' + Y; if (seen.has(k) || (X / 4 < 29.5 && X / 4 > 28 && Y / 4 < 18) || X / 4 > 47 || blocked(w, X / 4, Y / 4, G)) continue; seen.add(k); q.push([X, Y]); } }
  ok('Kitchen and living room reach no toilet without the bedroom', !rooms.has('Toilet') && rooms.has('Kitchen') && rooms.has('Living room'), [...rooms].join(', ')); }
{ const w = createWorld(S, LEVEL), at = (x, y, d) => doorInReach(w, createPlayer(x, y, G), d)?.id;
  ok('Toilet door prompt: in bedroom and toilet', at(27.2, 22, [0, 1]) === 'toilet' && at(27.2, 27.5, [0, -1]) === 'toilet');
  ok('Toilet door prompt: never in kitchen', [18, 20, 22, 24, 26, 28].every((y) => [29.8, 31, 33].every((x) => [[-1, 0], [-0.7, 0.7], [-0.7, -0.7]].every((d) => at(x, y, d) !== 'toilet'))));
  const d = w.doors.find((q) => q.id === 'toilet'), p = createPlayer(27.2, 24.75, G);
  toggleDoor(w, 'toilet'); for (let i = 0; i < 60; i++) step(w, createPlayer(70, -20, 0), [0, 0], 1, 1 / 60); const opened = d.openness === 1, held = !canClose(w, 'toilet', p);
  toggleDoor(w, 'toilet'); for (let i = 0; i < 60; i++) step(w, createPlayer(70, -20, 0), [0, 0], 1, 1 / 60);
  ok('Toilet door opens, closes, and never closes on the visitor', opened && held && d.openness === 0); }
{ // opening the door while standing anywhere in its swing must never trap the visitor
  let stuck = 0; for (let x = 24; x <= 27.78; x += 0.18) for (let y = 25.72; y <= 28.28; y += 0.16) { const w = createWorld(S, LEVEL), p = createPlayer(x, y, G); open(w, 'toilet'); for (let i = 0; i < 90; i++) step(w, p, [0, 0], 0, 1 / 60); if (!go(w, p, [[26.6, 27.6], [22, 27.4]])) stuck++; } ok('Toilet door never traps the visitor', stuck === 0, stuck); }
// The puja room opens from the living room only
{ let through = 0; for (let x = 25; x <= 32.6; x += 0.25) { const w = createWorld(S, LEVEL), p = createPlayer(x, 17.5, F); for (let i = 0; i < 180; i++) step(w, p, [0, -1], BODY.fast, 1 / 60); if (placeOf(p, LEVEL).room !== 'Kitchen') through++; } ok('First floor kitchen wall: no way through to the puja room', through === 0, through); }
{ // every spot that can be reached from the kitchen when the living room doorway is shut off
  const w = createWorld(S, LEVEL), q = [[112, 72]], seen = new Set(['112,72']), rooms = new Set();
  while (q.length) { const [i, j] = q.pop(); rooms.add(placeOf({ x: i / 4, y: j / 4, z: F }, LEVEL).room); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + a, Y = j + b, k = X + ',' + Y; if (seen.has(k) || (X / 4 > 32.5 && X / 4 < 34 && Y / 4 < 14.5) || X / 4 < 0 || X / 4 > 47 || Y / 4 < 0 || Y / 4 > 29.5 || blocked(w, X / 4, Y / 4, F)) continue; seen.add(k); q.push([X, Y]); } }
  ok('First floor: puja room reached through the living room doorway only', !rooms.has('Puja') && rooms.has('Kitchen') && rooms.has('Living room') && rooms.has('Passage'), [...rooms].join(', ')); }
// First floor bedrooms: closed rooms, each with its own working door
const flood = (w, x, y, F = LEVEL.first) => { const q = [[x * 4, y * 4]], seen = new Set([q[0].join()]), rooms = new Set(); while (q.length) { const [i, j] = q.pop(); rooms.add(placeOf({ x: i / 4, y: j / 4, z: F }, LEVEL).room); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + a, Y = j + b, k = [X, Y].join(); if (seen.has(k) || X / 4 < -3 || X / 4 > 51 || Y / 4 < 0.5 || Y / 4 > 29 || blocked(w, X / 4, Y / 4, F)) continue; seen.add(k); q.push([X, Y]); } } return rooms; };
{ const list = (r) => [...r].sort().join(', '), from = (x, y, ...ids) => { const w = createWorld(S, LEVEL); open(w, ...ids); return list(flood(w, x, y)); };
  const n = from(18, 6), v = from(5, 20), p = from(16, 17);
  ok('Doors closed: north bedroom is on its own', n === 'North bedroom', n);
  ok('Doors closed: west bedroom is on its own', v === 'West bedroom', v);
  ok('Doors closed: passage reaches no bedroom, bath or WC', !/bedroom|Bath|WC/.test(p) && ['Kitchen', 'Living room', 'Puja'].every((r) => p.includes(r)), p);
  const a = from(16, 17, 'northBedroom'), b = from(16, 17, 'westBedroom');
  ok('Each door opens its own bedroom only', a.includes('North bedroom') && !a.includes('West bedroom') && b.includes('West bedroom') && !b.includes('North bedroom')); }
{ // sight lines at eye height: with doors shut nothing outside can be seen from inside a bedroom
  const wallsAt = (z) => S.filter((s) => s.type === 'box' && s.z0 < z && s.z1 > z && s.material !== 'glass');
  const clear = (bs, a, b) => !bs.some((s) => { let lo = 0, hi = 1; for (const [o, d, m, n] of [[a[0], b[0] - a[0], s.x0, s.x1], [a[1], b[1] - a[1], s.y0, s.y1]]) { if (Math.abs(d) < 1e-9) { if (o < m || o > n) return false; continue; } const p = (m - o) / d, q = (n - o) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } return lo <= hi; });
  let seenThrough = 0, rays = 0; const rooms = [[14, 23.5, 1, 13.2], [1, 10.2, 13.5, 28.5]], other = [[11.3, 19, 14.3, 20.4], [20, 32.5, 15.2, 26], [34, 47, 9.5, 28.5]];
  for (const h of [0.3, 3, 5.35, 7.4, 9.5]) { const bs = wallsAt(F + h); for (let k = 0; k < 6000; k++) { const pick = (r) => [r[0] + Math.random() * (r[1] - r[0]), r[2] + Math.random() * (r[3] - r[2])]; const q = k % 2; rays++; if (clear(bs, pick(rooms[q]), pick(other[k % 3]))) seenThrough++; } }
  ok(`Bedroom privacy: ${rays} sight lines to passage, kitchen and living room, none open`, seenThrough === 0, seenThrough); }
{ let stuck = 0, held = true; // opening a door while standing in or behind its swing never traps the visitor
  for (const [id, X0, X1, Y0, Y1, out] of [['northBedroom', 14.25, 18, 10.5, 12.75, [[15.8, 11.4], [15.6, 16]]], ['westBedroom', 7.5, 9.75, 13.75, 18.5, [[7, 16.4], [13, 16.4]]]])
    for (let x = X0; x <= X1; x += 0.25) for (let y = Y0; y <= Y1; y += 0.25) { const w = createWorld(S, LEVEL), p = createPlayer(x, y, F); toggleDoor(w, id); for (let i = 0; i < 90; i++) step(w, p, [0, 0], 0, 1 / 60); if (!go(w, p, out)) { stuck++; console.log('  from', id, x, y); } }
  for (const [id, x, y] of [['northBedroom', 15.4, 13.75], ['westBedroom', 10.75, 16.4]]) { const w = createWorld(S, LEVEL); toggleDoor(w, id); held &&= !canClose(w, id, createPlayer(x, y, F)); }
  ok('Bedroom doors never trap or close on the visitor', stuck === 0 && held, stuck);
  const w = createWorld(S, LEVEL), at = (x, y, d) => doorInReach(w, createPlayer(x, y, F), d)?.id;
  ok('Bedroom door prompts: both sides', at(15.4, 16, [0, -1]) === 'northBedroom' && at(15.4, 11, [0, 1]) === 'northBedroom' && at(13, 16.4, [-1, 0]) === 'westBedroom' && at(8, 16.4, [1, 0]) === 'westBedroom');
  ok('Bedroom door prompts: not through walls', [3, 6, 9, 12].every((y) => [14.5, 18, 22].every((x) => [[-1, 0], [-0.7, 0.7], [0, 1]].every((d) => at(x, y, d) !== 'westBedroom'))) && [14, 18, 22].every((y) => [3, 6, 9.5].every((x) => [[1, 0], [0.7, -0.7], [0, -1]].every((d) => at(x, y, d) !== 'northBedroom')))); }
// Doors added later: sliding balcony door, front bedroom, Room 1 and rear bedroom
{ const list = (r) => [...r].sort().join(', '), from = (x, y, z, ...ids) => { const w = createWorld(S, LEVEL); open(w, ...ids); return list(flood(w, x, y, z)); };
  const b = from(5, 20, F, 'westBalcony'); ok('Sliding door joins the west bedroom to its balcony only', b === 'West balcony, West bedroom', b);
  const fb = from(24, 20, G), k = from(33, 16, G), r1 = from(18, 6, G), rb = from(8, 20, G), ps = from(30, 11.5, G), all = from(30, 11.5, G, 'rearBedroom', 'rearToilet'), rt = from(8, 20, G, 'rearToilet');
  ok('Doors closed: front bedroom is on its own', fb === 'Bedroom', fb); ok('Front bedroom door shut: kitchen and living room only', k === 'Kitchen, Living room', k);
  ok('Room 1 opens to the passage only, with no door between', r1 === 'Passage, Room 1' && !S.some((s) => s.door?.startsWith('room1')) && !createWorld(S, LEVEL).doors.some((d) => d.id === 'room1'), r1); ok('Doors closed: rear bedroom is on its own', rb === 'Rear bedroom', rb); ok('Rear toilet door joins the rear bedroom to its toilet only', rt === 'Rear bedroom, Toilet, rear unit', rt);
  ok('Passage walks straight into Room 1', ps === 'Passage, Room 1', ps); ok('Rear bedroom and its toilet reached through Room 1', all.includes('Rear bedroom') && all.includes('Toilet, rear unit'), all); }
{ let stuck = 0, held = true, n = 0;
  for (const [id, z, X0, X1, Y0, Y1, out, mid] of [
    ['frontBedroom', G, 25.5, 27.7, 15.5, 18.5, [[26, 17], [27.5, 16.2], [31, 16.2]], [28.75, 16.2]],
    ['rearBedroom', G, 15, 18.2, 15.3, 17.8, [[16.8, 17], [17.2, 12.4]], [17.4, 14.25]],
    ['rear', G, 1, 4.5, 13.8, 18, [[4.6, 16.5], [1.2, 15.6]], [0.25, 15.4]], ['rearOutside', G, 9.5, 12.2, 13.8, 16.5, [[10.8, 17], [11.3, 13.6]], [11.5, 12.75]], ['passage', G, 31.5, 34.5, 9.8, 13.2, [[31.5, 11.5], [37, 11]], [35.25, 10.8]], ['westBalcony', F, 1.5, 3.5, 14, 22, [[3.5, 16], [2.5, 15.4], [-1.7, 15.4]], [0.6, 15.4]]]) {
    for (let x = X0; x <= X1; x += 0.25) for (let y = Y0; y <= Y1; y += 0.25) { n++; const w = createWorld(S, LEVEL), p = createPlayer(x, y, z); if (blocked(w, x, y, z)) continue; toggleDoor(w, id); for (let i = 0; i < 90; i++) step(w, p, [0, 0], 0, 1 / 60); if (!go(w, p, out)) { stuck++; console.log('  from', id, x, y); } }
    const w = createWorld(S, LEVEL); toggleDoor(w, id); held &&= !canClose(w, id, createPlayer(...mid, z));
  }
  ok(`Added doors never trap or close on the visitor (${n} spots)`, stuck === 0 && held, stuck);
  const w = createWorld(S, LEVEL), at = (x, y, z, d) => doorInReach(w, createPlayer(x, y, z), d)?.id;
  ok('Added door prompts: both sides', [[31, 16, G, [-1, 0], 'frontBedroom'], [26, 16, G, [1, 0], 'frontBedroom'], [17.4, 11.5, G, [0, 1], 'rearBedroom'], [17.4, 17, G, [0, -1], 'rearBedroom'], [3, 15.4, G, [-1, 0], 'rear'], [11.5, 15.5, G, [0, -1], 'rearOutside'], [37.5, 10.7, G, [-1, 0], 'passage'], [32, 10.9, G, [1, 0], 'passage'], [3, 15.4, F, [-1, 0], 'westBalcony'], [-1.7, 15.4, F, [1, 0], 'westBalcony']].every(([x, y, z, d, id]) => at(x, y, z, d) === id));
  // every leaf is swept through its full movement against walls, columns, counters, windows and the other doors
  let hits = 0; const solid = S.filter((s) => s.type === 'box' && !s.door && !['wood', 'chocolateTrim'].includes(s.material));
  for (const d of w.doors.filter((q) => ['frontBedroom', 'rearBedroom', 'westBalcony', 'northBedroom', 'westBedroom', 'rear', 'rearOutside', 'passage', 'bath', 'wc', 'rearToilet', 'toilet'].includes(q.id))) for (let k = 0; k <= 20; k++) for (let j = d.slide ? 0 : 0.3; j <= d.length; j += 0.1) {
    const e = k / 20, a = (e * Math.PI) / 2, v = d.slide ? d.closed : [d.closed[0] * Math.cos(a) + d.open[0] * Math.sin(a), d.closed[1] * Math.cos(a) + d.open[1] * Math.sin(a)], o = d.slide ? d.slide.map((q) => q * e) : [0, 0], x = d.hinge[0] + v[0] * j + o[0], y = d.hinge[1] + v[1] * j + o[1];
    for (const z of [0.3, 3.4, 7]) if (solid.some((s) => x > s.x0 - 0.04 && x < s.x1 + 0.04 && y > s.y0 - 0.04 && y < s.y1 + 0.04 && d.z0 + z > s.z0 && d.z0 + z < s.z1)) { hits++; if (hits < 6) console.log('  touches', d.id, e, x.toFixed(2), y.toFixed(2)); }
    if (w.doors.some((q) => q !== d && q.base === d.base && [q.closedBox, q.openBox].some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1))) { hits++; console.log('  meets a door', d.id); }
  }
  ok('Room doors swing clear of walls, counters, windows and other doors', hits === 0, hits); }
{ // the three walnut doors are single, solid leaves that fill their openings
  const parts = (id) => S.filter((s) => s.door?.startsWith(id + '-')), ids = ['passage', 'rear', 'rearOutside'];
  ok('Walnut doors: one leaf each, no glass, matching finish', ids.every((id) => { const q = parts(id); return new Set(q.map((s) => s.door)).size === 1 && q.every((s) => ['walnut', 'walnutPanel', 'metal'].includes(s.material)); }));
  const w = createWorld(S, LEVEL), at = (x, y, d) => doorInReach(w, createPlayer(x, y, G), d)?.id;
  ok('Rear bedroom outside door prompt: never from Room 1', [10, 11.5, 13].every((y) => [14.3, 16, 18].every((x) => [[-1, 0], [-0.7, 0.7], [0, 1]].every((d) => at(x, y, d) !== 'rearOutside')))); }
{ // the full 5 ft between passage and Room 1 is open: walk through along every line, and nothing stands in it
  let held = 0; for (let y = 9.8; y <= 13.2; y += 0.2) { const w = createWorld(S, LEVEL), p = createPlayer(30, y, G); if (!go(w, p, [[20, y]])) held++; }
  ok('Passage to Room 1: open across its full width', held === 0 && !S.some((s) => s.type === 'box' && s.x0 < 24.4 && s.x1 > 24.1 && s.y0 < 13.9 && s.y1 > 9.1 && s.z0 < G + 9.9 && s.z1 > G + 0.1), held); }
{ // bath and WC, first floor: two matching doors in the openings on the plan
  const parts = (id) => S.filter((s) => s.door?.startsWith(id + '-')), look = (id) => parts(id).map((s) => s.material).join();
  ok('Bath and WC doors: one solid walnut leaf each, same design', look('bath') === look('wc') && ['bath', 'wc'].every((id) => new Set(parts(id).map((s) => s.door)).size === 1 && parts(id).every((s) => ['walnut', 'walnutPanel', 'steel'].includes(s.material))));
  const list = (...ids) => { const w = createWorld(S, LEVEL); open(w, ...ids); return [...flood(w, 16, 17)]; }, a = list('bath'), b = list('wc');
  ok('Bath and WC doors: each opens its own room only', a.includes('Bath') && !a.includes('WC') && b.includes('WC') && !b.includes('Bath'));
  const w = createWorld(S, LEVEL), at = (x, y, d) => doorInReach(w, createPlayer(x, y, F), d)?.id, all = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  ok('Bath and WC door prompts: both sides', at(13, 22.2, [1, 0]) === 'bath' && at(17, 23, [-1, 0]) === 'bath' && at(13.6, 22.5, [0, 1]) === 'wc' && at(13.4, 26.5, [0, -1]) === 'wc');
  ok('Bath and WC door prompts: never through walls', all.every((d) => [[9.5, 22], [9.5, 26], [20.5, 22], [20.5, 26], [17, 19]].every(([x, y]) => !['bath', 'wc'].includes(at(x, y, d))) && at(13.5, 27, d) !== 'bath' && at(16.5, 26, d) !== 'wc'));
  let stuck = 0, held = true, n = 0;
  for (const [id, X0, X1, Y0, Y1, out, x, y] of [['bath', 16, 18.4, 21.8, 25, [[17.3, 23.5], [17.3, 22.3], [13, 22.2]], 15, 22.2], ['wc', 11.8, 14, 25.7, 28.2, [[13.2, 27], [13.5, 23]], 13.6, 24.7]]) {
    for (let u = X0; u <= X1; u += 0.2) for (let v = Y0; v <= Y1; v += 0.2) { const w = createWorld(S, LEVEL), p = createPlayer(u, v, F); if (blocked(w, u, v, F)) continue; n++; open(w, id); for (let i = 0; i < 30; i++) step(w, p, [0, 0], 0, 1 / 60); if (!go(w, p, out)) { stuck++; console.log('  from', id, u, v); } }
    const w = createWorld(S, LEVEL), d = w.doors.find((q) => q.id === id); open(w, id); const opened = d.openness === 1; held &&= opened && !canClose(w, id, createPlayer(x, y, F)); open(w, id); held &&= d.openness === 0; }
  ok(`Bath and WC doors open, close, and never trap or close on the visitor (${n} spots)`, stuck === 0 && held, stuck); }
{ // the south elevation is a skin: outside the wall, never in front of an opening, never in the visitor's way
  const skin = S.filter((s) => s.decor && s.type === 'box' && s.y0 > 29.29), glass = S.filter((s) => s.material === 'glass' && s.y0 > 29 && s.y1 < 29.3 && !s.door && s.x1 <= 48 && s.z1 < T), bars = skin.filter((s) => s.material === 'frame');
  ok('South elevation: stays on the south face', skin.length > 200 && skin.every((s) => s.y1 <= 30.76 && s.x0 >= -0.06 && s.x1 <= 48.001 && s.z0 >= 0 && s.z1 < T + 2.21), skin.length);
  ok('South elevation: all ten windows stay clear', glass.length === 10 && glass.every((g) => !skin.some((s) => !bars.includes(s) && s.x0 < g.x1 - 0.001 && s.x1 > g.x0 + 0.001 && s.z0 < g.z1 - 0.001 && s.z1 > g.z0 + 0.001)), glass.length);
  const w = createWorld(S, LEVEL), p = createPlayer(-4, 31.5, 0); ok('South side can be walked along outdoors', go(w, p, [[54, 31.5], [-4, 31.5]]) && p.z === 0, f(p)); }
{ // ground floor: both washrooms have exactly one door in their existing opening
  const leaf = (id) => S.filter((s) => s.door === id + '-0'), size = (id) => { const p = leaf(id).filter((s) => s.material === 'door'); return [Math.max(...p.map((s) => s.x1)) - Math.min(...p.map((s) => s.x0)), Math.max(...p.map((s) => s.z1)) - Math.min(...p.map((s) => s.z0))].map((v) => +v.toFixed(2)).join(' x '); };
  ok('Ground floor washrooms: one wooden leaf each', size('toilet') === '2 x 7.25' && size('rearToilet') === '3 x 7.25' && ['toilet', 'rearToilet'].every((id) => createWorld(S, LEVEL).doors.filter((d) => d.id === id).length === 1), size('toilet') + ', ' + size('rearToilet'));
  const at = (x, y, d) => doorInReach(createWorld(S, LEVEL), createPlayer(x, y, G), d)?.id;
  ok('Rear toilet door prompt: both sides, never through walls', at(2.3, 22, [0, 1]) === 'rearToilet' && at(2.3, 27.3, [0, -1]) === 'rearToilet' && ![[12.5, 26, -1, 0], [12.5, 23, -1, 0], [-1.5, 25, 1, 0], [3, 31, 0, -1]].some(([x, y, ...d]) => at(x, y, d) === 'rearToilet'));
  for (const [id, x] of [['rearToilet', 2.3], ['toilet', 27.2]]) for (const [y, dir] of [[22, 1], [27.2, -1]]) { const w = createWorld(S, LEVEL), p = createPlayer(x, y, G); for (let i = 0; i < 120; i++) step(w, p, [0, dir], BODY.fast, 1 / 60); const shut = dir > 0 ? p.y < 24.7 : p.y > 24.8; toggleDoor(w, id); for (let i = 0; i < 60; i++) step(w, createPlayer(70, -20, 0), [0, 0], 1, 1 / 60); ok(`${id}: closed door blocks, open door lets through, going ${dir > 0 ? 'in' : 'out'}`, shut && go(w, p, [[x, dir > 0 ? 27 : 22]]), f(p)); }
  let stuck = 0, n = 0; for (let x = 0.9; x <= 4.6; x += 0.2) for (let y = 25.4; y <= 28.5; y += 0.2) { const w = createWorld(S, LEVEL); if (blocked(w, x, y, G)) continue; const p = createPlayer(x, y, G); toggleDoor(w, 'rearToilet'); for (let i = 0; i < 90; i++) step(w, p, [0, 0], 0, 1 / 60); n++; if (!go(w, p, [[2.6, 26], [2.4, 22]])) { stuck++; console.log('  from', x.toFixed(1), y.toFixed(1), f(p)); } }
  const w = createWorld(S, LEVEL); toggleDoor(w, 'rearToilet'); ok(`Rear toilet door never traps or closes on the visitor (${n} spots)`, !stuck && !canClose(w, 'rearToilet', createPlayer(2.3, 24.8, G)), stuck); }
// random walking everywhere, at speed, uneven frame rate
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let bad = 0, jumps = 0, n = 0; const seen = new Set();
for (let k = 0; k < 60; k++) {
  const w = createWorld(S, LEVEL); open(w, ...['front', 'passage', 'rear', 'toilet', 'porch', 'northBedroom', 'westBedroom', 'balcony', 'terrace', 'frontBedroom', 'rearBedroom', 'westBalcony', 'rearOutside', 'bath', 'wc', 'rearToilet'].filter(() => rnd() < 0.85));
  const s = [[40, 5, G], [42, 20, G], [40, 5, F], [40, 20, F], [30, 20, T], [66, 5, 0], [18, 6, F], [15, 16, F], [18, 5, G], [5, 20, G]][k % 10], p = createPlayer(...s); let a = rnd() * 6.28;
  for (let i = 0; i < 12000; i++) {
    if (rnd() < 0.02) a = rnd() * 6.28; const z = p.z, X=p.x, Y=p.y, dt = 0.008 + rnd() * 0.042;
    step(w, p, [Math.cos(a), Math.sin(a)], BODY.fast, dt); n++;
    if (blocked(w, p.x, p.y, p.z, BODY.radius - 0.1)) { bad++; if (bad < 5) console.log('  wall', X.toFixed(2), Y.toFixed(2), z.toFixed(2), '->', f(p)); } if (Math.abs(p.z - z) > 0.8 || !p.grounded) { jumps++; if (jumps < 14) console.log('  drop', X.toFixed(2), Y.toFixed(2), z.toFixed(2), '->', f(p), dt.toFixed(3)); }
    if (i % 20 === 0) { const q = placeOf(p, LEVEL); seen.add(q.floor + '/' + q.room); }
  }
}
ok(`Random walking, ${n} steps: never inside a wall`, bad === 0, bad); ok('Random walking: never falls', jumps === 0, jumps); console.log([...seen].sort().join(', '));
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
