// The house, in feet. Recovered from the approved model: every wall, opening, column and finish is unchanged.
// Plan axes: x runs west (0) to east (48), y runs north (0) to south (29.5), z is height above the ground.
var H = {
    plinth: 3.25,
    slab: 0.5,
    parapetWithRail: 3.25,
    plainParapet: 2.35,
    doorHead: 7.5,
    windowSill: 3,
    windowHeight: 4.5,
    sittingDepth: 13,
    sittingClear: 11.6,
    towerClear: 14.9,
  },
  LEVEL = { ground: H.plinth, first: H.plinth + 10 + H.slab, terrace: H.plinth + 2 * (10 + H.slab) },
  win = (e, t) => ({ from: e, to: t, kind: 'window' }),
  door = (e, t, n) => ({ from: e, to: t, kind: 'door', leaf: n }),
  REAR_DOOR = door(13.25, 17.5),
  groundWalls = [
    {
      axis: 'y',
      at: 0.25,
      from: 12.5,
      to: 29.5,
      openings: [{ ...REAR_DOOR, leaf: 'plain', id: 'rear' }, win(18.9, 22.9)],
      outside: { side: -1, finish: 'provisional' },
    },
    {
      axis: 'x',
      at: 29.25,
      from: 0.5,
      to: 47.5,
      outside: { side: 1, finish: 'provisional' },
      openings: [win(8.5, 10.5), win(13.5, 17.5), win(20.2, 22.2), win(33.5, 37), win(40.45, 44.5)],
    },
    {
      axis: 'y',
      at: 47.75,
      from: 14,
      to: 29.5,
      openings: [{ ...door(14.7, 18.5, 'single'), id: 'front' }, win(21.7, 25.7)],
      outside: { side: 1, finish: 'cladding' },
    },
    { axis: 'x', at: 12.75, from: 0.5, to: 13, openings: [door(10, 13)], outside: { side: -1, finish: 'provisional' } },
    { axis: 'y', at: 13.25, from: 0, to: 14.5, outside: { side: -1, finish: 'provisional' } },
    { axis: 'x', at: 0.25, from: 13.5, to: 35.5, openings: [win(16.7, 20.8)], outside: { side: -1, finish: 'greige' } },
    { axis: 'x', at: 14.25, from: 19, to: 47.5, outside: { side: -1, finish: 'greige' } },
    { axis: 'y', at: 19.25, from: 14.5, to: 29 },
    { axis: 'y', at: 28.75, from: 14.5, to: 29, openings: [door(14.5, 17.5), door(25, 27.5)] },
    { axis: 'x', at: 24.75, from: 19.5, to: 28.5 },
    { axis: 'y', at: 37.2, from: 17.5, to: 29 },
    { axis: 'x', at: 24.75, from: 0.5, to: 11, openings: [door(0.5, 4)] },
    { axis: 'y', at: 10.75, from: 25, to: 29 },
    { axis: 'y', at: 24.25, from: 0.5, to: 9 },
    { axis: 'x', at: 8.75, from: 24.5, to: 35.5 },
    {
      axis: 'y',
      at: 35.25,
      from: 9,
      to: 14,
      openings: [{ ...door(9, 12.5, 'single'), id: 'passage' }],
      outside: { side: 1, finish: 'cladding' },
    },
  ],
  firstWalls = [
    {
      axis: 'y',
      at: 0.25,
      from: 12.5,
      to: 29.5,
      openings: [REAR_DOOR, win(21.8, 25.9)],
      outside: { side: -1, finish: 'provisional' },
    },
    {
      axis: 'x',
      at: 29.25,
      from: 0.5,
      to: 47.5,
      outside: { side: 1, finish: 'provisional' },
      openings: [win(3.7, 7.7), win(12.8, 14.75), win(15.25, 17.3), win(25, 29), win(37.5, 43.5)],
    },
    {
      axis: 'y',
      at: 47.75,
      from: 8.5,
      to: 29.5,
      openings: [{ ...door(19, 25, 'double'), id: 'balcony' }],
      outside: { side: 1, finish: 'cladding' },
    },
    {
      axis: 'x',
      at: 12.75,
      from: 0.5,
      to: 13,
      openings: [win(4.35, 8.4)],
      outside: { side: -1, finish: 'provisional' },
    },
    {
      axis: 'y',
      at: 13.25,
      from: 0,
      to: 14.5,
      openings: [win(4.8, 8.85)],
      outside: { side: -1, finish: 'provisional' },
    },
    {
      axis: 'x',
      at: 0.25,
      from: 13.5,
      to: 35.5,
      openings: [win(16.75, 20.8)],
      outside: { side: -1, finish: 'greige' },
    },
    {
      axis: 'x',
      at: 8.75,
      from: 24.5,
      to: 47.5,
      openings: [{ ...door(38.2, 42.2, 'single'), id: 'porch' }],
      outside: { side: -1, finish: 'cladding' },
    },
    { axis: 'y', at: 24.25, from: 0.5, to: 14.5 },
    { axis: 'y', at: 10.75, from: 13, to: 29, openings: [door(14.75, 17.75)] },
    { axis: 'y', at: 19.5, from: 17.5, to: 29 },
    { axis: 'y', at: 15, from: 23.4, to: 29 },
    { axis: 'x', at: 24.7, from: 11, to: 14.75, openings: [door(12.6, 14.75)] },
    { axis: 'x', at: 20.75, from: 15, to: 19.25 },
    { axis: 'y', at: 33.25, from: 19, to: 29 },
    { axis: 'y', at: 33.25, from: 9, to: 14.5 },
  ],
  COLUMNS = {
    C1: [114.3, 228.6, 230, 450],
    C2: [3314.7, 228.6, 230, 450],
    C3: [5791.2, 114.3, 450, 230],
    C4: [9944.1, 114.3, 530, 230],
    C5: [14363.7, 114.3, 530, 230],
    C6: [14516.1, 4762.5, 230, 530],
    C7: [7581.9, 4610.1, 530, 230],
    C8: [4076.7, 4724.4, 230, 450],
    C9: [228.6, 5067.3, 450, 230],
    C10: [7543.8, 6362.7, 450, 230],
    C11: [10553.7, 6362.7, 530, 230],
    C12: [14516.1, 8763, 230, 450],
    C13: [10591.8, 8877.3, 450, 230],
    C14: [7543.8, 8877.3, 450, 230],
    C15: [4076.7, 8763, 230, 450],
  },
  LABELS = {
    ground: [
      { name: 'Living room', size: `10'0" × 14'6"`, at: [42.4, 22] },
      { name: 'Kitchen', size: `8'0" × 14'6"`, at: [32.5, 21] },
      { name: 'Bedroom', size: `9'0" × 10'0"`, at: [24, 19.5] },
      { name: 'Toilet', size: `4'0" × 9'0"`, at: [24, 27] },
      { name: 'Room 1', size: `10'6" × 13'6"`, at: [18.8, 7] },
      { name: 'Bedroom, rear unit', size: `18'6" × 11'6"`, at: [9, 18.5] },
      { name: 'Toilet, rear unit', size: `4'0" × 9'0"`, at: [5.5, 27], note: 'Unresolved' },
      { name: 'Main porch', size: `12'6" × 14'0"`, at: [41.7, 6] },
      { name: 'Front porch', size: `4'0" wide`, at: [50, 25] },
    ],
    first: [
      { name: 'Living room', size: `14'0" × 20'0"`, at: [40.5, 19] },
      { name: 'Kitchen', size: `14'6" deep`, at: [26, 21], note: 'Width provisional' },
      { name: 'Puja', size: `8'6" × 4'0"`, at: [28.5, 11.5] },
      { name: 'North bedroom', size: `10'6" × 13'0"`, at: [18.8, 7] },
      { name: 'West bedroom', size: `10'0" × 16'0"`, at: [5.8, 19] },
      { name: 'Bath', size: `4'0" × 8'0"`, at: [17.3, 22.3] },
      { name: 'WC', size: `4'0" × 3'6"`, at: [12.9, 28], note: 'Unresolved' },
      { name: 'Porch', size: `12'6" × 8'6"`, at: [41.7, 4] },
      { name: 'East balcony', size: `4'0" wide`, at: [50, 25] },
      { name: 'West balcony', size: `3'6" wide`, at: [-1.75, 25] },
    ],
    terrace: [
      { name: 'Covered sitting area', size: '11 ft 7 in high, estimate', at: [41.7, 6] },
      { name: 'Stair tower', size: '', at: [30, 4.5] },
      { name: 'Open terrace', size: '', at: [24, 22] },
    ],
  },
  openPoints = [
    {
      title: 'Rear toilet, ground floor',
      text: 'Printed 9 ft long, drawn about 10 ft. Wall and window are shown as drawn.',
    },
    { title: 'Kitchen width, first floor', text: 'Printed 12 ft, drawn about 13 ft. Walls are shown as drawn.' },
    { title: 'WC depth, first floor', text: 'Printed 3 ft 6 in, drawn about 4 ft. Wall is shown as drawn.' },
    {
      title: 'Terrace door',
      text: 'Added at your request in place of the stair tower window, in line with the top of the stairs. No drawing shows the door, so its size and design are estimates.',
    },
    {
      title: 'Rear door, ground floor',
      text: 'Added at your request, directly below the first floor rear door and the same size. No drawing shows the door design, so this is a plain panel for now and the first floor one is an open doorway. The ground floor is about 3 ft 3 in above the ground there, so it needs steps. None are shown yet.',
    },
    {
      title: 'South and rear sides',
      text: 'Plain grey. Only the openings on the plans and the added rear door are shown.',
    },
  ],
  estimates = [
    ['Plinth', '3 ft 3 in'],
    ['Parapet with railing', '3 ft 3 in'],
    ['Front door, with frame', '7 ft 6 in'],
    ['Front window', '4 ft 6 in tall'],
    ['Rear doors, both floors', '7 ft 6 in high'],
    ['Slab thickness', '6 in, placeholder'],
    ['Covered sitting area, size', '12 ft 6 in × 13 ft'],
    ['Covered sitting area, clear height', '11 ft 7 in'],
    ['Projecting bands, frames and steps', 'Matched to the render'],
  ];

