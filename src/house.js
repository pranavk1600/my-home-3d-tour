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
  SLIDE = 3.95, // travel of the sliding balcony door: clears the doorway and stops short of the window
  WASH = { hingeJamb: 0.2, lockJamb: 0.15 }, // bath and WC door frames: slim, to keep the narrow openings walkable
  groundWalls = [
    {
      axis: 'y',
      at: 0.25,
      from: 12.5,
      to: 29.5,
      openings: [{ ...REAR_DOOR, leaf: 'panel', finish: 'walnut', id: 'rear' }, win(18.9, 22.9)],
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
    {
      axis: 'x',
      at: 12.75,
      from: 0.5,
      to: 13,
      openings: [{ ...door(10, 13, 'panel'), finish: 'walnut', id: 'rearOutside', hinge: 'to' }],
      outside: { side: -1, finish: 'provisional' },
    },
    { axis: 'y', at: 13.25, from: 0, to: 14.5, outside: { side: -1, finish: 'provisional' } },
    { axis: 'x', at: 0.25, from: 13.5, to: 35.5, openings: [win(16.7, 20.8)], outside: { side: -1, finish: 'greige' } },
    { axis: 'x', at: 14.25, from: 19, to: 47.5, outside: { side: -1, finish: 'greige' } },
    { axis: 'y', at: 19.25, from: 14.5, to: 29 },
    { axis: 'y', at: 28.75, from: 14.5, to: 29, openings: [{ ...door(14.5, 17.5, 'panel'), id: 'frontBedroom' }] },
    { axis: 'x', at: 24.75, from: 19.5, to: 28.5, openings: [{ ...door(26, 28.5, 'solid'), id: 'toilet' }] },
    { axis: 'y', at: 37.2, from: 17.5, to: 29 },
    { axis: 'x', at: 24.75, from: 0.5, to: 11, openings: [{ ...door(0.5, 4, 'panel'), id: 'rearToilet' }] },
    { axis: 'y', at: 10.75, from: 25, to: 29 },
    { axis: 'y', at: 24.25, from: 0.5, to: 9 },
    // Rear bedroom: closes the wide gap in line with the wall beside it. Room 1 stays open to the passage
    { axis: 'x', at: 14.25, from: 13.5, to: 19, openings: [{ ...door(16, 19, 'panel'), id: 'rearBedroom', hinge: 'to' }] },
    { axis: 'x', at: 8.75, from: 24.5, to: 35.5 },
    {
      axis: 'y',
      at: 35.25,
      from: 9,
      to: 14,
      openings: [{ ...door(9, 12.5, 'panel'), finish: 'walnut', id: 'passage' }],
      outside: { side: 1, finish: 'cladding' },
    },
  ],
  firstWalls = [
    {
      axis: 'y',
      at: 0.25,
      from: 12.5,
      to: 29.5,
      openings: [{ ...REAR_DOOR, leaf: 'slider', id: 'westBalcony' }, win(21.8, 25.9)],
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
    { axis: 'y', at: 10.75, from: 13, to: 29, openings: [{ ...door(14.75, 17.75, 'panel'), id: 'westBedroom' }] },
    // North bedroom, south side: 13 ft 0 in clear depth as printed, door from the passage
    { axis: 'x', at: 13.75, from: 13.5, to: 24, openings: [{ ...door(13.75, 16.75, 'panel'), id: 'northBedroom' }] },
    { axis: 'y', at: 19.5, from: 17.5, to: 29 },
    { axis: 'y', at: 15, from: 23.4, to: 29 },
    { axis: 'x', at: 24.7, from: 11, to: 14.75, openings: [{ ...door(12.6, 14.75, 'wash'), id: 'wc', hinge: 'to' }] },
    { axis: 'x', at: 20.75, from: 15, to: 19.25 },
    { axis: 'y', at: 33.25, from: 19, to: 29 },
    // Puja room: doorway from the living room, closed to the kitchen
    { axis: 'y', at: 33.25, from: 9, to: 14.5, openings: [door(10.25, 13.25)] },
    { axis: 'x', at: 14.75, from: 24, to: 33.5 },
    // Bath: the doorway is as high as the room, so the door frame carries a fixed panel up to the ceiling. No wall is added
    { axis: 'y', at: 15, from: 21, to: 23.4, openings: [{ ...door(21, 23.4, 'wash'), kind: 'gap', id: 'bath', hinge: 'from', top: 10 }] },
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
    roof: [
      { name: 'Water tank', size: '2000 litres', at: [27.9, 3.9] },
      { name: 'Stair to roof', size: '', at: [27, 13.2] },
      { name: 'Solar water heater', size: '', at: [42.8, 7.5] },
    ],
  };

export { H, LEVEL, SLIDE, ROOF, groundWalls, firstWalls, COLUMNS, LABELS };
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
// Bath and WC doors: a walnut leaf in a dark frame, opening to the inner side of the wall (positive s).
// put(material, along0, along1, bottom, top, s0, s1) places a box in the wall's own directions
function washDoor(e, t, put) {
  let width = e.to - e.from,
    head = H.doorHead,
    top = e.top ?? head,
    // u runs from the hinge side to the handle side
    b = (m, u0, u1, z0, z1, s0, s1) =>
      e.hinge === 'to' ? put(m, e.to - u1, e.to - u0, t + z0, t + z1, s0, s1) : put(m, e.from + u0, e.from + u1, t + z0, t + z1, s0, s1),
    // Thin trim: seen, but never in the way of the visitor
    thin = (...a) => {
      b(...a);
      solids[solids.length - 1].decor = true;
    },
    trim = 'chocolateTrim',
    u0 = WASH.hingeJamb,
    u1 = width - WASH.lockJamb,
    leafTop = head - 0.2;
  b(trim, 0, u0, 0, top, -0.27, 0.27);
  b(trim, u1, width, 0, top, -0.27, 0.27);
  b(trim, u0, u1, leafTop, head, -0.27, 0.27);
  if (top > head) {
    b(trim, u0, u1, top - 0.15, top, -0.27, 0.27);
    b('walnut', u0, u1, head, top - 0.15, -0.08, 0.08);
    b('walnutPanel', u0 + 0.3, u1 - 0.3, head + 0.35, top - 0.5, -0.11, 0.11);
  }
  // Stops the leaf closes against, and casing beside the frame where the wall continues. The casing never covers the jamb: a covered face is left out of the drawing
  thin(trim, u0, u0 + 0.05, 0, leafTop, -0.15, -0.09);
  thin(trim, u1 - 0.05, u1, 0, leafTop, -0.15, -0.09);
  thin(trim, u0 + 0.05, u1 - 0.05, leafTop - 0.05, leafTop, -0.15, -0.09);
  for (let [s0, s1] of [
    [-0.31, -0.27],
    [0.27, 0.33],
  ])
    thin(trim, width - 0.005, width + 0.16, 0, top, s0, s1);
  let hinges = [0.75, 3.55, 6.35];
  for (let z of hinges) thin('steel', u0, u0 + 0.012, z, z + 0.34, 0.12, 0.25);
  beginDoor(e.id, 0);
  let a = u0 + 0.01,
    c = u1 - 0.01;
  b('walnut', a, c, 0.04, leafTop - 0.01, -0.08, 0.08);
  for (let [z0, z1] of [
    [0.6, 2.7],
    [3.9, 6.75],
  ])
    b('walnutPanel', a + 0.35, c - 0.35, z0, z1, -0.11, 0.11);
  for (let z of hinges) {
    b('steel', a - 0.01, a + 0.035, z, z + 0.34, 0.08, 0.125);
    b('steel', a + 0.035, a + 0.15, z, z + 0.34, 0.08, 0.09);
  }
  for (let side of [-1, 1]) {
    let s = (p, q) => (side < 0 ? [-q, -p] : [p, q]);
    b('steel', c - 0.26, c - 0.09, 3.27, 3.44, ...s(0.08, 0.1)); // handle plate
    b('steel', c - 0.24, c - 0.11, 3.0, 3.13, ...s(0.08, 0.095)); // privacy lock
    b('steel', c - 0.2, c - 0.15, 3.03, 3.1, ...s(0.095, 0.125));
    b('steel', c - 0.205, c - 0.145, 3.325, 3.385, ...s(0.1, 0.2));
    b('steel', c - 0.6, c - 0.145, 3.325, 3.385, ...s(0.2, 0.24)); // lever
  }
  endDoor();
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
    } else if (e.leaf === 'wash') washDoor(e, t, r);
    else if (e.leaf) {
      let n = t + H.doorHead,
        dark = e.finish === 'walnut',
        trim = dark ? 'chocolateTrim' : 'wood';
      (r(trim, e.from, e.from + 0.25, t, n, -0.27, 0.27),
        r(trim, e.to - 0.25, e.to, t, n, -0.27, 0.27),
        r(trim, e.from + 0.25, e.to - 0.25, n - 0.25, n, -0.27, 0.27));
      if (e.leaf === 'slider') {
        // Wood-framed glass door on the inside wall face. It slides past the far end of the opening on a top rail
        let s = e.from + 0.05,
          c = e.to - 0.05,
          i = n - 0.1;
        r('metal', s, c + SLIDE, i + 0.02, i + 0.16, 0.25, 0.48);
        beginDoor(e.id, 0);
        (r('door', s, s + 0.4, t + 0.02, i, 0.3, 0.46),
          r('door', c - 0.4, c, t + 0.02, i, 0.3, 0.46),
          r('door', s + 0.4, c - 0.4, t + 0.02, t + 0.7, 0.3, 0.46),
          r('door', s + 0.4, c - 0.4, i - 0.4, i, 0.3, 0.46),
          r('glass', s + 0.4, c - 0.4, t + 0.7, i - 0.4, 0.36, 0.4),
          r('metal', s + 0.25, s + 0.33, t + 2.8, t + 4.2, 0.46, 0.58),
          r('metal', s + 0.25, s + 0.33, t + 2.8, t + 4.2, 0.28, 0.3));
        endDoor();
        continue;
      }
      let i = e.leaf === 'double' ? 2 : 1,
        a = (e.to - e.from - 0.5) / i;
      for (let o = 0; o < i; o++) {
        let s = e.from + 0.25 + o * a,
          c = s + a,
          l = i === 2 ? t + 1 : t + 3;
        beginDoor(e.id, o);
        if (e.leaf === 'solid') {
          // No glass: bathroom door, hinged at the far end, handle at the near end
          r('door', s, c, t, n - 0.25, -0.08, 0.08);
          r('metal', s + 0.15, s + 0.3, t + 3.1, t + 3.7, -0.2, 0.2);
          endDoor();
          continue;
        }
        if (e.leaf === 'panel') {
          // Room and outside doors: solid leaf, two raised panels, lever handles on both sides. Hinged at the near end unless hinge is 'to'
          let q = (a, o) => (e.hinge === 'to' ? [s + a, s + o] : [c - o, c - a]);
          r(dark ? 'walnut' : 'door', s, c, t, n - 0.25, -0.08, 0.08);
          for (let [a, o] of [
            [0.7, 2.7],
            [3.9, 6.7],
          ])
            r(dark ? 'walnutPanel' : trim, s + 0.45, c - 0.45, t + a, t + o, -0.12, 0.12);
          for (let o of [-1, 1]) {
            let i = (a, e) => (o < 0 ? [-e, -a] : [a, e]);
            (r('metal', ...q(0.16, 0.32), t + 2.95, t + 3.65, ...i(0.08, 0.11)),
              r('metal', ...q(0.21, 0.27), t + 3.32, t + 3.4, ...i(0.11, 0.2)),
              r('metal', ...q(0.21, 0.62), t + 3.32, t + 3.4, ...i(0.2, 0.25)));
          }
          endDoor();
          continue;
        }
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

// Rooftop access, after the reference picture: a painted steel stair with landings on posts. It starts beside the covered
// sitting area, where the house stair comes out, and climbs to the stair tower roof. A few steps lead down from there to the
// roof of the sitting area. Every piece stands on the approved terrace and roofs; none of those is changed.
// Heights are measured from the terrace floor.
const ROOF = {
  tower: H.towerClear + 0.9, // top of the stair tower roof
  sitting: H.sittingClear + H.slab, // top of the sitting area roof
  tank: { x: 27.9, y: 3.9, half: 2.7, height: 2.4 }, // water tank centre and its concrete platform
};
function roofAccess() {
  let T = LEVEL.terrace,
    steel = 'steelBlue',
    rise = ROOF.tower / 27,
    tread = 0.82,
    foot = 31.6, // first riser of the lower flight
    corner = foot - 12 * tread, // the lower flight meets the middle landing here
    west = corner - 2.96,
    head = corner + 13 * tread, // the upper flight meets the top landing here
    east = head + 2.45,
    [n0, n1, s0, s1] = [10.4, 13.1, 13.3, 16], // upper flight and lower flight, north to south
    midZ = rise * 13,
    plate = (x0, x1, y0, y1, z) => box(steel, x0, x1, y0, y1, T + z - 0.13, T + z),
    // A step: plate with a pale safety strip along its front edge. dir: the way down
    step = (x0, x1, y0, y1, z, dir) => {
      plate(x0, x1, y0, y1, z);
      box('galv', dir > 0 ? x1 - 0.14 : x0, dir > 0 ? x1 : x0 + 0.14, y0 + 0.2, y1 - 0.2, T + z, T + z + 0.015);
      solids[solids.length - 1].decor = true;
    },
    // Handrail with three light rails below it, and a barrier along its whole length
    rail = (a, b, posts, steps = 1) => {
      let at = (t, up) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, T + a[2] + (b[2] - a[2]) * t + up];
      bar(steel, at(0, 3.3), at(1, 3.3), 0.15);
      for (let up of [0.75, 1.6, 2.45]) bar('railBlue', at(0, up), at(1, up), 0.07);
      for (let i = 0; i <= posts; i++) bar(steel, at(i / posts, -0.1), at(i / posts, 3.3), 0.12);
      for (let i = 0; i < steps; i++) {
        let p = at(i / steps, 0),
          q = at((i + 1) / steps, 0);
        blocker(Math.min(p[0], q[0]) - 0.05, Math.max(p[0], q[0]) + 0.05, Math.min(p[1], q[1]) - 0.05, Math.max(p[1], q[1]) + 0.05, Math.min(p[2], q[2]) - 0.3, Math.max(p[2], q[2]) + 3.3);
      }
    },
    post = (x, y, top) => {
      bar(steel, [x, y, T], [x, y, T + top], 0.3);
      box('rcc', x - 0.35, x + 0.35, y - 0.35, y + 0.35, T, T + 0.14);
      blocker(x - 0.15, x + 0.15, y - 0.15, y + 0.15, T, T + top);
    };
  part = 'terrace';
  for (let k = 1; k <= 12; k++) step(foot - tread * k - 0.06, foot - tread * (k - 1), s0, s1, rise * k, 1);
  plate(west, corner, n0, s1, midZ);
  for (let k = 1; k <= 13; k++) step(corner + tread * (k - 1), corner + tread * k + 0.06, n0, n1, midZ + rise * k, -1);
  plate(head, east, 10.2, n1, ROOF.tower);
  // Side beams under the steps, landing edges and posts
  for (let y of [s0 + 0.06, s1 - 0.06]) bar(steel, [foot, y, T + 0.2], [corner, y, T + midZ - 0.35], 0.26);
  for (let y of [n0 + 0.06, n1 - 0.06]) bar(steel, [corner, y, T + midZ - 0.1], [head, y, T + ROOF.tower - 0.35], 0.26);
  for (let [a, b, z] of [
    [[west, n0 + 0.1], [west, s1 - 0.1], midZ],
    [[corner, n0 + 0.1], [corner, s1 - 0.1], midZ],
    [[west, n0 + 0.1], [corner, n0 + 0.1], midZ],
    [[west, s1 - 0.1], [corner, s1 - 0.1], midZ],
    [[head, n1 - 0.1], [east, n1 - 0.1], ROOF.tower],
    [[head, 10.35], [head, n1 - 0.1], ROOF.tower],
    [[east, 10.35], [east, n1 - 0.1], ROOF.tower],
  ])
    bar(steel, [...a, T + z - 0.28], [...b, T + z - 0.28], 0.26);
  for (let [x, y, z] of [
    [west + 0.15, n0 + 0.15, midZ - 0.15],
    [west + 0.15, s1 - 0.15, midZ - 0.15],
    [corner - 0.15, n0 + 0.15, midZ - 0.15],
    [corner - 0.15, s1 - 0.15, midZ - 0.15],
    [head + 0.15, n1 - 0.15, ROOF.tower - 0.15],
    [east - 0.15, n1 - 0.15, ROOF.tower - 0.15],
  ])
    post(x, y, z);
  // Railings: both sides of each flight, and every open edge of the landings
  for (let y of [s0, s1]) rail([foot - 0.3, y, rise], [corner, y, midZ], 4, 12);
  for (let y of [n0, n1]) rail([corner, y, midZ], [head, y, ROOF.tower], 4, 13);
  rail([west, n0, midZ], [west, s1, midZ], 2);
  rail([west, n0, midZ], [corner, n0, midZ], 1);
  rail([west, s1, midZ], [corner, s1, midZ], 1);
  rail([head, n1, ROOF.tower], [east, n1, ROOF.tower], 1);
  rail([east, n1, ROOF.tower], [east, 10.1, ROOF.tower], 1);
  // Stair tower roof: a safety railing like the one on the roof beside it, open at the two stairs
  part = 'roof';
  let z = T + ROOF.tower,
    edge = (x0, y0, x1, y1) => railing(x0, y0, x1, y1, z, z + 3.3, 'open'),
    [w, e, n, s] = [22.8, 37.3, -1.6, 10],
    down = [0.3, 2.95]; // steps to the sitting area roof
  edge(w, n, e, n);
  edge(w, n, w, s);
  edge(w, s, head, s);
  edge(east, s, e, s);
  edge(e, n, e, down[0]);
  edge(e, down[1], e, s);
  let drop = (ROOF.tower - ROOF.sitting) / 6,
    going = 0.75,
    from = 37.5;
  for (let k = 1; k <= 5; k++) step(from + going * (k - 1), from + going * k + 0.05, ...down, ROOF.tower - drop * k, 1);
  for (let y of [down[0] + 0.06, down[1] - 0.06]) bar(steel, [from, y, z - 0.45], [from + going * 5, y, T + ROOF.sitting + 0.25], 0.22);
  for (let y of down) rail([from + 0.1, y, ROOF.tower - drop], [from + going * 5, y, ROOF.sitting + drop], 2, 5);
  // Reinforced concrete platform for the water tank
  let { x, y, half: r, height: t } = ROOF.tank;
  box('rcc', x - r, x + r, y - r, y + r, z + t - 0.45, z + t);
  for (let i of [-1, 1])
    for (let j of [-1, 1]) box('rcc', x + i * (r - 0.75) - 0.38, x + i * (r - 0.75) + 0.38, y + j * (r - 0.75) - 0.38, y + j * (r - 0.75) + 0.38, z, z + t - 0.45);
}
// South elevation, after the reference picture. It is a skin on the outside of the approved wall: the wall, its windows and
// their sizes stay as they are. Nothing here takes part in collision, and nothing lies in front of a window opening.
function southElevation() {
  let { first: F, terrace: T } = LEVEL,
    wallFace = 29.55,
    skin = 29.6,
    top = T + H.plainParapet - 0.15, // underside of the parapet coping
    split = 23.6, // light grey to the west, white to the east
    bandFrom = F - 0.75, // in line with the white band of the front balcony
    bandTo = F + 0.05,
    start = solids.length,
    windows = [
      [groundWalls, LEVEL.ground],
      [firstWalls, F],
    ].flatMap(([walls, z]) =>
      walls
        .find((w) => w.axis === 'x' && w.at === 29.25)
        .openings.map((o) => ({ x0: o.from, x1: o.to, z0: z + H.windowSill, z1: z + H.windowSill + H.windowHeight })),
    ),
    at = (x, z) => windows.find((w) => w.x0 < x && w.x1 > x && w.z0 < z && w.z1 > z),
    // Each piece belongs to the floor it stands on, so the cut-away floor views still work
    put = (m, x0, x1, z0, z1, y0, y1) => {
      part = z0 < LEVEL.ground - 0.06 ? 'base' : z0 < bandFrom - 0.01 ? 'ground' : z0 < F ? 'firstSlab' : z0 < T - H.slab - 0.01 ? 'first' : 'terraceSlab';
      box(m, x0, x1, y0, y1, z0, z1);
    },
    // A flat area, cut around holes [x0, x1, z0, z1]
    sheet = (m, x0, x1, z0, z1, y0, y1, holes = []) => {
      let zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
      for (let i = 0; i + 1 < zs.length; i++) {
        let x = x0;
        for (let h of holes.filter((h) => h[2] < zs[i + 1] && h[3] > zs[i]).sort((a, b) => a[0] - b[0])) {
          put(m, x, Math.min(x1, Math.max(x, h[0])), zs[i], zs[i + 1], y0, y1);
          x = Math.max(x, h[1]);
        }
        put(m, x, x1, zs[i], zs[i + 1], y0, y1);
      }
    },
    holes = windows.map((w) => [w.x0, w.x1, w.z0, w.z1]),
    // A border around a window: w wide, standing out to y1
    border = (m, q, w, y0, y1, gap = 0) => {
      let [a, b, c, d] = [q.x0 - gap, q.x1 + gap, q.z0 - gap, q.z1 + gap];
      put(m, a - w, b + w, d, d + w, y0, y1);
      put(m, a - w, b + w, c - w, c, y0, y1);
      put(m, a - w, a, c, d, y0, y1);
      put(m, b, b + w, c, d, y0, y1);
    },
    // Deep box frame, with a slim white frame inside it
    boxed = (m, q, y0 = skin) => {
      border('southWhite', q, 0.14, skin, skin + 0.12);
      border(m, q, 0.42, y0, 30.5, 0.14);
    },
    hooded = (q) => {
      border('southWhite', q, 0.16, skin + 0.03, skin + 0.16);
      put('blueGrey', q.x0 - 0.75, q.x1 + 0.75, q.z1 + 0.16, q.z1 + 0.56, skin, 30.75);
      put('southWhite', q.x0 - 0.35, q.x1 + 0.35, q.z0 - 0.36, q.z0 - 0.16, skin, 29.95);
    },
    // Small upright grilles in a white surround
    slot = (x, z, m = 'southWhite') => {
      border(m, { x0: x, x1: x + 0.6, z0: z, z1: z + 2.2 }, 0.12, skin, skin + 0.1);
      for (let i = 0; i < 7; i++) put('southCharcoal', x, x + 0.6, z + i * 0.32, z + i * 0.32 + 0.22, skin, skin + 0.05);
    },
    // White surround holding horizontal timber boards. Boards sit on one height grid, 0.6 ft apart, so both panels line up
    timber = (x0, x1, wood0, wood1, q) => {
      let pitch = 0.6,
        hole = [q.x0 - 0.56, q.x1 + 0.56, q.z0 - 0.56, q.z1 + 0.56],
        zTop = top - 0.75;
      put('southWhite', x0, x1, zTop, top, skin, 30.3);
      put('southWhite', x0, x1, bandFrom, bandTo, skin, 30.3);
      sheet('dark', wood0, wood1, bandTo, zTop, wallFace, 29.66, [hole]);
      for (let k = Math.floor(bandTo / pitch); k * pitch < zTop; k++) {
        let a = Math.max(bandTo, k * pitch + 0.03),
          b = Math.min(zTop, (k + 1) * pitch - 0.03);
        if (b - a > 0.08) sheet('teak', wood0, wood1, a, b, 29.66, 29.82, [hole]);
      }
      sheet('southWhite', hole[0], hole[1], hole[2], hole[3], wallFace, skin, holes);
      boxed('blueGrey', q);
    };
  // Wall colours. The lowest part covers the plinth, so the wall runs down to the ground as in the picture
  for (let [m, x0, x1] of [
    ['southGrey', -0.05, split],
    ['southWhite', split, 48],
  ])
    put(m, x0, x1, 0, LEVEL.ground, 29.5, skin);
  let living = at(42, 8);
  sheet('southGrey', -0.05, split, LEVEL.ground, bandFrom, wallFace, skin, holes);
  sheet('southWhite', split, 48, LEVEL.ground, bandFrom, wallFace, skin, holes);
  // First floor, middle: light grey, then the charcoal band behind the kitchen window
  for (let [m, x0, x1] of [
    ['southGrey', 10.3, split],
    ['southCharcoal', split, 30.6],
  ]) {
    sheet(m, x0, x1, bandFrom, T - H.slab, wallFace, skin, holes);
    put(m, x0, x1, T - H.slab, top, wallFace, skin);
  }
  // West timber panel with the slotted charcoal strip at the corner
  timber(-0.05, 10.3, 2.5, 9.55, at(5, 19));
  put('southWhite', 9.55, 10.3, bandTo, top - 0.75, wallFace, 30.3);
  put('southCharcoal', -0.05, 2.5, bandTo, top - 0.75, wallFace, 29.9);
  for (let [x, a, b] of [
    [0.45, 8.9, 9.8],
    [0.45, 7.3, 8.2],
    [0.45, 2.2, 6.4],
    [1.5, 5.6, 9.8],
    [1.5, 3.9, 4.8],
    [1.5, 2.2, 3.1],
  ])
    put('southWhite', x, x + 0.5, F + a, F + b, 29.9, 29.94);
  // East timber panel
  timber(30.6, 48, 31.35, 47.4, at(40, 19));
  put('southWhite', 30.6, 31.35, bandTo, top - 0.75, wallFace, 30.3);
  put('southWhite', 47.4, 48, bandTo, top - 0.75, wallFace, 30.3);
  // Windows
  hooded(at(27, 19));
  for (let [x, z] of [
    [13.8, 19],
    [16.2, 19],
    [9.5, 8],
    [21.2, 8],
  ])
    border('southWhite', at(x, z), 0.2, skin, skin + 0.12);
  boxed('southCharcoal', at(15.5, 8));
  boxed('blueGrey', at(35, 8));
  // Charcoal strip behind the ground floor living room window, from the ground up to the white band
  put('southCharcoal', living.x0 - 0.5, living.x1 + 0.5, 0, LEVEL.ground, skin, skin + 0.03);
  sheet('southCharcoal', living.x0 - 0.5, living.x1 + 0.5, LEVEL.ground, bandFrom, skin, skin + 0.03, holes);
  hooded(living);
  slot(19.5, F + 4.7);
  slot(21.1, F + 4.7);
  slot(26.3, LEVEL.ground + 4.7, 'southGrey');
  slot(27.9, LEVEL.ground + 4.7, 'southGrey');
  // Slim glazing bars, just outside the glass
  for (let w of windows)
    for (let k of [1, 2]) {
      let z = w.z0 + ((w.z1 - w.z0) * k) / 3;
      put('frame', w.x0, w.x1, z - 0.035, z + 0.035, 29.3, 29.36);
    }
  for (let s of solids.slice(start)) s.decor = true;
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
    box('counter', 24.5, 26.5, 9, 14.5, t, t + 1.5));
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
  southElevation();
  roofAccess();
  return solids;
}
