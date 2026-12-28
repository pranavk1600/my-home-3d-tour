// Gives every box face its own patch in the baked-light texture. The baker and the viewer share this file.
export const ATLAS = 2048;
export const TEXELS_PER_FOOT = 4;
const PAD = 1;

// A face: origin o, edge vectors u and v (plan axes), outward normal n
export function facesOf(b) {
  const { x0, x1, y0, y1, z0, z1 } = b;
  const X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
  return [
    { o: [x1, y0, z0], u: [0, Y, 0], v: [0, 0, Z], n: [1, 0, 0] },
    { o: [x0, y0, z0], u: [0, Y, 0], v: [0, 0, Z], n: [-1, 0, 0] },
    { o: [x0, y1, z0], u: [X, 0, 0], v: [0, 0, Z], n: [0, 1, 0] },
    { o: [x0, y0, z0], u: [X, 0, 0], v: [0, 0, Z], n: [0, -1, 0] },
    { o: [x0, y0, z1], u: [X, 0, 0], v: [0, Y, 0], n: [0, 0, 1] },
    { o: [x0, y0, z0], u: [X, 0, 0], v: [0, Y, 0], n: [0, 0, -1] },
  ];
}
const len = (a) => Math.hypot(a[0], a[1], a[2]);

export function layout(solids) {
  const charts = [];
  solids.forEach((b, solid) => {
    if (b.type === 'box') {
      facesOf(b).forEach((f, face) => {
        const w = Math.max(1, Math.round(len(f.u) * TEXELS_PER_FOOT));
        const h = Math.max(1, Math.round(len(f.v) * TEXELS_PER_FOOT));
        charts.push({ solid, face, w, h, ...f });
      });
    } else if (b.type === 'bar') {
      const mid = b.a.map((q, i) => (q + b.b[i]) / 2);
      charts.push({ solid, face: 0, w: 1, h: 1, o: mid, u: [0, 0, 0], v: [0, 0, 0], n: [0, 0, 0] });
    }
  });
  const order = charts.map((_, i) => i).sort((a, b) => charts[b].h - charts[a].h || charts[b].w - charts[a].w || a - b);
  let x = 0, y = 0, shelf = 0;
  for (const i of order) {
    const c = charts[i], w = c.w + 2 * PAD, h = c.h + 2 * PAD;
    if (x + w > ATLAS) { x = 0; y += shelf; shelf = 0; }
    c.px = x + PAD; c.py = y + PAD;
    x += w; shelf = Math.max(shelf, h);
  }
  return { charts, height: y + shelf };
}