export { H, LEVEL, groundWalls, firstWalls, COLUMNS, LABELS, openPoints, estimates };
export const toWorld = (x, y, z) => [x - 24, z, y - 14.75];

// Every solid is recorded once. Drawing, light baking and collision all read this same list.
let solids = [],
  part = 'base',
  openDoor = null;
const beginDoor = (id, leaf) => {
  openDoor = `${id}-${leaf}`;
};
const endDoor = () => {
  openDoor = null;
};
function box(material, x0, x1, y0, y1, z0, z1) {
  if (x1 - x0 < 0.001 || y1 - y0 < 0.001 || z1 - z0 < 0.001) return;
  solids.push({ type: 'box', part, material, x0, x1, y0, y1, z0, z1, door: openDoor });
}
function bar(material, a, b, size = 0.12) {
  solids.push({ type: 'bar', part, material, a, b, size });
}
function blocker(x0, x1, y0, y1, z0, z1) {
  solids.push({ type: 'blocker', part, x0, x1, y0, y1, z0, z1 });
}
function wall(e, t) {
  let n = t + 10,
    r = (t, n, r, i, a, o, s) =>
      e.axis === 'x' ? box(t, n, r, e.at + o, e.at + s, i, a) : box(t, e.at + o, e.at + s, n, r, i, a),
    i = [['interior', -0.25, 0.25]];
  if (e.outside) {
    let { side: t, finish: n } = e.outside;
    i.push(t === 1 ? [n, 0.25, 0.3] : [n, -0.3, -0.25]);
  }
  let a = [...(e.openings ?? [])].sort((e, t) => e.from - t.from);
  for (let [o, s, c] of i) {
    let i = e.from;
    for (let e of a) {
      r(o, i, e.from, t, n, s, c);
      let a = e.kind === 'window' ? t + H.windowSill + H.windowHeight : t + H.doorHead;
      (e.kind !== 'gap' && r(o, e.from, e.to, a, n, s, c),
        e.kind === 'window' && r(o, e.from, e.to, t, t + H.windowSill, s, c),
        (i = e.to));
    }
    (r(o, i, e.to, t, n, s, c), o !== 'interior' && t > LEVEL.ground && r(o, e.from, e.to, t - H.slab, t, s, c));
  }
  for (let e of a)
    if (e.kind === 'window') {
      let n = t + H.windowSill,
        i = n + H.windowHeight;
      (r('glass', e.from, e.to, n, i, -0.03, 0.03),
        r('frame', e.from, e.to, n, n + 0.16, -0.12, 0.12),
        r('frame', e.from, e.to, i - 0.16, i, -0.12, 0.12));
      let a = e.to - e.from > 3 ? 3 : 1;
      for (let t = 0; t <= a; t++) {
        let o = e.from + 0.08 + ((e.to - e.from - 0.16) * t) / a;
        r('frame', o - 0.08, o + 0.08, n + 0.16, i - 0.16, -0.12, 0.12);
      }
    } else if (e.leaf === 'plain') {
      beginDoor(e.id, 0);
      r('interior', e.from, e.to, t, t + H.doorHead, -0.08, 0.08);
      endDoor();
    } else if (e.leaf) {
      let n = t + H.doorHead;
      (r('wood', e.from, e.from + 0.25, t, n, -0.27, 0.27),
        r('wood', e.to - 0.25, e.to, t, n, -0.27, 0.27),
        r('wood', e.from + 0.25, e.to - 0.25, n - 0.25, n, -0.27, 0.27));
      let i = e.leaf === 'double' ? 2 : 1,
        a = (e.to - e.from - 0.5) / i;
      for (let o = 0; o < i; o++) {
        let s = e.from + 0.25 + o * a,
          c = s + a,
          l = i === 2 ? t + 1 : t + 3;
        beginDoor(e.id, o);
        (r('door', s, c, t, l, -0.08, 0.08),
          r('door', s, s + 0.45, l, n - 0.25, -0.08, 0.08),
          r('door', c - 0.45, c, l, n - 0.25, -0.08, 0.08),
          r('door', s + 0.45, c - 0.45, n - 0.25 - 0.6, n - 0.25, -0.08, 0.08),
          r('glass', s + 0.45, c - 0.45, l, n - 0.25 - 0.6, -0.03, 0.03));
        endDoor();
      }
    }
}
function columnsAt(e, t, n, r = 'interior') {
  for (let [i, [a, o, s, c]] of Object.entries(COLUMNS)) {
    if (n && !n.includes(i)) continue;
    let l = a / 304.8,
      u = 29.5 - o / 304.8;
    box(r, l - s / 609.6, l + s / 609.6, u - c / 609.6, u + c / 609.6, e, t);
  }
}
function stair(e, t) {
  let n = (t - e) / 20,
    r = 7.5 / 9;
  for (let t = 0; t < 9; t++) {
    let i = e + n * (t + 1);
    box('step', 35.5 - r * (t + 1), 35.5 - r * t, 4.55, 8.5, Math.max(e, i - 0.9), i);
    let a = e + n * (10 + t + 1);
    box('step', 28 + r * t, 28 + r * (t + 1), 0.5, 4.45, a - 0.9, a);
  }
  let i = e + n * 10;
  (box('step', 24.5, 28, 0.5, 8.5, i - 0.5, i),
    bar('metal', [35.3, 4.6, e + 3], [28, 4.6, i + 2.7]),
    bar('metal', [28, 4.4, i + 3], [35.3, 4.4, t + 2.7]));
  for (let t of [0.02, 0.35, 0.68, 0.98]) {
    let n = 35.3 - 7.3 * t,
      r = e + (i - e) * t;
    bar('metal', [n, 4.6, r], [n, 4.6, r + 2.9], 0.08);
  }
  for (let k = 0; k < 9; k++)
    blocker(28 + r * k, 28 + r * (k + 1), 4.42, 4.58, e + n * (9 - k), e + n * (11 + k) + 2.7);
}
function slab(e, t, n, r = !0) {
  (box(e, 0, 13, 12.5, 29.5, t, n),
    box(e, 13, 24.5, 0, 29.5, t, n),
    r ? (box(e, 24.5, 35.5, 8.5, 29.5, t, n), box(e, 24.5, 35.5, 0, 0.5, t, n)) : box(e, 24.5, 35.5, 0, 29.5, t, n),
    box(e, 35.5, 48, 0, 29.5, t, n));
}
function railing(e, t, n, r, i, a, o) {
  let s = e === n,
    c = s ? r - t : n - e;
  if (
    (blocker(e - 0.08, n + 0.08, t - 0.08, r + 0.08, i - 0.5, a),
    bar('metal', [e, t, a], [n, r, a], 0.16),
    o === 'glass')
  )
    s ? box('glass', e - 0.03, e + 0.03, t, r, i, a) : box('glass', e, n, t - 0.03, t + 0.03, i, a);
  else {
    let o = (i + a) / 2;
    bar('metal', [e, t, o], [n, r, o], 0.1);
    let s = Math.max(1, Math.round(c / 2.5));
    for (let o = 0; o <= s; o++) {
      let c = e + ((n - e) * o) / s,
        l = t + ((r - t) * o) / s;
      bar('metal', [c, l, i], [c, l, a], 0.1);
    }
  }
}
function entranceSteps(e, t, n) {
  for (let r = 1; r < 6; r++) box('step', e + (r - 1), e + r, t, n, 0, H.plinth * (1 - r / 6));
}
function towerBoards(e, t) {
  let n = [25, 27.7];
  box('dark', 24, 35.5, -0.2, 0, e, t);
  let r = 1.55;
  for (let i = Math.floor(e / r); i * r < t; i++) {
    let a = Math.max(e, i * r),
      o = Math.min(t, (i + 1) * r - 0.1);
    (box('charcoal', 24, n[0], -0.45, 0, a, o), box('charcoal', n[1], 35.5, -0.45, 0, a, o));
  }
  (box('white', n[0], n[1], -0.5, 0, e, Math.min(t, 11.7)), box('white', n[0], n[1], -0.5, 0, Math.max(e, 31.7), t));
  let i = Math.max(e, 11.7),
    a = Math.min(t, 31.7);
  if (a > i) {
    box('tint', n[0], n[1], -0.45, 0, i, a);
    for (let e = 11.7; e <= 31.7; e += 4.8) e >= i && e < a && box('metal', n[0], n[1], -0.51, 0, e, e + 0.15);
  }
}

