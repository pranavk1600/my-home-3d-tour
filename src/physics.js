// decor: interior finishes with no collision of their own. Furniture brings its own blockers.
// First-person movement against the real solids. Pure code: the same file runs in the page and in the tests.
export const BODY = { radius: 0.72, height: 5.75, eye: 5.35, step: 0.72, walk: 5.2, fast: 9.5 };
const GRAVITY = 32, SAFE_DROP = 0.75;

import { SLIDE } from './house.js';

export const DOORS = [
  { id: 'front', leaf: 0, name: 'Front door', hinge: [47.75, 14.95], closed: [0, 1], open: [-1, 0], length: 3.3, base: 'ground', height: 7.25 },
  { id: 'passage', leaf: 0, name: 'Rear unit door', hinge: [35.25, 9.25], closed: [0, 1], open: [-1, 0], length: 3, base: 'ground', height: 7.25 },
  { id: 'rear', leaf: 0, name: 'Rear door', hinge: [0.25, 13.5], closed: [0, 1], open: [1, 0], length: 3.75, base: 'ground', height: 7.25, provisional: true },
  { id: 'rearOutside', leaf: 0, name: 'Rear bedroom outside door', hinge: [12.75, 12.75], closed: [-1, 0], open: [0, 1], length: 2.5, base: 'ground', height: 7.25, provisional: true, within: [[0.5, 13.4, 12, 24.5], [0.5, 19, 14.25, 24.5], [-5, 13, -26, 12.75]] },
  // Room doors open into their rooms, against a wall
  { id: 'frontBedroom', leaf: 0, name: 'Front bedroom door', hinge: [28.75, 14.75], closed: [0, 1], open: [-1, 0], length: 2.5, base: 'ground', height: 7.25, within: [[19.5, 37, 14.5, 24.5]] },
  { id: 'rearBedroom', leaf: 0, name: 'Rear bedroom door', hinge: [18.75, 14.25], closed: [-1, 0], open: [0, 1], length: 2.5, base: 'ground', height: 7.25, within: [[13.5, 24, 0.5, 14.25], [0.5, 19, 13, 24.5]] },
  // within: areas (x0, x1, y0, y1) the door can be used from. This one can only be used from the bedroom and the toilet, not through the kitchen wall
  { id: 'toilet', leaf: 0, name: 'Toilet door', hinge: [28.25, 24.75], closed: [-1, 0], open: [0, 1], length: 2, base: 'ground', height: 7.25, within: [[19.5, 28.5, 14.5, 29]] },
  // Opens into the washroom, against its side wall. It turns on hinge pins just inside the leaf, so the handle clears the wall tiles
  { id: 'rearToilet', leaf: 0, name: 'Rear toilet door', hinge: [0.77, 24.9], closed: [1, 0], open: [0, 1], length: 2.98, base: 'ground', height: 7.25, within: [[0.5, 10.5, 14, 25], [0.5, 10.5, 24.5, 29]] },
  { id: 'porch', leaf: 0, name: 'First floor door', hinge: [38.45, 8.75], closed: [1, 0], open: [0, 1], length: 3.5, base: 'first', height: 7.25 },
  // Bedroom doors open into their bedrooms. within: never usable through a neighbouring wall
  { id: 'northBedroom', leaf: 0, name: 'North bedroom door', hinge: [14, 13.75], closed: [1, 0], open: [0, -1], length: 2.5, base: 'first', height: 7.25, within: [[11, 24, 0.5, 20.75]] },
  { id: 'westBedroom', leaf: 0, name: 'West bedroom door', hinge: [10.75, 15], closed: [0, 1], open: [-1, 0], length: 2.5, base: 'first', height: 7.25, within: [[0.5, 19.5, 13, 29]] },
  // Bath and WC doors open inwards, against the side wall. They turn on their hinge pins, just inside the leaf. within: from the passage in front of them or the room itself
  { id: 'bath', leaf: 0, name: 'Bathroom door', hinge: [15.1, 21.2], closed: [0, 1], open: [1, 0], length: 2.05, base: 'first', height: 7.3, within: [[11, 15.25, 17, 24.45], [14.75, 19.25, 21, 29]] },
  { id: 'wc', leaf: 0, name: 'Toilet door', hinge: [14.55, 24.8], closed: [-1, 0], open: [0, 1], length: 1.8, base: 'first', height: 7.3, within: [[11, 15.25, 17, 24.45], [11, 14.75, 24.45, 29]] },
  // slide: moves sideways by this much instead of turning
  { id: 'westBalcony', leaf: 0, name: 'Balcony sliding door', hinge: [0.63, 13.3], closed: [0, 1], slide: [0, SLIDE], length: 4.15, base: 'first', height: 7.4 },
  { id: 'balcony', leaf: 0, name: 'Balcony doors', hinge: [47.75, 19.25], closed: [0, 1], open: [-1, 0], length: 2.75, base: 'first', height: 7.25 },
  { id: 'balcony', leaf: 1, name: 'Balcony doors', hinge: [47.75, 24.75], closed: [0, -1], open: [-1, 0], length: 2.75, base: 'first', height: 7.25 },
  { id: 'terrace', leaf: 0, name: 'Terrace door', hinge: [35.25, 1], closed: [0, 1], open: [1, 0], length: 3.2, base: 'terrace', height: 7.25 },
];

