// The outdoor property: compound wall, gates, paving, planting and lights. Plan axes and feet, as in house.js.
// It is kept apart from the house on purpose: nothing here changes a house solid or its baked light.

export const PLOT = { x0: -24, x1: 80, y0: -28, y1: 58, wall: 0.6, height: 5.4 };
// Swing gates in the front wall. They use the same door code as the house and open inwards
export const GATES = [
  { id: 'gate', leaf: 0, name: 'Main gate', hinge: [79.7, 24], closed: [0, 1], open: [-1, 0], length: 7.4, base: 'site', height: 5.6, reach: 9.5 },
  { id: 'gate', leaf: 1, name: 'Main gate', hinge: [79.7, 39], closed: [0, -1], open: [-1, 0], length: 7.4, base: 'site', height: 5.6, reach: 9.5 },
  { id: 'wicket', leaf: 0, name: 'Entrance gate', hinge: [79.7, 9.6], closed: [0, 1], open: [-1, 0], length: 4.9, base: 'site', height: 5.6 },
];
// Evening lamps that light what is around them: x, y, z, reach
export const EVENING_LAMPS = [[75, 31.5, 8, 30], [59, 9, 9, 30], [43.5, 5, 11.6, 20], [50.5, 17.5, 12.4, 18], [-13, 15, 8, 30], [44, 4.6, 22.4, 16], [50.3, 22, 22.6, 14]];
// Paved areas: material, x0, x1, y0, y1
export const PAVING = [
  ['pavers', 53.4, 79.7, 23.4, 42], // driveway and parking
  ['flags', 64, 79.7, 9, 15], // path from the entrance gate
  ['flags', 53.4, 64, -0.6, 14.1], ['flags', 57.4, 64, 14.1, 23.4], ['flags', 48, 53.4, 9, 14.1], ['flags', 52, 57.4, 14.1, 23.4], // forecourt in front of both entrance steps
];
// Strip along the plinth, following the recess at the rear north corner
const PEBBLES = [[10, 52.6, -3.4, -0.55], [10, 13, -0.55, 12.5], [-3.2, 10, 9.6, 12.5], [-3.2, 0, 12.5, 29.7], [-3.2, 51.8, 29.7, 32.2]];
const inside = ([x0, x1, y0, y1], x, y, m = 0) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function buildSite() {
  const r = rng(20261), boxes = [], blockers = [], plants = {}, lamps = [], washes = [], stones = [], slabs = [];
  const { x0: X0, x1: X1, y0: Y0, y1: Y1, wall: W, height: H } = PLOT;
  const box = (material, x0, x1, y0, y1, z0, z1, door) => boxes.push({ material, x0, x1, y0, y1, z0, z1, door });
  const hit = (x0, x1, y0, y1, z1, z0 = 0) => blockers.push({ type: 'blocker', part: 'site', x0, x1, y0, y1, z0, z1 });
  const plant = (kind, x, y, size = 1, tint = null, trunk = 0) => { (plants[kind] ??= []).push({ x, y, size, turn: r() * 6.283, tint, shade: 0.88 + r() * 0.24 }); if (trunk) hit(x - trunk, x + trunk, y - trunk, y + trunk, 7); };
  const lamp = (kind, x, y, z, radius) => lamps.push({ kind, x, y, z, radius });

  // ---------- Paving ----------
  for (const [m, a, b, c, d] of PAVING) box(m, a, b, c, d, 0, 0.1);
  for (const [a, b, c, d] of PEBBLES) box('pebbles', a, b, c, d, 0, 0.05);
  const kerb = (a, b, c, d) => box('kerb', a, b, c, d, 0, 0.2);
  kerb(64, 79.7, 8.7, 9); kerb(64, 79.7, 15, 15.3); kerb(64, 64.3, -0.9, 8.7); kerb(64, 64.3, 15.3, 22.9); kerb(53.4, 64, -0.9, -0.6);
  kerb(64.3, 79.7, 23.1, 23.4); kerb(53.4, 79.7, 42, 42.3); kerb(53.1, 53.4, 29.7, 42.3);
  for (const y of [28.6, 33.2]) box('band', 53.4, 79.7, y, y + 0.7, 0, 0.115); // dark bands mark the wheel tracks
  for (const x of [57.6, 78.6]) box('band', x, x + 0.7, 23.4, 42, 0, 0.12);
  kerb(-3.5, -3.2, 9.3, 32.5); kerb(-3.2, 9.7, 9.3, 9.6); kerb(9.7, 10, -3.7, 9.6); kerb(10, 52.6, -3.7, -3.4); kerb(-3.2, 51.8, 32.2, 32.5);
  // Stepping stones: a full loop round the house
  const slab = (x, y, w, d) => slabs.push({ x, y, w, d, turn: (r() - 0.5) * 0.05 });
  for (let x = 51.4; x > -8; x -= 2.75) { slab(x, -6.6, 2.2, 3); slab(x, 36, 2.2, 3); }
  for (let y = -6.6; y < 37; y += 2.66) slab(-9.4, y, 3, 2.1);
  box('flags', -21, -12.4, 9.2, 20.8, 0, 0.1); // sitting corner in the back garden
  for (const y of [13.2, 16.2]) slab(-11.75, y, 1.2, 2.4);
  for (const [a, b, c, d] of [[-21.3, -12.4, 8.9, 9.2], [-21.3, -12.4, 20.8, 21.1], [-21.3, -21, 9.2, 20.8]]) kerb(a, b, c, d);
  box('kerb', -20.4, -18.8, 12, 18, 0.1, 1.35); box('wood', -20.5, -18.7, 11.9, 18.1, 1.35, 1.55); hit(-20.5, -18.7, 11.9, 18.1, 1.55);

  // ---------- Compound wall ----------
  // Side and rear: white plaster on a charcoal plinth, grey piers, charcoal coping, a timber panel in every third bay
  const run = (along, at, from, to, n, out) => {
    const put = (m, a, b, c, d, z0, z1) => (along === 'x' ? box(m, a, b, at + c, at + d, z0, z1) : box(m, at + c, at + d, a, b, z0, z1));
    put('wallWhite', from, to, 0, W, 0, H - 0.25); put('wallDark', from, to, -0.05, W + 0.05, 0, 0.8); put('wallDark', from, to, -0.12, W + 0.12, H - 0.25, H);
    const bay = (to - from) / n, face = out > 0 ? [-0.09, 0.02] : [W - 0.02, W + 0.09];
    for (let i = 0; i <= n; i++) {
      const p = Math.min(to - 0.55, Math.max(from + 0.55, from + bay * i)); put('wallStone', p - 0.55, p + 0.55, -0.16, W + 0.16, 0, H + 0.12); put('wallDark', p - 0.65, p + 0.65, -0.26, W + 0.26, H + 0.12, H + 0.32);
      if (i % 2 === 1) { const q = out > 0 ? at - 0.3 : at + W + 0.3; along === 'x' ? lamp('wall', p, q, 4.3, 4.5) : lamp('wall', q, p, 4.3, 4.5); }
      if (i < n && i % 3 === 1) { put('wood', p + 1.4, p + bay - 1.4, ...face, 1.5, 4.4); }
    }
    along === 'x' ? hit(from, to, at, at + W, H) : hit(at, at + W, from, to, H);
  };
  run('x', Y0, X0, X1 + W, 8, -1); run('x', Y1 - W, X0, X1 + W, 8, 1); run('y', X0, Y0, Y1, 7, -1);
  // Front: low stone wall with timber slats in dark frames above it
  const front = (from, to, n) => {
    const bay = (to - from) / n; box('wallStone', X1, X1 + W, from, to, 0, 2.5); box('wallDark', X1 - 0.1, X1 + W + 0.1, from, to, 2.5, 2.7); hit(X1, X1 + W, from, to, H);
    for (let i = 0; i < n; i++) { const a = from + bay * i + 0.5, b = from + bay * (i + 1) - 0.5; for (let z = 2.95; z < 4.95; z += 0.42) box('wood', X1 + 0.2, X1 + 0.38, a, b, z, z + 0.3); box('metal', X1 + 0.16, X1 + 0.44, a, b, 4.98, 5.15); box('metal', X1 + 0.38, X1 + 0.46, (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, 2.7, 5); }
    for (let i = 0; i <= n; i++) { const p = from + bay * i, a = Math.max(from, p - 0.5), b = Math.min(to, p + 0.5); box('wallWhite', X1 - 0.12, X1 + W + 0.12, a, b, 2.7, H); box('wallDark', X1 - 0.2, X1 + W + 0.2, a - 0.06, b + 0.06, H, H + 0.2); if (i > 0 && i < n) { lamp('wall', X1 - 0.27, p, 4.2, 4); lamp('street', X1 + W + 0.27, p, 4.2, 4); } }
  };
  front(Y0, 8, 4); front(16.1, 22.4, 1); front(40.6, Y1, 2);
  // Gate piers: tall, stone faced, with a cap light
  for (const [a, b] of [[8, 9.5], [14.6, 16.1], [22.4, 23.9], [39.1, 40.6]]) {
    box('wallDark', X1 - 0.45, X1 + 1.05, a, b, 0, 0.8); box('wallStone', X1 - 0.35, X1 + 0.95, a + 0.08, b - 0.08, 0.8, 6.5); box('wallDark', X1 - 0.5, X1 + 1.1, a - 0.05, b + 0.05, 6.5, 6.75);
    hit(X1 - 0.45, X1 + 1.05, a, b, 6.75); lamp('cap', X1 + 0.3, (a + b) / 2, 6.75, 8);
  }
  box('metal', X1 - 0.41, X1 - 0.35, 14.95, 15.75, 3.6, 4.6); box('gold', X1 + 0.95, X1 + 1, 14.95, 15.75, 3.6, 4.6); // letter box and a blank name plate
  // Gate leaves: charcoal metal frame, timber slats
  for (const g of GATES) {
    const s = g.closed[1], id = `${g.id}-${g.leaf}`, h = g.hinge[1], at = (a, b, m, z0, z1, d = 0.09) => box(m, g.hinge[0] - d, g.hinge[0] + d, Math.min(h + s * a, h + s * b), Math.max(h + s * a, h + s * b), z0, z1, id), L = g.length;
    at(0.04, 0.26, 'metal', 0.3, 5.5); at(L - 0.22, L, 'metal', 0.3, 5.5); at(0.26, L - 0.22, 'metal', 0.3, 0.55); at(0.26, L - 0.22, 'metal', 5.27, 5.5); at(0.26, L - 0.22, 'metal', 1.75, 1.9);
    at(0.26, L - 0.22, 'wallDark', 0.55, 1.75, 0.04); for (let z = 1.98; z < 5.1; z += 0.41) at(0.26, L - 0.22, 'wood', z, z + 0.32, 0.05);
    at(L - 0.5, L - 0.34, 'steel', 2.6, 3.9, 0.17);
  }

  // ---------- Trees. Tall ones stand towards the corners, outside the outline of the house in every elevation ----------
  for (const [x, y, k] of [[-16, -18, 1], [-8.5, -22.5, 0.8], [-16, 47, 1.02], [-8.5, 53, 0.8], [67, 49.5, 0.98], [56, 53, 0.82]]) { plant('tree', x, y, k, null, 0.55); lamp('spot', x + 2.2, y + (y > 0 ? -2.2 : 2.2), 0.3, 5); }
  for (const y of [-24, -13, -8, 36, 41, 54]) plant('ashoka', -21, y, 0.86 + r() * 0.2, null, 0.4);
  for (const [x, y, k] of [[76, 54, 1], [73, 45.5, 0.82]]) plant('palm', x, y, k, null, 0.5);
  const PINK = '#e0568f', WHITE = '#fff6e6', RED = '#cf3b33', GOLD = '#f2b32c', VIOLET = '#9a62c4', ORANGE = '#ee7a2b';
  // Ornamental trees stay under 8 ft, so they never cover a window
  for (const [x, y, k, c] of [[73, -21.5, 1, PINK], [58, -23, 0.92, WHITE], [40, -23.2, 0.95, PINK], [22, -23.2, 0.9, GOLD], [8, -23, 0.95, WHITE], [44, 53.5, 0.95, WHITE], [29, 53.5, 0.9, PINK], [12, 53.5, 0.95, GOLD], [-18, 3, 0.95, PINK], [-18, 28, 0.95, WHITE], [71, 19.3, 0.72, PINK]]) { plant('ornamental', x, y, k, c, 0.3); }
  // ---------- Shrubs and flowers ----------
  const free = (x, y, m = 0.8) => !PAVING.some(([, ...q]) => inside(q, x, y, m)) && !PEBBLES.some((q) => inside(q, x, y, m)) && !inside([-21.3, -11, 8.9, 21.1], x, y, m) && !(y > -8.6 && y < 38 && x > -11.4 && x < 53.2);
  const bed = (x0, x1, y0, y1, n, tints) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (free(x, y, 0.35)) plant('flower', x, y, 0.8 + r() * 0.5, tints[Math.floor(r() * tints.length)]); } };
  const row = (x0, y0, x1, y1, gap, tints, k = 1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / gap); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n + (r() - 0.5) * 0.4, y = y0 + ((y1 - y0) * i) / n + (r() - 0.5) * 0.4; if (free(x, y)) plant('shrub', x, y, k * (0.85 + r() * 0.35), i % 3 === 1 ? tints[Math.floor(r() * tints.length)] : null); } };
  row(-21, -26, 78, -26, 2.7, [PINK, WHITE, RED], 1.05); row(-19, 56, 78, 56, 2.7, [PINK, ORANGE, WHITE], 1.05); row(-22.2, -21, -22.2, 53, 3.1, [VIOLET, WHITE], 0.95);
  bed(-12, 78, -24.7, -23.6, 90, [RED, GOLD, WHITE, PINK]); bed(-12, 78, 53.8, 54.8, 90, [ORANGE, GOLD, WHITE, VIOLET]); bed(-20.6, -19.6, -6, 34, 34, [WHITE, VIOLET, PINK]);
  row(78, -24, 78, 7, 2.6, [PINK, GOLD], 0.85); row(78, 44, 78, 55, 2.6, [RED, WHITE], 0.85); // inside the front wall
  // Borders of the entrance path, forecourt and driveway
  bed(65, 77.5, 7.4, 8.4, 34, [RED, GOLD, WHITE]); bed(65, 77.5, 15.6, 16.6, 34, [RED, GOLD, WHITE]); bed(65, 77.5, 21.6, 22.8, 34, [PINK, WHITE, VIOLET]); bed(54, 77.5, 42.6, 43.7, 50, [ORANGE, GOLD, PINK]);
  bed(65, 66, -4, 7, 24, [PINK, WHITE]); row(54.4, -2.2, 63, -2.2, 2, [PINK, WHITE], 0.62);
  // Low plants against the plinth, below every window sill, clear of the doors and steps
  const low = (x, y, c) => plant('shrub', x, y, 0.55 + r() * 0.12, c);
  for (let x = 1.5; x < 48; x += 2.4) { if (x > 11) low(x, -4.5, r() > 0.6 ? WHITE : null); low(x, 33.4, r() > 0.6 ? PINK : null); }
  for (const [x, y] of [[8.7, -2], [8.7, 0.6], [8.7, 3.2], [8.7, 5.8], [6, 8.3], [3.4, 8.3], [0.8, 8.3]]) low(x, y, r() > 0.5 ? WHITE : null);
  for (const y of [21, 23.4, 25.8, 28.2]) low(-4.4, y, r() > 0.5 ? VIOLET : null);
  // Island beds with stones in the lawns
  for (const [x, y, c, k = 1] of [[70.5, -7, [RED, GOLD]], [52, -16.5, [PINK, WHITE], 0.9], [30, -16.5, [VIOLET, WHITE], 0.9], [10, -16.5, [GOLD, RED], 0.9], [36, 45.5, [ORANGE, GOLD], 0.9], [16, 45.5, [PINK, WHITE], 0.9], [60.5, 48, [VIOLET, WHITE], 0.8], [-16, 34, [WHITE, PINK], 0.8]]) {
    for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 2.7 * k; plant('flower', x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d, 0.85 + r() * 0.5, c[i % 2]); }
    plant('shrub', x - 0.6, y, 0.8 * k); plant('shrub', x + 1.2, y - 0.5, 0.62 * k, c[0]);
    for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283; stones.push({ x: x + Math.cos(a) * 4 * k, y: y + Math.sin(a) * 3.1 * k, size: 0.42 + r() * 0.2, turn: r() * 6 }); }
    stones.push({ x: x + 2.4 * k, y: y + 1.2 * k, size: 1.05 * k, turn: r() * 6 }, { x: x + 3 * k, y: y + 0.3 * k, size: 0.7 * k, turn: r() * 6 });
    hit(x - 0.9, x + 3.3 * k, y - 0.9, y + 1.7 * k, 1.2);
  }
  // ---------- Lights ----------
  for (const [x, y] of [[66, 8.1], [71.5, 8.1], [77, 8.1], [66, 15.9], [71.5, 15.9], [77, 15.9], [55, -1.6], [64.8, 20.8], [64.8, 0.8], [58, 43], [66, 43], [74.5, 43], [46, -9.2], [33, -9.2], [20, -9.2], [7, -9.2], [46, 38.4], [33, 38.4], [20, 38.4], [7, 38.4], [-11.8, -4], [-11.8, 6], [-11.8, 24], [-11.8, 35], [-13.2, 21.8]]) { lamp('bollard', x, y, 0, 4.2); hit(x - 0.16, x + 0.16, y - 0.16, y + 0.16, 2.1); }
  // Entrance and rear door lanterns, fixed to the outside of the walls beside the doors
  for (const [x, y, z, out] of [[48.16, 19.5, 9.4, 1], [35.66, 13.3, 9.4, 1], [-0.16, 18.2, 9.4, -1]]) lamps.push({ kind: 'wall', x, y, z, radius: 0, out });
  // Warm uplights on the house. at: middle of the light patch, w wide, h high, n: direction the wall faces
  for (const [x, y, z, w, h, n] of [[26.35, -0.62, 6.6, 3.2, 13, 'n'], [31, -0.36, 6, 5, 11, 'n'], [10, 29.72, 5.4, 6, 9, 's'], [23.2, 29.72, 5.4, 5, 9, 's'], [47, 29.72, 5.4, 5, 9, 's'], [-0.12, 6, 5.4, 6, 9, 'w'], [-0.12, 27.4, 5.4, 4, 9, 'w']]) washes.push({ x, y, z, w, h, n });
  return { boxes, blockers, plants, lamps, washes, stones, slabs, free };
}
// Surroundings beyond the wall: trees, houses and fields. Deterministic, so every visit looks the same
export function buildNeighbourhood(small = false) {
  const r = rng(977), trees = [], houses = [], road = (x) => x > 81 && x < 116, cx = 25, cy = 14.75;
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + (r() - 0.5) * 0.15, d = 325 + r() * 300, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (road(x - 25) || road(x + 25) || road(x)) continue; houses.push({ x, y, size: 0.85 + r() * 0.35, turn: Math.round(r() * 4) * 1.5708 + (r() - 0.5) * 0.2, kind: i % 2, tone: r() }); }
  const add = (n, d0, d1, k0, k1) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = d0 + (d1 - d0) * Math.sqrt(r()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, size = k0 + r() * (k1 - k0), tone = r(), turn = r() * 6.283; if (road(x) || inside([PLOT.x0, PLOT.x1, PLOT.y0, PLOT.y1], x, y, 22) || houses.some((h) => Math.hypot(h.x - x, h.y - y) < 34)) continue; trees.push({ x, y, size, tone, turn }); } };
  add(small ? 70 : 130, 95, 330, 1, 1.7); add(small ? 220 : 420, 335, 760, 1.7, 3); add(small ? 160 : 320, 760, 1250, 2.6, 4.2);
  return { trees, houses };
}