export function buildSolids() {
  solids = [];
  let { ground: e, first: t, terrace: n } = LEVEL;
  ((part = 'base'),
    slab('greige', 0, e - 0.05, !1),
    slab('floor', e - 0.05, e, !1),
    box('charcoal', 48, 52, 14, 29.5, 0, e - 0.05),
    box('floor', 48, 52, 14, 29.5, e - 0.05, e),
    entranceSteps(48, 0, 9),
    entranceSteps(52, 14.5, 20.5),
    (part = 'ground'),
    groundWalls.forEach((t) => wall(t, e)),
    columnsAt(
      e,
      e + 10,
      Object.keys(COLUMNS).filter((e) => e !== 'C6'),
    ),
    columnsAt(e, e + 10, ['C6'], 'greige'),
    box('blue', 47.2, 48.06, -0.06, 1.5, e, e + 10),
    stair(e, t),
    box('counter', 34.4, 36.95, 17.5, 29, e, e + 2.8),
    (part = 'firstSlab'),
    slab('floor', t - H.slab, t),
    box('floor', 48, 52, 14, 29.5, t - H.slab, t),
    box('provisional', -3.5, 0, 12.5, 29.5, t - H.slab, t));
  let r = t - 0.75,
    i = t + 0.8;
  (box('white', 52, 54, 13.2, 30.5, r, t + 0.05),
    box('white', 48, 52, 29.5, 30.5, r, t + 0.05),
    box('white', 48, 52, 13.2, 14, r, t + 0.05),
    box('white', 48, 49.2, -1.2, 10.3, r, i),
    box('white', 42.6, 48, -1.2, 0, r, i));
  for (let [e, t] of [
    [41, 41.9],
    [39.1, 40],
    [37.2, 38.1],
  ])
    box('white', e, t, -1.2, 0, r, i);
  (box('white', 35.5, 42.6, -0.7, 0, r, i),
    (part = 'first'),
    firstWalls.forEach((e) => wall(e, t)),
    columnsAt(
      t,
      t + 10,
      Object.keys(COLUMNS).filter((e) => e !== 'C12'),
    ),
    stair(t, n),
    box('counter', 30.5, 33, 19, 29, t, t + 2.8),
    box('counter', 24.9, 30.5, 26.5, 29, t, t + 2.8),
    box('counter', 31, 33, 9, 14.5, t, t + 1.5));
  for (let [e, n] of [
    [14, 14.6],
    [28.9, 29.5],
  ]) {
    box('charcoal', 48, 52, e, n, t, t + 10);
    for (let [r, i, a, o] of [
      [49, 49.6, 7.2, 8.1],
      [49, 49.6, 5.6, 6.5],
      [49, 49.6, 1.2, 4.7],
      [50.4, 51, 4.2, 7.8],
      [50.4, 51, 2.7, 3.5],
      [50.4, 51, 1.2, 2],
    ])
      box('white', r, i, e - 0.04, n + 0.04, t + a, t + o);
  }
  (box('blue', 51.4, 51.9, 14.6, 28.9, t, t + 0.7),
    railing(51.65, 14.6, 51.65, 28.9, t + 0.7, t + 3.2, 'glass'),
    box('dark', 48.05, 48.9, 8.8, 13.9, t, t + 10));
  for (let e = t + 0.05; e < t + 9.9; e += 0.62) box('wood', 48.05, 49.05, 8.6, 13.95, e, e + 0.5);
  (box('blue', 47.5, 48, 1.2, 8.5, t, t + 1),
    box('blue', 35.5, 43, 0, 0.5, t, t + 1),
    railing(47.75, 1.2, 47.75, 8.5, t + 1, t + 3.2, 'glass'),
    railing(35.7, 0.25, 43, 0.25, t + 1, t + 3.2, 'glass'),
    box('brick', 47.1, 48.3, -0.6, 1.2, t, t + 10),
    box('brick', 42.8, 44.3, -0.6, 0.3, t, t + 10),
    box('brick', 44.3, 47, -0.6, 0.3, t + 8.4, t + 10),
    box('brick', 44.3, 47, -0.6, 0.3, t, t + 1.4),
    box('white', 35.5, 36.6, -1.2, 0, t + 0.8, t + 10 - 0.2),
    railing(-3.35, 12.7, -3.35, 29.3, t, t + H.parapetWithRail, 'open'),
    railing(-3.35, 12.7, 0, 12.7, t, t + H.parapetWithRail, 'open'),
    railing(-3.35, 29.3, 0, 29.3, t, t + H.parapetWithRail, 'open'));
  for (let [n, r] of [
    [14.6, 15.9],
    [21, 21.6],
  ])
    box('white', n, r, -0.9, 0, e, t + 10);
  (box('white', 15.9, 21, -0.9, 0, t + 7.7, t + 10),
    box('white', 15.9, 21, -0.9, 0, e, e + 2.8),
    box('blue', 16.7, 20.8, -0.25, 0, e + 7.7, t + 2.8),
    (part = 'terraceSlab'),
    slab('floor', n - H.slab, n),
    box('charcoal', 48, 54, 13.2, 30.5, n - 0.55, n + 0.95));
  let a = n + H.parapetWithRail;
  for (let [e, t] of [
    [13.6, 18.2],
    [25.7, 29.9],
  ])
    (box('blue', 52.6, 53.2, e, t, n + 0.95, n + 2),
      box('white', 52.5, 53.3, e, t, n + 2, n + 2.15),
      railing(52.9, e + 0.2, 52.9, t - 0.2, n + 2.15, a, 'open'));
  (box('blue', 48, 52.6, 13.6, 14.2, n + 0.95, n + 2),
    box('white', 48, 52.6, 13.5, 14.3, n + 2, n + 2.15),
    railing(48.2, 13.9, 52.8, 13.9, n + 2.15, a, 'open'),
    box('greige', 52.6, 53.2, 18.9, 25, n + 0.95, n + 3.9),
    box('white', 52.4, 53.6, 18.2, 18.9, n + 0.95, n + 4.5),
    box('white', 52.4, 53.6, 25, 25.7, n + 0.95, n + 4.5),
    box('white', 52.4, 53.6, 18.9, 25, n + 3.9, n + 4.5));
  let o = n + H.plainParapet,
    s = (e, t, r, i, a) => {
      (box(e, t, r, i, a, n, o - 0.15), box('white', t - 0.1, r + 0.1, i - 0.1, a + 0.1, o - 0.15, o));
    };
  for (let [e, t, r, i] of [
    [0, 48, 29.5, 29.55],
    [-0.05, 0, 12.5, 29.5],
    [0, 13, 12.45, 12.5],
    [12.95, 13, 0, 12.5],
  ])
    box('provisional', e, t, r, i, n - H.slab, n);
  (s('greige', 13, 24, 0, 0.5),
    s('provisional', 13, 13.5, 0.5, 13),
    s('provisional', 0, 13, 12.5, 13),
    s('provisional', 0, 0.5, 13, 29),
    s('provisional', 0, 52.6, 29, 29.5));
  let c = n - 0.1,
    l = n + 1.8,
    u = n + 2.8;
  (box('brick', 47.5, 48.4, -0.4, 12, n - 0.5, u),
    box('brick', 35.5, 48, -0.4, 0.5, n - 0.5, u),
    box('white', 48, 49.2, 9.3, 12, c, l));
  for (let [e, t] of [
    [7, 7.85],
    [4.95, 5.8],
    [2.9, 3.75],
  ])
    box('white', 48, 49.2, e, t, c, l);
  (box('white', 48, 49.2, -1.2, 1.1, c, l), box('white', 35.5, 48, -1.2, 0, c, l), (part = 'terrace'));
  let d = H.sittingDepth,
    f = n + H.sittingClear;
  (box('blue', 47.1, 48, 0, 1.5, u, f),
    box('white', 47.7, 49.2, 11, 12, l, f),
    box('cladding', 35.5, 36.3, d - 0.9, d, n, f),
    railing(47.95, 1.5, 47.95, 11, u, n + 4.2, 'glass'),
    railing(35.7, 0.1, 47.1, 0.1, u, n + 4.2, 'glass'));
  let p = n + H.towerClear;
  (box('greige', 24, 24.5, 0.5, 9, n, p),
    box('greige', 24.5, 35.5, 8.5, 9, n, p),
    box('greige', 24, 35.5, 0, 0.5, n, p),
    box('cladding', 35, 35.5, 0.5, 0.75, n, p),
    box('cladding', 35, 35.5, 8.3, d, n, f),
    box('cladding', 35, 35.5, 8.3, 9, f, p),
    box('cladding', 35, 35.5, 4.45, 8.3, n, p),
    box('cladding', 35, 35.5, 0.75, 4.45, n + H.doorHead, p),
    box('wood', 34.95, 35.6, 0.75, 1, n, n + H.doorHead),
    box('wood', 34.95, 35.6, 4.2, 4.45, n, n + H.doorHead),
    box('wood', 34.95, 35.6, 1, 4.2, n + H.doorHead - 0.25, n + H.doorHead),
    beginDoor('terrace', 0),
    box('door', 35.17, 35.33, 1, 4.2, n, n + H.doorHead - 0.25),
    box('wood', 35.1, 35.4, 1.4, 3.75, n + 0.6, n + 3.2),
    box('wood', 35.1, 35.4, 1.4, 3.75, n + 3.7, n + 6.7),
    box('metal', 35.03, 35.47, 3.9, 4.05, n + 3.2, n + 4),
    endDoor());
  for (let [e, t] of [
    [38.5, 38.9],
    [37, 37.4],
    [35.5, 35.9],
  ])
    box('blue', e, t, -1.6, -1.2, n, f - 0.4);
  ((part = 'ground'),
    towerBoards(0, t - H.slab),
    (part = 'first'),
    towerBoards(t - H.slab, n - H.slab),
    (part = 'terrace'),
    towerBoards(n - H.slab, p),
    (part = 'roof'),
    box('white', 35.5, 49.2, -1.2, d, f, f + H.slab),
    box('white', 48.6, 49.2, -1.2, 12, f + H.slab, f + 1.9),
    box('white', 35.5, 48.6, -1.2, -0.6, f + H.slab, f + 1.9));
  let m = f + 1.1;
  (box('blue', 48, 48.5, -0.5, 12, m, m + 2.1),
    box('blue', 35.5, 48, -0.5, 0, m, m + 2.1),
    box('blue', 35.5, 48, 11.5, 12, m, m + 2.1),
    box('white', 47.9, 48.6, -0.6, 12, m + 2.1, m + 2.25),
    box('white', 35.5, 47.9, -0.6, 0.1, m + 2.1, m + 2.25),
    railing(48.25, -0.2, 48.25, 11.8, m + 2.25, m + 3.25, 'open'),
    railing(35.7, -0.25, 48.2, -0.25, m + 2.25, m + 3.25, 'open'),
    box('blue', 22.6, 37.5, -1.8, 10.2, p, p + 0.9));
  return solids;
}