const CELL = 4, SORTED = new WeakMap(); // solids sorted into cells, kept for each list of solids
function sortInto(solids) {
  if (SORTED.has(solids)) return SORTED.get(solids);
  const all = solids.filter((s) => (s.type === 'box' && !s.door && !s.decor) || s.type === 'blocker');
  const cells = new Map();
  for (const b of all)
    for (let i = Math.floor((b.x0 - 1) / CELL); i <= Math.floor((b.x1 + 1) / CELL); i++)
      for (let j = Math.floor((b.y0 - 1) / CELL); j <= Math.floor((b.y1 + 1) / CELL); j++) {
        const k = i * 1000 + j;
        cells.has(k) ? cells.get(k).push(b) : cells.set(k, [b]);
      }
  SORTED.set(solids, cells);
  return cells;
}
// gates: extra doors outside the house, standing on the ground
export function createWorld(solids, level, gates = []) {
  const cells = sortInto(solids);
  const doors = DOORS.concat(gates).map((d) => ({ ...d, z0: level[d.base] ?? 0, z1: (level[d.base] ?? 0) + d.height, openness: 0, target: 0 }));
  const t = 0.12;
  const leafBox = (d, dir) => {
    const ex = d.hinge[0] + dir[0] * d.length, ey = d.hinge[1] + dir[1] * d.length;
    return { x0: Math.min(d.hinge[0], ex) - t, x1: Math.max(d.hinge[0], ex) + t, y0: Math.min(d.hinge[1], ey) - t, y1: Math.max(d.hinge[1], ey) + t, z0: d.z0, z1: d.z1 };
  };
  for (const d of doors) { d.closedBox = leafBox(d, d.closed); d.openBox = d.slide ? { ...d.closedBox, x0: d.closedBox.x0 + d.slide[0], x1: d.closedBox.x1 + d.slide[0], y0: d.closedBox.y0 + d.slide[1], y1: d.closedBox.y1 + d.slide[1] } : leafBox(d, d.open); }
  return { cells, doors };
}
// One list, filled again by every call: this runs many times a frame, and new lists would make phones stop to clear memory
const NEAR = [], NONE = [];
// Solids near a point. Part-open doors do not push: they are solid when closed and when fully open.
function near(w, x, y) {
  const list = w.cells.get(Math.floor(x / CELL) * 1000 + Math.floor(y / CELL)) ?? NONE;
  NEAR.length = 0;
  for (let i = 0; i < list.length; i++) NEAR.push(list[i]);
  for (const d of w.doors) if (d.openness < 0.25) NEAR.push(d.closedBox); else if (d.openness > 0.95) NEAR.push(d.openBox);
  return NEAR;
}
const gap2 = (b, x, y) => {
  const dx = Math.max(b.x0 - x, 0, x - b.x1), dy = Math.max(b.y0 - y, 0, y - b.y1);
  return dx * dx + dy * dy;
};
// Highest surface under the feet that can be stood on
export function groundAt(w, x, y, z, radius = 0.34) {
  let top = 0;
  for (const b of near(w, x, y)) if (b.z1 <= z + BODY.step && b.z1 > top && gap2(b, x, y) < radius * radius) top = b.z1;
  return top;
}
export function blocked(w, x, y, z, r = BODY.radius - 0.02) {
  for (const b of near(w, x, y)) if (b.z1 > z + BODY.step && b.z0 < z + BODY.height && gap2(b, x, y) < r * r) return true;
  return false;
}
function slide(w, p) {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const b of near(w, p.x, p.y)) {
      if (b.z1 <= p.z + BODY.step || b.z0 >= p.z + BODY.height) continue;
      const cx = Math.min(Math.max(p.x, b.x0), b.x1), cy = Math.min(Math.max(p.y, b.y0), b.y1);
      let dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d >= BODY.radius) continue;
      if (d < 1e-6) {
        const o = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.y - b.y0, 0, -1], [b.y1 - p.y, 0, 1]].sort((a, c) => a[0] - c[0])[0];
        p.x += o[1] * (o[0] + BODY.radius); p.y += o[2] * (o[0] + BODY.radius);
      } else { p.x = cx + (dx / d) * BODY.radius; p.y = cy + (dy / d) * BODY.radius; }
      moved = true;
    }
    if (!moved) return;
  }
}
const LIMIT = { x0: -22, x1: 78, y0: -26, y1: 56 };
export const createPlayer = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, edge: false });

// One frame. wish is a direction in plan axes, length 0 to 1
export function step(w, p, wish, speed, dt) {
  p.edge = false;
  for (const d of w.doors) if (d.openness !== d.target) d.openness += Math.sign(d.target - d.openness) * Math.min(Math.abs(d.target - d.openness), dt / 0.8);
  const k = 1 - Math.exp(-dt * 11);
  p.vx += (wish[0] * speed - p.vx) * k; p.vy += (wish[1] * speed - p.vy) * k;
  const dist = Math.hypot(p.vx, p.vy) * dt, n = Math.max(1, Math.ceil(dist / 0.2));
  for (let i = 0; i < n; i++) {
    const from = { x: p.x, y: p.y }, sx = (p.vx * dt) / n, sy = (p.vy * dt) / n;
    const attempt = (dx, dy) => {
      p.x = from.x + dx; p.y = from.y + dy;
      slide(w, p);
      p.x = Math.min(LIMIT.x1, Math.max(LIMIT.x0, p.x)); p.y = Math.min(LIMIT.y1, Math.max(LIMIT.y0, p.y));
      if (blocked(w, p.x, p.y, p.z)) return false;
      // Never walk off an edge: floors, porches and the rear doorway all stop here
      const g = groundAt(w, p.x, p.y, p.z);
      if (p.grounded && g < p.z - SAFE_DROP) { p.edge = true; return false; }
      return g >= p.z || !blocked(w, p.x, p.y, g);
    };
    if (!attempt(sx, sy) && !attempt(sx, 0) && !attempt(0, sy)) { p.x = from.x; p.y = from.y; break; }
  }
  const floor = groundAt(w, p.x, p.y, p.z);
  if (p.z - floor > 0.75) { p.grounded = false; p.vz -= GRAVITY * dt; p.z = Math.max(floor, p.z + p.vz * dt); }
  else { p.z = floor; p.vz = 0; }
  if (p.z === floor) p.grounded = true;
  return p;
}
export function toggleDoor(w, id) {
  const leaves = w.doors.filter((d) => d.id === id), to = leaves[0].target ? 0 : 1;
  for (const d of leaves) d.target = to;
  return to === 1;
}
// Doors never close on the visitor
export const canClose = (w, id, p) => w.doors.filter((d) => d.id === id).every((d) => gap2(d.closedBox, p.x, p.y) > (BODY.radius + 0.1) ** 2 || p.z + 5 < d.z0 || p.z > d.z1);
export function doorInReach(w, p, dir) {
  let best = null, score = 0.35;
  for (const d of w.doors) {
    if (p.z > d.z1 || p.z + BODY.height < d.z0 - 1) continue;
    if (d.within && !d.within.some(([x0, x1, y0, y1]) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1)) continue;
    for (const b of [d.closedBox, d.openBox]) {
      const mx = (b.x0 + b.x1) / 2 - p.x, my = (b.y0 + b.y1) / 2 - p.y, m = Math.hypot(mx, my);
      if (m > (d.reach ?? 6.5)) continue;
      const s = (mx * dir[0] + my * dir[1]) / m;
      if (s > score) { score = s; best = d; }
    }
  }
  return best;
}

const ROOMS = {
  ground: [['Toilet', 19.5, 28.6, 25, 29], ['Living room', 37.3, 47.6, 14.5, 29], ['Kitchen', 28.8, 37.3, 14.5, 29], ['Bedroom', 19.3, 28.8, 14.5, 24.8], ['Toilet, rear unit', 0.5, 10.7, 24.9, 29], ['Room 1', 13.5, 24.25, 0.5, 14.25], ['Rear bedroom', 0.5, 19.2, 13, 29], ['Passage', 24.25, 35.2, 9, 14], ['Staircase', 24.5, 35.5, 0.5, 8.6], ['Main porch', 35.4, 48, 0, 14.2], ['Front porch', 48, 52, 14, 29.5]],
  first: [['Bath', 15, 19.3, 21, 29], ['WC', 11, 14.8, 24.8, 29], ['West bedroom', 0.5, 10.7, 13, 29], ['North bedroom', 13.5, 24, 0.5, 13.75], ['Puja', 24.5, 33.3, 9, 14.5], ['Kitchen', 19.7, 33.3, 13.75, 29], ['Living room', 33.3, 47.6, 9, 29], ['Passage', 10.7, 19.7, 13, 24.8], ['Staircase', 24.5, 35.5, 0.5, 8.6], ['Porch', 35.4, 48, 0, 8.6], ['East balcony', 47.6, 52, 14, 29.5], ['West balcony', -3.5, 0.5, 12.5, 29.5]],
  roof: [['Upper roof', 22, 38, -2, 10.3], ['Front roof', 35.5, 49, -1, 13], ['Roof stair', 18, 36, 10, 17]],
  terrace: [['Staircase', 24.5, 35.1, 0.5, 8.6], ['Covered sitting area', 35.1, 48, 0, 13], ['Open terrace', 0, 48, 0, 29.5]],
};
export function placeOf(p, level) {
  const f = p.z > level.terrace + 11 ? 'roof' : p.z > level.terrace - 1.5 ? 'terrace' : p.z > level.first - 1.5 ? 'first' : p.z > level.ground - 0.6 ? 'ground' : null;
  const r = f && ROOMS[f].find(([, a, b, c, d]) => p.x >= a && p.x <= b && p.y >= c && p.y <= d);
  return r ? { floor: { ground: 'Ground floor', first: 'First floor', terrace: 'Terrace', roof: 'Rooftop' }[f], room: r[0] } : p.z > level.ground + 0.4 ? { floor: '', room: 'Staircase' } : { floor: '', room: 'Outside' };
}
