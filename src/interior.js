// Interior design layer. Only adds things inside the approved house: house.js is never changed from here.
// Everything is in feet. Each piece is written in its own local frame (a: along its width, h: up, c: out from the wall)
// and placed with at(part, x, y, facing). Facing: 0 south, 90 east, 180 north, -90 west.
// Flat pieces join the baked light texture. Soft and round pieces are meshes with baked light on every vertex.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEVEL, ROOF, toWorld } from './house.js';

// Average colour of each finish: used by the light baker for bounced light
export const FINISH = {
  linen: 'e2d3bc', ivory: 'f4eee3', taupe: 'a18c74', timber: 'a67c56', darkwood: '5a3a25', marble: 'e9e2d8', stone: 'd9c9b2', granite: '2b2a28',
  cream: 'f6f0e4', beige: 'e6d9c3', gold: 'c49a4a', black: '1f1e1d', steel: 'b4b6b8', ceramic: 'f5f3ee', mirror: 'c8ccce', screen: '0d0e11', leaf: '4f6b3a',
  soil: '4a3a2c', pot: 'd9cfc0', planks: 'b48d66', bathTile: 'e3d8c6', bathFloor: 'b9ab97', plasterboard: 'f6f2ea', weave: '8a7864', rug: 'd8cbb6', artA: 'cbb596', artB: 'bfae95', om: 'c9a35c', jaali: 'a67c56', books: '8b6f55',
  rcc: 'b3b0aa', steelBlue: '35659c', railBlue: '6ea6cc', tankWhite: 'f3f4f2', tankLabel: 'f3f4f2', tubeGlass: '1f4080', galv: 'a7acb1', pvc: 'dfe2e2', lagging: '2a2b2d', valve: 'b3322a',
};
const WARM = [1, 0.83, 0.64];
let solids, meshes, lights, occluders, mirrors, ctx, seed;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function at(part, x, y, deg = 0, lift = 0) {
  const t = (deg * Math.PI) / 180, base = part === 'terrace' || part === 'roof' ? LEVEL.terrace : part === 'first' || part === 'terraceSlab' ? LEVEL.first : LEVEL.ground;
  ctx = { part, x, y, z: base + lift, turn: t, cos: Math.round(Math.cos(t) * 1e6) / 1e6, sin: Math.round(Math.sin(t) * 1e6) / 1e6 };
  ctx.m = new THREE.Matrix4().makeRotationY(t).setPosition(...toWorld(x, y, ctx.z));
}
const plan = (a, c) => [ctx.x + a * ctx.cos + c * ctx.sin, ctx.y - a * ctx.sin + c * ctx.cos];
const extent = (a0, a1, h0, h1, c0, c1) => {
  const p = [plan(a0, c0), plan(a1, c1), plan(a0, c1), plan(a1, c0)], x = p.map((q) => q[0]), y = p.map((q) => q[1]);
  return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y), z0: ctx.z + h0, z1: ctx.z + h1 };
};
// Flat box, lit by the baked texture
function box(material, a0, a1, h0, h1, c0, c1) { solids.push({ type: 'box', part: ctx.part, material, ...extent(a0, a1, h0, h1, c0, c1), door: null, decor: true }); }
// What Walk Mode bumps into
function hit(a0, a1, h1, c0, c1) { solids.push({ type: 'blocker', part: ctx.part, ...extent(a0, a1, 0, Math.max(0.9, h1), c0, c1), furniture: true }); }
function occlude(material, a0, a1, h0, h1, c0, c1) { occluders.push({ material, ...extent(a0, a1, h0, h1, c0, c1) }); }
// dir: 0 all round, 1 upwards, -1 downwards. ea and ec stretch the source along the piece
function lamp(a, h, c, power, dir = 0, ea = 0, ec = 0) {
  const [x, y] = plan(a, c), w = Math.abs(ctx.cos) > 0.5;
  lights.push({ x, y, z: ctx.z + h, ex: w ? ea : ec, ey: w ? ec : ea, power: WARM.map((k) => k * power), dir });
}
function add(material, g, fit) {
  g.applyMatrix4(ctx.m);
  if (!fit) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const X = Math.abs(n.getX(i)), Y = Math.abs(n.getY(i)), Z = Math.abs(n.getZ(i));
      if (Y >= X && Y >= Z) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); } else { uv[i * 2] = X > Z ? p.getZ(i) : p.getX(i); uv[i * 2 + 1] = p.getY(i); }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const k = `${ctx.part}|${material}`; (meshes.get(k) ?? meshes.set(k, []).get(k)).push(g);
}
const placed = (g, a, h, c, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(a, h, c));
// Box with rounded edges and, if wanted, a plump surface
function softGeometry(w, h, d, r, plump) {
  const L = [w, h, d], R = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3), pos = [], nor = [], idx = [];
  const line = (l) => { const e = [-l / 2, -l / 2 + R * 0.35, -l / 2 + R]; const mid = plump ? [-l / 5, 0, l / 5].filter((v) => Math.abs(v) < l / 2 - R - 0.01) : []; return [...e, ...mid, ...e.map((v) => -v).reverse()]; };
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const i = (k + 1) % 3, j = (k + 2) % 3, A = line(L[i]), B = line(L[j]), base = pos.length / 3;
    for (const b of B) for (const a of A) {
      const p = [0, 0, 0]; p[k] = (s * L[k]) / 2; p[i] = a; p[j] = b;
      const q = p.map((v, n) => Math.min(L[n] / 2 - R, Math.max(-L[n] / 2 + R, v))), v = p.map((x, n) => x - q[n]), m = Math.hypot(...v) || 1, n = v.map((x) => x / m), o = q.map((x, t) => x + n[t] * R);
      if (plump) { const u = (2 * a) / L[i], t = (2 * b) / L[j], pu = plump[k] ?? 0; o[k] += s * pu * (1 - u * u) * (1 - t * t); n[i] += ((pu * 4 * u) / L[i]) * (1 - t * t); n[j] += ((pu * 4 * t) / L[j]) * (1 - u * u); const z = Math.hypot(...n); for (let x = 0; x < 3; x++) n[x] /= z; }
      pos.push(...o); nor.push(...n);
    }
    for (let y = 0; y < B.length - 1; y++) for (let x = 0; x < A.length - 1; x++) { const a = base + y * A.length + x, b = a + 1, c = a + A.length, d2 = c + 1; s > 0 ? idx.push(a, b, d2, a, d2, c) : idx.push(a, d2, b, a, c, d2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
function soft(material, a, h, c, w, ht, d, r = 0.08, o = {}) {
  add(material, placed(softGeometry(w, ht, d, r, o.plump), a, h, c, o.rx, o.ry, o.rz));
  if (!o.rx && !o.ry && !o.rz && w * ht * d > 0.12) { const e = Math.min(r * 0.5, 0.08); occlude(material, a - w / 2 + e, a + w / 2 - e, h - ht / 2 + e, h + ht / 2 - e, c - d / 2 + e, c + d / 2 - e); }
}
const cushion = (material, a, h, c, w, o = {}) => soft(material, a, h, c, w, w, 0.34, 0.16, { plump: [0, 0, 0.13], ...o });
function tube(material, p, q, r = 0.05, seg = 8) {
  const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).setPosition(A.add(B).multiplyScalar(0.5))); add(material, g);
}
function disc(r, h, seg) { const e = Math.min(0.02, h / 3); return new THREE.LatheGeometry([[0.001, -h / 2], [r - e, -h / 2], [r, -h / 2 + e], [r, h / 2 - e], [r - e, h / 2], [r * 0.7, h / 2], [r * 0.4, h / 2], [r * 0.15, h / 2], [0.001, h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), seg); }
function round(material, a, h0, h1, c, r0, r1 = r0, seg = 24) {
  add(material, placed(r0 === r1 && r0 >= 0.5 ? disc(r0, h1 - h0, seg) : new THREE.CylinderGeometry(r1, r0, h1 - h0, seg), a, (h0 + h1) / 2, c)); const r = Math.min(r0, r1) * 0.72; if (r > 0.25) occlude(material, a - r, a + r, h0 + 0.02, h1 - 0.02, c - r, c + r);
}
const turned = (material, a, h, c, profile, seg = 20) => add(material, placed(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), a, h, c));
const ball = (material, a, h, c, r, sy = 1) => add(material, placed(new THREE.SphereGeometry(r, 16, 10).scale(1, sy, 1), a, h, c));
const ring = (material, a, h, c, r, t, flat = true) => add(material, placed(new THREE.TorusGeometry(r, t, 8, 48), a, h, c, flat ? Math.PI / 2 : 0));
// Picture with its image fitted to the edges. lie: flat on the floor
const picture = (material, a, h, c, w, ht, lie = false, n = 6) => add(material, placed(new THREE.PlaneGeometry(w, ht, n, n), a, h, c, lie ? -Math.PI / 2 : 0), true);

// ---------- Reusable pieces ----------
function leafBlade(material, a, h, c, turn, len, wide, lean, droop) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, s = p.getX(i) * 2, k = Math.sin(Math.min(1, t * 1.02 + 0.03) * Math.PI) ** 0.75 * wide; const r = len * (Math.sin(lean) * t + droop * t * t * 0.5), y = len * (Math.cos(lean) * t - droop * t * t * 0.45); p.setXYZ(i, (s * k) / 2, y + Math.abs(s) * k * 0.12, r); }
  g.computeVertexNormals(); add(material, placed(g, a, h, c, 0, turn));
}
function plant(a, c, tall = 4.6, pot = 'pot', blocks = true) {
  turned(pot, a, 0, c, [[0.001, 0.02], [0.42, 0.02], [0.5, 0.2], [0.62, 1.15], [0.58, 1.2], [0.52, 1.1], [0.001, 1.08]]); round('soil', a, 1.02, 1.1, c, 0.52, 0.52, 16);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * 6.28 + rnd(), top = tall * (0.62 + rnd() * 0.3), lean = 0.14 + rnd() * 0.12; tube('leaf', [a, 1, c], [a + Math.sin(t) * lean * top, top, c + Math.cos(t) * lean * top], 0.035, 5);
    for (let k = 0; k < 7; k++) { const f = 0.45 + (k / 7) * 0.58; leafBlade('leaf', a + Math.sin(t) * lean * top * f, 1 + (top - 1) * f, c + Math.cos(t) * lean * top * f, t + k * 2.4 + rnd(), 0.85 + rnd() * 0.5, 0.42 + rnd() * 0.14, 0.7 + rnd() * 0.5, 0.35 + rnd() * 0.4); }
  }
  occlude('leaf', a - 0.4, a + 0.4, 0.1, 1.1, c - 0.4, c + 0.4); if (blocks) hit(a - 0.6, a + 0.6, 3, c - 0.6, c + 0.6);
}
function sprig(a, h, c, n = 9, size = 0.6) { for (let k = 0; k < n; k++) leafBlade('leaf', a, h, c, k * 2.4 + rnd(), size * (0.7 + rnd() * 0.5), size * 0.28, 0.2 + rnd() * 0.7, 0.5); }
function vase(a, h, c, s = 1, m = 'ceramic', green = true) { turned(m, a, h, c, [[0.001, 0], [0.16, 0], [0.24, 0.18], [0.22, 0.42], [0.1, 0.62], [0.13, 0.7]].map(([r, y]) => [r * s, y * s]), 16); if (green) sprig(a, h + 0.66 * s, c, 8, 0.75 * s); }
function books(a, h, c, n = 3) { for (let i = 0; i < n; i++) soft(['books', 'ivory', 'taupe'][i % 3], a + (rnd() - 0.5) * 0.05, h + 0.06 + i * 0.12, c, 0.8 - i * 0.06, 0.11, 0.56 - i * 0.04, 0.015); }
function drapes(a0, a1, o = {}) {
  const { left = 1.05, right = 1.05, top = 8.3, bottom = 0.06 } = o;
  const one = (from, to) => {
    const w = to - from, n = Math.max(8, Math.round(w * 16)), g = new THREE.PlaneGeometry(w, top - bottom, n, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * Math.round(w * 4) * 6.283) * 0.1);
    g.computeVertexNormals(); add('drape', placed(g, (from + to) / 2, (top + bottom) / 2, 0.22)); occlude('ivory', from, to, bottom, top, 0.18, 0.24);
  };
  if (left) one(a0 - left, a0 + 0.12); if (right) one(a1 - 0.12, a1 + right);
  tube('gold', [a0 - left - 0.12, top + 0.02, 0.22], [a1 + right + 0.12, top + 0.02, 0.22], 0.045);
}
function downlight(a, c, power = 17, h = 9.24) { round('gold', a, h - 0.03, h + 0.01, c, 0.2, 0.2, 20); round('led', a, h - 0.045, h - 0.02, c, 0.15, 0.15, 20); lamp(a, h - 0.1, c, power, -1, 0.12, 0.12); }
// False ceiling: a dropped border with hidden warm strips that wash the ceiling, and downlights in the border
function tray(part, x0, x1, y0, y1, b = 1.3, spots = 2, glow = 0.8) {
  at(part, 0, 0); const h = 9.25, t = 0.2;
  box('plasterboard', x0, x1, h, h + t, y0, y0 + b); box('plasterboard', x0, x1, h, h + t, y1 - b, y1); box('plasterboard', x0, x0 + b, h, h + t, y0 + b, y1 - b); box('plasterboard', x1 - b, x1, h, h + t, y0 + b, y1 - b);
  const X = (x0 + x1) / 2, Y = (y0 + y1) / 2, w = x1 - x0 - 2 * b, d = y1 - y0 - 2 * b, e = 0.32;
  for (const y of [y0 + b - e, y1 - b + e]) { box('led', x0 + b, x1 - b, h + t, h + t + 0.04, y - 0.05, y + 0.05); lamp(X, h + t + 0.1, y, glow * w, 1, w / 2, 0.05); }
  for (const x of [x0 + b - e, x1 - b + e]) { box('led', x - 0.05, x + 0.05, h + t, h + t + 0.04, y0 + b, y1 - b); lamp(x, h + t + 0.1, Y, glow * d, 1, 0.05, d / 2); }
  box('gold', x0 + b, x1 - b, h - 0.02, h + 0.03, y0 + b - 0.05, y0 + b); box('gold', x0 + b, x1 - b, h - 0.02, h + 0.03, y1 - b, y1 - b + 0.05); box('gold', x0 + b - 0.05, x0 + b, h - 0.02, h + 0.03, y0 + b, y1 - b); box('gold', x1 - b, x1 - b + 0.05, h - 0.02, h + 0.03, y0 + b, y1 - b);
  for (let i = 0; i < spots; i++) { const f = (i + 0.5) / spots; downlight(x0 + b * 0.5, y0 + (y1 - y0) * f); downlight(x1 - b * 0.5, y0 + (y1 - y0) * f); }
}
function chandelier(part, x, y, s = 1) {
  at(part, x, y); round('gold', 0, 9.9, 10, 0, 0.35);
  for (const [r, h] of [[1.25, 7.55], [0.85, 8.15], [0.48, 8.7]]) { ring('gold', 0, h + 0.05, 0, r * s, 0.05); ring('led', 0, h - 0.02, 0, r * s, 0.045); for (let k = 0; k < 3; k++) { const t = (k * 6.283) / 3 + r; tube('gold', [Math.cos(t) * r * s, h, Math.sin(t) * r * s], [0, 9.95, 0], 0.012, 4); } lamp(0, h - 0.12, 0, 24 * r * s, 0, r * s * 0.7, r * s * 0.7); }
}
function pendant(part, x, y, h = 5.4, power = 7) { at(part, x, y); tube('black', [0, h + 0.5, 0], [0, 10, 0], 0.012, 4); turned('gold', 0, h, 0, [[0.3, 0], [0.29, 0.22], [0.16, 0.42], [0.04, 0.52], [0.001, 0.52]], 20); ball('led', 0, h + 0.08, 0, 0.17); lamp(0, h - 0.14, 0, power, 0, 0.05, 0.05); }
function sconce(a, h = 5.9, power = 4.5) { soft('gold', a, h, 0.03, 0.22, 0.9, 0.05, 0.02); round('led', a, h - 0.42, h + 0.42, 0.24, 0.1, 0.1, 14); round('gold', a, h - 0.5, h - 0.42, 0.24, 0.12, 0.12, 14); round('gold', a, h + 0.42, h + 0.5, 0.24, 0.12, 0.12, 14); lamp(a, h, 0.5, power, 0, 0.05, 0.05); }
function art(material, a, h, w, ht) { soft('gold', a, h, 0.05, w + 0.14, ht + 0.14, 0.08, 0.02); picture(material, a, h, 0.1, w, ht); }
function reflect(a, h, c, w, ht, circle) { const [x, y] = plan(a, c); mirrors.push({ at: toWorld(x, y, ctx.z + h), turn: ctx.turn, w, h: ht, circle }); }
function mirror(a, h, w, ht, circle) { reflect(a, h, circle ? 0.075 : 0.09, w, ht, circle); if (circle) { ring('gold', a, h, 0.07, w / 2, 0.05, false); add('mirror', placed(new THREE.CircleGeometry(w / 2, 40), a, h, 0.07)); } else { soft('gold', a, h, 0.04, w + 0.1, ht + 0.1, 0.07, 0.02); picture('mirror', a, h, 0.085, w, ht); } }
function moulding(a0, a1, h0 = 0.9, h1 = 8.2) { const t = 0.09, d = 0.05; box('cream', a0, a1, h0, h0 + t, 0, d); box('cream', a0, a1, h1 - t, h1, 0, d); box('cream', a0, a0 + t, h0 + t, h1 - t, 0, d); box('cream', a1 - t, a1, h0 + t, h1 - t, 0, d); }
function slats(a0, a1, h0, h1, m = 'timber') { box('darkwood', a0, a1, h0, h1, 0, 0.03); const n = Math.round((a1 - a0) / 0.22); for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) * (a1 - a0)) / n; box(m, a - 0.065, a + 0.065, h0, h1, 0.03, 0.13); } }
function rug(a, c, w, d) { picture('rug', a, 0.035, c, w, d, true, 14); }

// Corner sofa. The return runs forward at the +a end
function sofa(w, back = 0) {
  const D = 3, corner = back > 0, n = Math.max(2, Math.round((w - 1.1 - (corner ? 2.6 : 0)) / 2.3)), a0 = -w / 2;
  soft('linen', 0, 0.62, D / 2, w, 0.66, D, 0.1); soft('linen', 0, 1.6, 0.35, w, 1.75, 0.7, 0.16); soft('linen', a0 + 0.32, 1.12, D / 2, 0.64, 1.45, D, 0.15);
  if (!corner) soft('linen', -a0 - 0.32, 1.12, D / 2, 0.64, 1.45, D, 0.15);
  const from = a0 + 0.66, to = corner ? w / 2 - 2.9 : w / 2 - 0.66, k = (to - from) / n;
  for (let i = 0; i < n; i++) { const a = from + (i + 0.5) * k; soft('linen', a, 1.18, 1.85, k - 0.03, 0.55, 2.25, 0.13, { plump: [0, 0.07, 0] }); soft('linen', a, 2.05, 0.95, k - 0.06, 1.3, 0.55, 0.2, { plump: [0, 0, 0.1], rx: -0.16 }); }
  cushion('taupe', from + 0.6, 2.05, 1.45, 1.25, { rx: -0.35, rz: 0.12 }); cushion('ivory', from + 1.35, 1.98, 1.6, 1.1, { rx: -0.42, rz: -0.1 }); cushion('ivory', to - 0.55, 2.05, 1.45, 1.2, { rx: -0.35, rz: -0.12 });
  if (corner) {
    const c = (D + back) / 2, e = w / 2; soft('linen', e - 1.45, 0.62, c, 2.9, 0.66, back - D, 0.1); soft('linen', e - 0.35, 1.6, back / 2, 0.7, 1.75, back, 0.16); soft('linen', e - 1.75, 1.18, (0.75 + back) / 2, 2.25, 0.55, back - 0.8, 0.13, { plump: [0, 0.07, 0] });
    soft('linen', e - 0.95, 2.05, (0.9 + back) / 2, 0.55, 1.3, back - 1.2, 0.2, { rz: 0.16 }); cushion('taupe', e - 1.35, 2.05, back - 1.2, 1.25, { ry: -1.45, rx: -0.3 }); cushion('linen', e - 1.45, 2, 1.7, 1.2, { ry: -0.8, rx: -0.3 });
    hit(e - 2.9, e, 2.5, D, back);
  }
  for (const a of [a0 + 0.3, w / 2 - 0.3]) for (const c of [0.3, D - 0.3]) tube('gold', [a, 0, c], [a, 0.32, c], 0.06);
  hit(-w / 2, w / 2, 2.5, 0, D);
}
function armchair() { soft('ivory', 0, 0.95, 1.3, 2.4, 0.6, 2.3, 0.16); soft('ivory', 0, 1.9, 0.4, 2.4, 1.9, 0.6, 0.25, { rx: -0.1 }); for (const s of [-1, 1]) soft('ivory', s * 1.02, 1.4, 1.35, 0.4, 1, 2.2, 0.18); soft('ivory', 0, 1.35, 1.45, 1.6, 0.4, 1.85, 0.14, { plump: [0, 0.07, 0] }); cushion('taupe', 0, 1.95, 0.95, 1.1, { rx: -0.25 }); for (const a of [-0.95, 0.95]) for (const c of [0.3, 2.3]) tube('gold', [a, 0, c], [a, 0.7, c], 0.045); hit(-1.25, 1.25, 2.5, 0, 2.5); }
function coffeeTable(w, d) { soft('marble', 0, 1.32, 0, w, 0.13, d, 0.05); for (const s of [-1, 1]) for (const t of [-1, 1]) tube('gold', [s * (w / 2 - 0.2), 0, t * (d / 2 - 0.2)], [s * (w / 2 - 0.2), 1.28, t * (d / 2 - 0.2)], 0.045); soft('timber', 0, 0.45, 0, w - 0.4, 0.08, d - 0.4, 0.03); books(0.1, 1.39, d / 2 - 0.65, 2); vase(-0.15, 1.39, -d / 2 + 0.7, 0.8); hit(-w / 2, w / 2, 1.4, -d / 2, d / 2); }
function tvWall(half = 4.15) {
  box('marble', -2.75, 2.75, 0, 9.2, 0, 0.08); slats(-half, -2.85, 0, 9.2); slats(2.85, half, 0, 9.2);
  for (const a of [-2.8, 2.8]) { box('led', a - 0.03, a + 0.03, 0.3, 9.1, 0, 0.05); lamp(a, 4.7, 0.3, 5, 0, 0, 0); }
  soft('black', 0, 4.35, 0.2, 4.7, 2.7, 0.16, 0.03); picture('screen', 0, 4.35, 0.285, 4.56, 2.56, false, 2);
  box('timber', -3.6, 3.6, 0.75, 1.65, 0, 1.35); box('marble', -3.65, 3.65, 1.65, 1.72, 0, 1.4); for (let i = 0; i < 4; i++) { box('cream', -3.55 + i * 1.78, -1.82 + i * 1.78, 0.8, 1.6, 1.35, 1.4); box('gold', -2.95 + i * 1.78, -2.45 + i * 1.78, 1.48, 1.53, 1.4, 1.45); }
  box('led', -3.4, 3.4, 0.7, 0.74, 0.5, 0.56); lamp(0, 0.62, 0.7, 4, -1, 3.2, 0.05); vase(-3.1, 1.72, 0.7, 1.1); books(2.7, 1.72, 0.7, 3); ball('gold', 3.25, 1.9, 0.7, 0.17); hit(-3.65, 3.65, 1.75, 0, 1.42);
}
function console_(w, d = 1, look = 'mirror') {
  box('marble', -w / 2, w / 2, 2.55, 2.65, 0, d); box('timber', -w / 2 + 0.05, w / 2 - 0.05, 2.05, 2.55, 0, d - 0.04); for (const s of [-1, 1]) { box('gold', (s * w) / 4 - 0.2, (s * w) / 4 + 0.2, 2.28, 2.33, d - 0.04, d + 0.02); for (const c of [0.1, d - 0.1]) tube('gold', [s * (w / 2 - 0.12), 0, c], [s * (w / 2 - 0.12), 2.05, c], 0.04); }
  vase(-w / 2 + 0.5, 2.65, d / 2, 1); books(w / 2 - 0.6, 2.65, d / 2, 2); look === 'mirror' ? mirror(0, 5.3, 2.3, 2.3, true) : art(look, 0, 5.3, Math.min(2.6, w - 0.3), 2); hit(-w / 2, w / 2, 2.7, 0, d);
}
// Bed with headboard wall, side tables and lamps. l includes the headboard
function bed(w, l, o = {}) {
  const { wall = w / 2 + 1.5, wood = false, lamps = true, high = 4.6, cover = 'linen', wallTop = 9.2 } = o, t = w / 2;
  if (wood) { slats(-wall, -t - 0.25, 0, wallTop); slats(t + 0.25, wall, 0, wallTop); box('timber', -t - 0.25, t + 0.25, 0, wallTop, 0, 0.07); for (const h of [5.6, 7.4]) box('gold', -t - 0.25, t + 0.25, h, h + 0.04, 0.07, 0.09); } else { box('beige', -wall, wall, 0, wallTop, 0, 0.05); for (const a of [-wall + 0.3, -t * 0.5, t * 0.5]) { const e = a < -t ? -t * 0.5 - 0.2 : a < 0 ? t * 0.5 - 0.2 : wall - 0.3; at0(0.05, () => moulding(a, e, high + 0.4, wallTop - 0.5)); } }
  const n = Math.round(w / 0.62), k = (w + 0.3) / n; for (let i = 0; i < n; i++) soft('linen', -(w + 0.3) / 2 + (i + 0.5) * k, (0.5 + high) / 2, 0.3, k - 0.015, high - 0.5, 0.36, 0.13);
  for (const s of [-1, 1]) { box('led', s * (t + 0.19) - 0.02, s * (t + 0.19) + 0.02, 0.8, high, 0.08, 0.12); lamp(s * (t + 0.24), high / 2 + 0.6, 0.35, 1.6, 0, 0, 0); }
  soft('timber', 0, 0.62, (l + 0.45) / 2, w + 0.06, 0.5, l - 0.45, 0.06); box('darkwood', -t + 0.4, t - 0.4, 0, 0.38, 0.9, l - 0.6);
  soft('ivory', 0, 1.32, (l + 0.45) / 2, w - 0.06, 0.92, l - 0.55, 0.2); soft(cover, 0, 1.42, l * 0.68, w + 0.14, 0.98, l * 0.64, 0.2, { plump: [0, 0.06, 0] }); soft('ivory', 0, 1.88, l * 0.38, w + 0.12, 0.16, 0.8, 0.07); soft('taupe', 0, 1.93, l * 0.86, w + 0.2, 0.14, 1.25, 0.06);
  for (const s of [-1, 1]) { soft('ivory', s * w * 0.24, 2.12, 1.12, w * 0.42, 1.2, 0.5, 0.2, { rx: -0.55, plump: [0, 0, 0.1] }); soft('linen', s * w * 0.23, 2.12, 1.62, w * 0.36, 1.05, 0.42, 0.18, { rx: -0.55, plump: [0, 0, 0.1] }); } cushion('taupe', 0, 2.15, 2.05, 1.15, { rx: -0.5 });
  hit(-t - 0.08, t + 0.08, 2.2, 0, l + 0.02);
  for (const s of [-1, 1]) { const a = s * (t + 0.72); soft('timber', a, 1.05, 0.68, 1.15, 1.4, 1.1, 0.05); for (const h of [0.72, 1.36]) { soft('cream', a, h, 1.25, 1.05, 0.58, 0.05, 0.02); box('gold', a - 0.2, a + 0.2, h + 0.16, h + 0.2, 1.27, 1.31); } if (lamps) { round('gold', a, 1.75, 1.8, 0.65, 0.22); tube('gold', [a, 1.8, 0.65], [a, 2.5, 0.65], 0.035); round('shade', a, 2.4, 3.05, 0.65, 0.42, 0.3, 28); lamp(a, 2.72, 0.65, 5.5, 0, 0.1, 0.1); } else vase(a, 1.75, 0.6, 0.75); hit(a - 0.6, a + 0.6, 1.9, 0, 1.3); }
}
const at0 = (c, f) => { const m = ctx, [x, y] = plan(0, c); ctx = { ...m, x, y, m: m.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, c)) }; f(); ctx = m; };
function wardrobe(w, d = 2, o = {}) {
  const { h = 8.6, n = Math.round(w / 1.45), glass = [] } = o, k = w / n; box('timber', -w / 2, w / 2, 0, h, 0, d - 0.06); box('darkwood', -w / 2, w / 2, 0, 0.3, d - 0.06, d - 0.03);
  for (let i = 0; i < n; i++) { const a = -w / 2 + i * k, m = glass.includes(i) ? 'mirror' : i % 2 ? 'timber' : 'cream'; if (m === 'mirror') { box('gold', a + 0.02, a + k - 0.02, 0.32, h - 0.03, d - 0.06, d - 0.02); at0(d - 0.015, () => { picture('mirror', a + k / 2, (h + 0.29) / 2, 0, k - 0.14, h - 0.45, false, 4); reflect(a + k / 2, (h + 0.29) / 2, 0.006, k - 0.14, h - 0.45); }); } else box(m, a + 0.02, a + k - 0.02, 0.32, h - 0.03, d - 0.06, d); const e = i % 2 ? a + 0.13 : a + k - 0.13; box('gold', e - 0.025, e + 0.025, 3, 4.6, d, d + 0.05); }
  hit(-w / 2, w / 2, h, 0, d + 0.02);
}
function diningChair(a, c, turn) { const t = turn, X = (u, v) => [a + u * Math.cos(t) + v * Math.sin(t), c - u * Math.sin(t) + v * Math.cos(t)]; const p = X(0, 0), b = X(0, -0.68); soft('linen', p[0], 1.5, p[1], 1.45, 0.28, 1.4, 0.1, { ry: t }); soft('linen', b[0], 2.3, b[1], 1.4, 1.35, 0.2, 0.09, { ry: t, rx: -0.08 }); for (const u of [-0.55, 0.55]) for (const v of [-0.55, 0.55]) { const q = X(u, v); tube('darkwood', [q[0], 0, q[1]], [q[0], 1.4, q[1]], 0.05, 6); } const r = 0.75; hit(a - r, a + r, 2.6, c - r, c + r); }
function desk(w, d = 1.65) { soft('timber', 0, 2.45, d / 2, w, 0.12, d, 0.03); box('cream', w / 2 - 1.3, w / 2 - 0.1, 1.55, 2.39, 0.1, d - 0.08); for (const h of [1.95]) box('gold', w / 2 - 0.9, w / 2 - 0.5, h, h + 0.04, d - 0.08, d - 0.03); for (const s of [-1, 1]) for (const c of [0.12, d - 0.12]) tube('black', [s * (w / 2 - 0.12), 0, c], [s * (w / 2 - 0.12), 2.4, c], 0.045); soft('steel', 0, 2.54, 0.95, 1.1, 0.05, 0.75, 0.02); soft('black', 0, 2.92, 0.5, 1.1, 0.72, 0.04, 0.015, { rx: -0.25 }); books(-w / 2 + 0.6, 2.51, 0.6, 3); round('gold', w / 2 - 0.45, 2.51, 2.56, 0.5, 0.2); tube('gold', [w / 2 - 0.45, 2.55, 0.5], [w / 2 - 0.45, 3.4, 0.5], 0.03); round('shade', w / 2 - 0.45, 3.3, 3.75, 0.5, 0.32, 0.22); lamp(w / 2 - 0.45, 3.5, 0.5, 3.5, 0, 0.1, 0.1); hit(-w / 2, w / 2, 2.6, 0, d); diningChair(-0.2, d + 0.35, Math.PI); }
function dresser(w, d = 1.35, o = {}) { box('timber', -w / 2, w / 2, 0.35, 2.5, 0, d - 0.05); box('marble', -w / 2 - 0.03, w / 2 + 0.03, 2.5, 2.58, 0, d + 0.02); for (const s of [-1, 1]) for (const h of [0.42, 1.45]) { box('cream', s > 0 ? 0.03 : -w / 2 + 0.05, s > 0 ? w / 2 - 0.05 : -0.03, h, h + 0.98, d - 0.05, d); box('gold', (s * w) / 4 - 0.25, (s * w) / 4 + 0.25, h + 0.8, h + 0.84, d, d + 0.05); } if (o.mirror !== false) mirror(0, 5, 2.4, 2.4, true); vase(-w / 2 + 0.45, 2.58, 0.6, 0.75); round('gold', w / 2 - 0.6, 2.58, 2.62, 0.65, 0.3); round('ceramic', w / 2 - 0.65, 2.62, 2.9, 0.6, 0.09, 0.07); round('gold', w / 2 - 0.45, 2.62, 2.82, 0.75, 0.07, 0.07); hit(-w / 2, w / 2, 2.6, 0, d + 0.05); }
// Fronts, worktop, splashback and wall units on an existing kitchen counter of depth D
function kitchenRun(a0, a1, D, o = {}) {
  const w = a1 - a0, n = Math.round(w / 1.75), k = w / n; box('granite', a0 - 0.02, a1 + 0.02, 2.8, 2.92, 0, D + 0.1); box('marble', a0, a1, 2.92, o.splash ?? 4.55, 0, 0.04);
  for (let i = 0; i < n; i++) { const a = a0 + i * k; if (i % 3 === 1) for (const [h, t] of [[0.35, 1.15], [1.18, 1.95], [1.98, 2.72]]) { box('timber', a + 0.02, a + k - 0.02, h, t, D, D + 0.06); box('gold', a + k * 0.25, a + k * 0.75, t - 0.14, t - 0.1, D + 0.06, D + 0.11); } else { box('timber', a + 0.02, a + k - 0.02, 0.35, 2.72, D, D + 0.06); box('gold', a + k * 0.25, a + k * 0.75, 2.55, 2.59, D + 0.06, D + 0.11); } }
  for (const [u0, u1] of o.uppers ?? []) { const m = Math.max(1, Math.round((u1 - u0) / 1.5)), j = (u1 - u0) / m; box('cream', u0, u1, 4.6, 7.6, 0, 1.1); for (let i = 0; i < m; i++) { box('cream', u0 + i * j + 0.02, u0 + (i + 1) * j - 0.02, 4.62, 7.58, 1.1, 1.16); box('gold', u0 + i * j + j * 0.3, u0 + i * j + j * 0.7, 4.66, 4.7, 1.16, 1.2); } box('led', u0 + 0.1, u1 - 0.1, 4.56, 4.6, 0.75, 0.82); lamp((u0 + u1) / 2, 4.48, 0.75, 3.4 * (u1 - u0), 0, (u1 - u0) / 2 - 0.1, 0.03); }
  if (o.hob !== undefined) { const a = o.hob; soft('black', a, 2.94, 1.25, 2.3, 0.05, 1.6, 0.02); for (const [u, v] of [[-0.65, 0.85], [0.65, 0.85], [-0.65, 1.7], [0.65, 1.7]]) { ring('steel', a + u, 2.99, v, 0.24, 0.025); ring('black', a + u, 3.02, v, 0.34, 0.02); } box('steel', a - 1.15, a + 1.15, 5, 5.18, 0, 1.55); box('steel', a - 0.5, a + 0.5, 5.18, 9.2, 0, 0.9); box('led', a - 0.6, a + 0.6, 4.97, 5, 0.7, 0.8); lamp(a, 4.9, 0.75, 5, -1, 0.5, 0.05); round('steel', a - 0.65, 3.03, 3.5, 0.85, 0.34, 0.36); }
  if (o.sink !== undefined) { const a = o.sink; box('steel', a - 1, a + 1, 2.92, 2.935, 0.55, 1.95); box('granite', a - 0.92, a + 0.92, 2.935, 2.94, 0.63, 1.87); tube('steel', [a, 2.92, 0.35], [a, 4, 0.35], 0.045); tube('steel', [a, 4, 0.35], [a, 4, 1], 0.045); tube('steel', [a, 4, 1], [a, 3.75, 1], 0.05); }
  for (const a of o.decor ?? []) vase(a, 2.92, 0.6, 0.8);
}
function fridge(a0, w = 2.9, d = 2.35) { const a = a0 + w / 2; soft('steel', a, 3.2, d / 2, w - 0.06, 6.3, d - 0.1, 0.05); for (const s of [-1, 1]) { soft('steel', a + (s * (w - 0.06)) / 4, 4.3, d, w / 2 - 0.06, 4, 0.12, 0.03); tube('black', [a + s * 0.12, 3, d + 0.13], [a + s * 0.12, 5.4, d + 0.13], 0.035); } soft('steel', a, 1.2, d, w - 0.1, 2.05, 0.12, 0.03); tube('black', [a - 1, 2.05, d + 0.13], [a + 1, 2.05, d + 0.13], 0.035); box('timber', a0, a0 + w, 6.45, 8.6, 0, d - 0.2); box('cream', a0 + 0.03, a0 + w - 0.03, 6.5, 8.55, d - 0.2, d - 0.14); hit(a0, a0 + w, 8, 0, d + 0.15); }
function ovenTower(a0, w = 2.25, d = 2.15) { const a = a0 + w / 2; box('timber', a0, a0 + w, 0, 8.6, 0, d); box('cream', a0 + 0.03, a0 + w - 0.03, 0.35, 1.75, d, d + 0.06); box('cream', a0 + 0.03, a0 + w - 0.03, 5.6, 8.55, d, d + 0.06); for (const [h, t] of [[1.85, 3.8], [3.95, 5.4]]) { soft('black', a, (h + t) / 2, d + 0.03, w - 0.2, t - h, 0.1, 0.03); picture('screen', a, (h + t) / 2 - 0.1, d + 0.085, w - 0.5, t - h - 0.65, false, 2); tube('steel', [a - 0.75, t - 0.25, d + 0.16], [a + 0.75, t - 0.25, d + 0.16], 0.035); } hit(a0, a0 + w, 8, 0, d + 0.1); }
function pantry(a0, w = 2.2, d = 2.15) { box('timber', a0, a0 + w, 0, 8.6, 0, d); for (const i of [0, 1]) { box('cream', a0 + (i * w) / 2 + 0.02, a0 + ((i + 1) * w) / 2 - 0.02, 0.35, 8.55, d, d + 0.06); const e = a0 + w / 2 + (i ? 0.12 : -0.12); box('gold', e - 0.025, e + 0.025, 3, 4.6, d + 0.06, d + 0.11); } hit(a0, a0 + w, 8, 0, d + 0.1); }
// Bathroom pieces
function toilet() { soft('ceramic', 0, 1.95, 0.33, 1.25, 1.35, 0.6, 0.1); soft('ceramic', 0, 2.66, 0.33, 1.32, 0.1, 0.66, 0.04); add('ceramic', placed(new THREE.CylinderGeometry(0.62, 0.4, 1.3, 28).scale(1, 1, 1.35), 0, 0.65, 1.3)); add('ceramic', placed(disc(0.66, 0.12, 28).scale(1, 1, 1.32), 0, 1.37, 1.3)); soft('ceramic', 0, 0.65, 0.5, 0.8, 1.25, 0.9, 0.15); occlude('ceramic', -0.4, 0.4, 0.05, 1.3, 0.6, 1.8); round('gold', 0, 2.71, 2.74, 0.33, 0.12); tube('gold', [-1.2, 2.2, 0.03], [-1.2, 2.2, 0.22], 0.03); tube('gold', [-1.2, 2.2, 0.22], [-0.78, 2.2, 0.22], 0.025); tube('ivory', [-1.14, 2.2, 0.22], [-0.82, 2.2, 0.22], 0.17, 18); hit(-0.7, 0.7, 2.7, 0, 2.2); }
function vanity(w = 2, d = 1.35) { box('timber', -w / 2, w / 2, 1, 2.45, 0, d - 0.05); for (const s of [-1, 1]) { box('timber', s > 0 ? 0.02 : -w / 2 + 0.03, s > 0 ? w / 2 - 0.03 : -0.02, 1.05, 2.4, d - 0.05, d); box('gold', s * 0.14 - 0.02, s * 0.14 + 0.02, 1.5, 2, d, d + 0.05); } box('marble', -w / 2 - 0.02, w / 2 + 0.02, 2.45, 2.55, 0, d + 0.03); turned('ceramic', 0, 2.55, d * 0.55, [[0.001, 0.06], [0.3, 0.08], [0.5, 0.36], [0.54, 0.4], [0.46, 0.4], [0.28, 0.14], [0.001, 0.12]], 28); tube('gold', [0, 2.55, 0.16], [0, 3.35, 0.16], 0.04); tube('gold', [0, 3.35, 0.16], [0, 3.28, 0.55], 0.04); mirror(0, 5, w - 0.1, 2.7); box('led', -w / 2 + 0.1, w / 2 - 0.1, 6.5, 6.56, 0.02, 0.08); lamp(0, 6.45, 0.35, 7, 0, w / 2 - 0.2, 0.02); round('gold', w / 2 - 0.2, 2.55, 2.95, 0.35, 0.09, 0.08); hit(-w / 2, w / 2, 2.6, 0, d + 0.05); }
function showerSet() { tube('gold', [0, 3.4, 0.08], [0, 7, 0.08], 0.04); tube('gold', [0, 7, 0.08], [0, 7, 1.1], 0.04); round('gold', 0, 6.88, 6.95, 1.1, 0.42, 0.42); soft('gold', 0, 3.5, 0.12, 0.8, 0.2, 0.2, 0.05); tube('gold', [0.6, 3.6, 0.12], [0.6, 5, 0.12], 0.03); soft('gold', 0.6, 5.05, 0.2, 0.2, 0.32, 0.12, 0.05); }
// Tile or panel lining on a wall face, cut around its openings [from, to, bottom, top]
function lining(material, part, facing, face, from, to, top, holes = [], t = 0.04) {
  const cut = [...holes].sort((p, q) => p[0] - q[0]); at(part, 0, 0);
  const put = (u0, u1, h0, h1) => { if (u1 - u0 < 0.01 || h1 - h0 < 0.01) return; const f0 = facing > 0 ? face : face - t, f1 = facing > 0 ? face + t : face; Math.abs(facing) === 1 ? box(material, f0, f1, h0, h1, u0, u1) : box(material, u0, u1, h0, h1, f0, f1); };
  let u = from; for (const [a, b, lo, hi] of cut) { put(u, a, 0, top); put(a, b, 0, lo); put(a, b, hi, top); u = b; } put(u, to, 0, top);
}
function floorFinish(material, part, x0, x1, y0, y1) { at(part, 0, 0); box(material, x0, x1, 0, 0.025, y0, y1); }
// Outdoor pieces
function outdoorChair() { soft('weave', 0, 0.95, 1.15, 2.1, 0.5, 2, 0.1); soft('weave', 0, 1.75, 0.22, 2.1, 1.5, 0.3, 0.1, { rx: -0.12 }); for (const s of [-1, 1]) soft('weave', s * 0.95, 1.35, 1.15, 0.24, 0.75, 2, 0.1); soft('ivory', 0, 1.35, 1.2, 1.6, 0.36, 1.7, 0.13, { plump: [0, 0.06, 0] }); soft('ivory', 0, 2, 0.55, 1.6, 1.1, 0.36, 0.15, { rx: -0.18, plump: [0, 0, 0.07] }); for (const a of [-0.9, 0.9]) for (const c of [0.3, 2]) tube('black', [a, 0, c], [a, 0.75, c], 0.05); hit(-1.1, 1.1, 2.4, 0, 2.2); }
function sideTable(r = 0.7) { round('stone', 0, 1.4, 1.5, 0, r, r, 32); round('black', 0, 0.05, 1.4, 0, 0.07, 0.07, 10); round('black', 0, 0, 0.05, 0, r * 0.6, r * 0.6, 24); vase(0, 1.5, 0, 0.6); hit(-r, r, 1.5, -r, r); }
function planter(w, tall = 1.5) { soft('pot', 0, 0.7, 0.5, w, 1.4, 1, 0.05); box('soil', -w / 2 + 0.1, w / 2 - 0.1, 1.36, 1.405, 0.1, 0.9); for (let a = -w / 2 + 0.35; a < w / 2 - 0.2; a += 0.55) sprig(a, 1.38, 0.5, 9, tall * (0.75 + rnd() * 0.4)); hit(-w / 2, w / 2, 2, 0, 1); }
function lantern(power = 4) { box('black', -0.28, 0.28, 0, 0.08, -0.28, 0.28); box('black', -0.28, 0.28, 1.3, 1.38, -0.28, 0.28); for (const s of [-1, 1]) for (const t of [-1, 1]) tube('black', [s * 0.24, 0.05, t * 0.24], [s * 0.24, 1.32, t * 0.24], 0.025, 5); round('led', 0, 0.08, 0.7, 0, 0.13, 0.13, 14); lamp(0, 0.95, 0, power, 0, 0.05, 0.05); hit(-0.3, 0.3, 1.4, -0.3, 0.3); }
function outdoorSofa(w) { soft('weave', 0, 0.8, 1.3, w, 0.6, 2.6, 0.1); soft('weave', 0, 1.5, 0.2, w, 1.7, 0.36, 0.1); for (const s of [-1, 1]) soft('weave', s * (w / 2 - 0.16), 1.3, 1.3, 0.32, 0.9, 2.6, 0.1); const n = Math.round(w / 2.4), k = (w - 0.7) / n; for (let i = 0; i < n; i++) { const a = -w / 2 + 0.35 + (i + 0.5) * k; soft('ivory', a, 1.3, 1.45, k - 0.04, 0.45, 2.1, 0.14, { plump: [0, 0.06, 0] }); soft('ivory', a, 2, 0.62, k - 0.06, 1.15, 0.42, 0.16, { rx: -0.18, plump: [0, 0, 0.08] }); } cushion('taupe', -w / 2 + 1, 2, 1, 1.15, { rx: -0.35 }); cushion('linen', w / 2 - 1, 2, 1, 1.15, { rx: -0.35 }); hit(-w / 2, w / 2, 2.4, 0, 2.6); }

// ---------- Rooms ----------
const G = 'ground', F = 'first', T = 'terrace', GC = 'firstSlab', FC = 'terraceSlab';
// Ceiling pieces belong to the slab above, so the cut-away floor views stay open. Their heights are measured from the room floor
function overhead(slab, f) { f(slab); }

function livingGround() {
  at(G, 42.2, 23.4, 0); rug(0, 0, 6.4, 8.4);
  at(G, 47.15, 24.2, -90); sofa(8.8, 6.6);
  at(G, 42, 22.7, 0); coffeeTable(1.8, 2.9);
  at(G, 37.45, 23.2, 90); tvWall();
  at(G, 47.5, 23.7, -90); drapes(-2, 2);
  at(G, 42.475, 29, 180); drapes(-2.025, 2.025);
  at(G, 40.6, 14.5, 0); moulding(-2.6, 0.9); art('artA', -0.85, 5, 2.4, 1.9); sconce(1.6);
  overhead(GC, (p) => { tray(p, 37.45, 47.5, 14.5, 29, 1.5, 3); chandelier(p, 42.1, 22.7, 0.95); });
}
function kitchenGround() {
  at(G, 36.95, 23.25, -90); kitchenRun(-5.75, 5.75, 2.55, { uppers: [[-5.75, -2.75], [-0.25, 2.9]], hob: -1.5, sink: 4.1, decor: [-5, 1.6] });
  at(G, 29, 25.2, 90); fridge(-3.7); ovenTower(-0.7);
  at(G, 29, 20, 90); art('artB', 0, 5.2, 2, 2.4);
  overhead(GC, (p) => tray(p, 29, 36.95, 14.5, 29, 1.2, 3));
}
function bedroomFront() {
  floorFinish('planks', G, 19.5, 28.5, 14.5, 24.5);
  at(G, 23.2, 19.05, 0); rug(1, 0, 6.6, 7);
  at(G, 19.5, 19.05, 90); bed(5, 6.5, { wall: 3.75 });
  at(G, 22.4, 24.5, 180); wardrobe(5.6, 1.65, { glass: [1] });
  at(G, 28.5, 20.2, -90); soft('black', 0, 4.6, 0.12, 3.6, 2.1, 0.14, 0.03); picture('screen', 0, 4.6, 0.2, 3.46, 1.96, false, 2);
  overhead(GC, (p) => tray(p, 19.5, 28.5, 14.5, 24.5, 1.2, 2));
}
function bath(part, x0, x1, y0, y1, holes) {
  floorFinish('bathFloor', part, x0, x1, y0, y1); const H = 7.9;
  lining('bathTile', part, 1, x0, y0, y1, H, holes.w); lining('bathTile', part, -1, x1, y0, y1, H, holes.e); lining('bathTile', part, 2, y0, x0, x1, H, holes.n); lining('bathTile', part, -2, y1, x0, x1, H, holes.s);
}
function screenGlass(x, y0, y1) { at(ctx.part, x, 0, 0); box('glass', -0.03, 0.03, 0.05, 6.8, y0, y1); box('gold', -0.04, 0.04, 6.8, 6.86, y0, y1); box('gold', -0.04, 0.04, 0.025, 0.08, y0, y1); hit(-0.05, 0.05, 6.8, y0, y1); }
function toiletFront() {
  bath(G, 19.5, 28.5, 25, 29, { s: [[20.2, 22.2, 3, 7.5]], n: [[26, 28.5, 0, 7.5]] });
  at(G, 23.75, 28.96, 180); toilet(); at(G, 26.5, 28.96, 180); vanity(2); at(G, 19.54, 27.2, 90); showerSet(); screenGlass(22.35, 26.9, 28.96);
  at(GC, 0, 0); for (const x of [20.9, 24, 26.8]) downlight(x, 26.8, 15, 9.95);
}
function toiletRear() {
  bath(G, 0.5, 10.5, 25, 29, { s: [[8.5, 10.5, 3, 7.5]], n: [[0.5, 4, 0, 7.5]] });
  at(G, 6.4, 28.96, 180); toilet(); at(G, 4, 28.96, 180); vanity(2.2); at(G, 10.46, 27.2, -90); showerSet(); screenGlass(7.75, 26.9, 28.96);
  at(GC, 0, 0); for (const x of [2.2, 5.4, 9.1]) downlight(x, 26.8, 15, 9.95);
}
function bedroomRear() {
  floorFinish('planks', G, 0.5, 13, 13, 14.5); floorFinish('planks', G, 0.5, 19, 14.5, 24.5); floorFinish('planks', G, 11, 19, 24.5, 29);
  at(G, 14.6, 21.6, 0); rug(0, 0, 8, 8.4);
  at(G, 19, 21.6, -90); bed(5.8, 6.9, { wall: 4.6, cover: 'ivory' });
  at(G, 15.5, 29, 180); drapes(-2, 2); desk(3.5);
  at(G, 7.45, 24.5, 180); wardrobe(5.9, 2, { glass: [1] });
  at(G, 7, 13, 0); dresser(3.4);
  at(G, 0.5, 20.9, 90); drapes(-2, 2); at(G, 0.95, 19.9, 90); armchair();
  overhead(GC, (p) => { tray(p, 0.5, 19, 14.5, 24.5, 1.4, 2); at(p, 0, 0); downlight(5, 13.7, 14, 9.95); downlight(15, 26.6, 16, 9.95); });
}
function studyRoom() {
  floorFinish('planks', G, 13.5, 24, 0.5, 9);
  at(G, 18.8, 5.2, 0); rug(-0.4, 0.2, 6.4, 5.4);
  at(G, 13.8, 5.1, 90); sofa(6); at(G, 18.5, 5.6, 0); sideTable(0.8);
  at(G, 18.75, 0.5, 0); drapes(-2.05, 2.05); desk(3.5);
  at(G, 24, 5, -90); box('timber', -2.4, 2.4, 0, 7.6, 0, 0.06); for (const a of [-2.4, -0.83, 0.77, 2.34]) box('timber', a, a + 0.06, 0, 7.6, 0.06, 1.05); for (let i = 0; i < 6; i++) { box('timber', -2.34, 2.34, 0.1 + i * 1.48, 0.17 + i * 1.48, 0.06, 1.05); if (i < 5) for (let j = 0; j < 3; j++) { const a = -1.58 + j * 1.58, h = 0.17 + i * 1.48; if ((i + j) % 3 === 0) vase(a, h, 0.55, 0.7, 'ceramic', false); else for (let b = 0; b < 6; b++) soft(['books', 'ivory', 'taupe', 'darkwood'][(b + i + j) % 4], a - 0.55 + b * 0.15, h + 0.45 + (b % 3) * 0.04, 0.55, 0.12, 0.88 + (b % 3) * 0.08, 0.62, 0.015); } } hit(-2.4, 2.4, 7.6, 0, 1.07);
  at(G, 13.5, 11.3, 90); art('artA', 0, 5.2, 2.6, 2);
  overhead(GC, (p) => { tray(p, 13.5, 24, 0.5, 14, 1.3, 3); });
}
function passages() {
  at(G, 28.3, 9, 0); console_(3.2); at(G, 28.3, 14, 180); art('artB', 0, 5.2, 2.2, 2.2); sconce(-2.4); sconce(2.4);
  at(GC, 0, 0); for (const x of [26, 29.5, 33]) downlight(x, 11.5, 17, 9.95);
  at(F, 17.1, 20.5, 180); console_(2.9, 0.9, 'artA'); at(F, 11, 21.4, 90); art('artB', 0, 5.2, 1.8, 2.2); at(F, 19.25, 18.9, -90); sconce(0);
  at(FC, 0, 0); for (const [x, y] of [[13, 16.2], [17, 16.2], [13, 19.6], [17, 19], [13, 23]]) downlight(x, y, 15, 9.95);
}
function stairLights() {
  for (const part of [G, F]) {
    const n = 10.5 / 20, r = 7.5 / 9; at(part, 0, 0);
    for (let i = 0; i < 9; i++) { const h = n * (i + 1), x = 35.5 - r * i; box('led', x, x + 0.02, h - 0.1, h - 0.06, 4.8, 8.3); if (i % 2 === 0) lamp(x + 0.12, h - 0.16, 6.5, 1.1, 0, 0, 1.6); const h2 = n * (11 + i), x2 = 28 + r * i; box('led', x2 - 0.02, x2, h2 - 0.1, h2 - 0.06, 0.8, 4.2); if (i % 2 === 0) lamp(x2 - 0.12, h2 - 0.16, 2.5, 1.1, 0, 0, 1.6); }
    at(part, 24.5, 2.6, 90, 5.25); sconce(0, 5.6, 7); at(part, 24.5, 6.6, 90, 5.25); if (part === G) sconce(0, 3.4, 7); else sconce(0, 5.6, 7);
  }
}
function livingFirst() {
  at(F, 38.6, 23, 0); rug(0, 0, 6.6, 8.6);
  at(F, 43, 24.2, -90); sofa(8.8, 6.4);
  at(F, 37.8, 22.5, 0); coffeeTable(1.8, 3);
  at(F, 33.5, 23.75, 90); tvWall(); at(F, 40.5, 29, 180); drapes(-3, 3);
  at(F, 47.5, 22, -90); drapes(-3.05, 3.05, { left: 0.95, right: 1.05, top: 8.4 });
  at(F, 47.5, 16.15, -90); console_(2.7);
  at(F, 47, 11.4, -90); armchair(); at(F, 45.4, 27.3, 0); plant(0, 0, 5); at(F, 43.9, 10.7, 0); plant(0, 0, 4.2); at(F, 44.6, 9, 0); moulding(-1.9, 2.7); sconce(-1.2);
  at(F, 33.5, 17, 90); at(F, 36.3, 9, 0); art('artA', 0, 5.3, 1.3, 1.9);
  overhead(FC, (p) => { tray(p, 33.5, 47.5, 9, 29, 1.7, 4); chandelier(p, 38.6, 22.6, 1.25); });
}
function kitchenFirst() {
  at(F, 33, 24, -90); kitchenRun(-5, 5, 2.5, { uppers: [[-5, -2.25], [0.25, 5]], hob: -1, decor: [-4.3, 1.4] });
  at(F, 27.7, 29, 180); kitchenRun(-2.78, 2.8, 2.5, { splash: 2.98, sink: 0.7, decor: [-1.6] });
  at(F, 19.75, 25.5, 90); fridge(-3.3); ovenTower(-0.35); pantry(1.95);
  at(F, 26, 21.7, 0); round('marble', 0, 2.4, 2.52, 0, 1.6, 1.6, 48); round('gold', 0, 0.08, 2.4, 0, 0.14, 0.14, 16); round('gold', 0, 0, 0.08, 0, 0.8, 0.75, 32); vase(0, 2.52, 0, 0.8); hit(-1.4, 1.4, 2.5, -1.4, 1.4); for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2; diningChair(Math.sin(t) * 1.75, Math.cos(t) * 1.75, t + Math.PI); }
  overhead(FC, (p) => { tray(p, 19.75, 33, 15, 29, 1.2, 3); pendant(p, 26, 21.7, 6.4, 16); });
}
function pujaRoom() {
  at(F, 24.5, 11.55, 90); box('stone', -2.3, 2.5, 1.5, 9.1, 0, 0.06); box('marble', -2.9, 2.5, 1.5, 1.58, 0, 2.05);
  for (let i = 0; i < 3; i++) { box('timber', -2.35 + i * 1.6, -0.82 + i * 1.6, 0.2, 1.4, 2, 2.05); round('gold', -1.58 + i * 1.6, 0.78, 0.86, 2.09, 0.05, 0.05, 10); }
  // Mandir
  box('timber', -1.5, 1.5, 1.58, 1.95, 0.1, 1.75); box('timber', -1.3, 1.3, 1.95, 2.2, 0.15, 1.45); box('gold', -1.52, 1.52, 1.93, 1.97, 0.1, 1.78);
  for (const s of [-1, 1]) for (const c of [0.35, 1.6]) turned('timber', s * 1.35, 1.95, c, [[0.13, 0], [0.13, 0.15], [0.07, 0.25], [0.1, 0.8], [0.065, 1.6], [0.07, 2.7], [0.13, 2.85], [0.13, 3]], 14);
  box('timber', -1.6, 1.6, 4.95, 5.2, 0.05, 1.85); box('gold', -1.62, 1.62, 5.05, 5.1, 0.05, 1.87); for (const [w, h] of [[1.3, 5.2], [1, 5.45], [0.7, 5.7]]) box('timber', -w, w, h, h + 0.25, 0.95 - w * 0.65, 0.95 + w * 0.65);
  turned('timber', 0, 5.95, 0.95, [[0.5, 0], [0.55, 0.2], [0.45, 0.6], [0.24, 0.95], [0.08, 1.12], [0.001, 1.15]], 24); turned('gold', 0, 7.08, 0.95, [[0.001, 0], [0.1, 0.02], [0.13, 0.12], [0.05, 0.22], [0.07, 0.28], [0.001, 0.48]], 16);
  round('gold', 0, 3.55, 3.56, 0.2, 0.01, 0.01, 4); at0(0.12, () => add('om', placed(new THREE.CircleGeometry(0.85, 40), 0, 3.6, 0), true)); at0(0.1, () => ring('gold', 0, 3.6, 0.02, 0.87, 0.05, false));
  // Place for idols, with lamps, bell and kalash
  soft('gold', 0, 2.3, 0.85, 1.1, 0.2, 0.7, 0.05); for (const s of [-1, 1]) { turned('gold', s * 0.85, 2.2, 1.1, [[0.18, 0], [0.16, 0.04], [0.04, 0.1], [0.05, 0.6], [0.18, 0.68], [0.2, 0.75], [0.001, 0.7]], 18); ball('led', s * 0.85, 3, 1.1, 0.05, 1.8); lamp(s * 0.85, 3.05, 1.2, 1.4, 0, 0, 0); }
  turned('gold', 0, 2.4, 0.85, [[0.001, 0], [0.14, 0], [0.2, 0.14], [0.12, 0.3], [0.15, 0.36], [0.001, 0.36]], 18); sprig(0, 2.72, 0.85, 6, 0.32); tube('gold', [0, 4.95, 1.65], [0, 4.6, 1.65], 0.012, 4); turned('gold', 0, 4.3, 1.65, [[0.16, 0], [0.13, 0.12], [0.1, 0.26], [0.001, 0.32]], 16);
  for (const s of [-1, 1]) { at0(0.16, () => picture('jaali', s * 1.98 + (s > 0 ? 0 : 0.02), 4.6, 0, 0.72, 5.6)); box('led', s * 1.6 - 0.02, s * 1.6 + 0.02, 1.7, 7.4, 0.06, 0.1); lamp(s * 1.75, 4.4, 0.32, 3, 0, 0, 0); } box('led', -1.3, 1.3, 4.9, 4.94, 0.3, 0.36); lamp(0, 4.8, 0.6, 5, -1, 1.1, 0.05);
  hit(-2.4, 2.55, 4, 0, 2.06);
  at(F, 28.4, 11.75, 0); rug(0, 0, 2.6, 3.4); at(F, 29, 9, 0); sconce(0, 5.8, 4); at(F, 29, 14.5, 180); sconce(0, 5.8, 4);
  overhead(FC, (p) => tray(p, 24.5, 33, 9, 14.5, 0.9, 2));
}
function bedroomNorth() {
  floorFinish('planks', F, 13.5, 24, 0.5, 13.5);
  at(F, 19.4, 6.6, 0); rug(-0.4, 0, 7.4, 7.4);
  at(F, 24, 6.6, -90); bed(5.2, 6.7, { wall: 4 });
  at(F, 21.15, 13.5, 180); wardrobe(5.5, 2, { glass: [2] });
  at(F, 18.775, 0.5, 0); drapes(-2.02, 2.02); desk(3.5, 1.5);
  at(F, 13.5, 6.825, 90); drapes(-2.02, 2.02);
  at(F, 13.5, 2.5, 90); art('artB', 0, 5.2, 1.7, 2.1);
  overhead(FC, (p) => tray(p, 13.5, 24, 0.5, 13.5, 1.3, 2));
}
function masterBedroom() {
  floorFinish('planks', F, 0.5, 10.5, 13, 29);
  at(F, 5.4, 22, 0); rug(0, 0, 8.2, 8.6);
  at(F, 10.5, 22, -90); bed(6, 7, { wood: true, wall: 4.3, lamps: false, high: 4.9 });
  at(F, 2.3, 29, 180); wardrobe(2.9, 1.9, { n: 2, glass: [0] }); at(F, 9.05, 29, 180); wardrobe(2.7, 1.9, { n: 2 });
  at(F, 5.72, 29, 180); dresser(3.7, 1.35, { mirror: false }); soft('ivory', 0, 1.2, 1.95, 1.5, 0.5, 1.1, 0.2); for (const s of [-1, 1]) for (const c of [1.55, 2.35]) tube('gold', [s * 0.55, 0, c], [s * 0.55, 1, c], 0.035); hit(-0.75, 0.75, 1.4, 1.3, 2.5);
  at(F, 6.375, 13, 0); drapes(-2.03, 2.03); at(F, 0.5, 23.85, 90); drapes(-2.05, 2.05, { right: 0, left: 1 });
  at(F, 5.1, 13, 0); soft('ivory', 0, 1.15, 0.95, 3.1, 0.55, 1.3, 0.2); box('timber', -1.45, 1.45, 0.25, 0.87, 0.4, 1.5); cushion('taupe', -0.95, 1.9, 0.75, 1.05, { rx: -0.3 }); cushion('linen', 0.95, 1.9, 0.75, 1.05, { rx: -0.3 }); hit(-1.55, 1.55, 1.5, 0.3, 1.65);
  overhead(FC, (p) => { tray(p, 0.5, 10.5, 13, 29, 1.3, 3); pendant(p, 9.8, 18.28, 4.6); pendant(p, 9.8, 25.72, 4.6); });
}
function bathFirst() {
  bath(F, 15.25, 19.25, 21, 29, { w: [[21, 23.4, 0, 10]], s: [[15.25, 17.3, 3, 7.5]] });
  at(F, 19.21, 22.15, -90); vanity(2, 1.3); at(F, 19.21, 24.75, -90); toilet(); at(F, 19.21, 27.7, -90); showerSet();
  at(F, 0, 26.3, 0); box('glass', 15.29, 17.2, 0.05, 6.8, -0.03, 0.03); box('gold', 15.29, 17.2, 6.8, 6.86, -0.04, 0.04); box('gold', 15.29, 17.2, 0.025, 0.08, -0.04, 0.04); hit(15.29, 17.2, 6.8, -0.05, 0.05);
  bath(F, 11, 14.75, 24.95, 29, { n: [[12.6, 14.75, 0, 7.5]], s: [[12.8, 14.75, 3, 7.5]] });
  at(F, 12.1, 28.96, 180); toilet(); at(F, 11.04, 25.95, 90); vanity(1.3, 0.95);
  at(FC, 0, 0); for (const [x, y] of [[17.2, 22.5], [17.2, 25], [17.2, 27.8], [13, 27]]) downlight(x, y, 14, 9.95);
}
function outdoors() {
  at(F, 45.6, 8.3, 180); outdoorChair(); at(F, 43.1, 7.4, 0); sideTable(0.6);
  at(F, 49.7, 28.8, 180); outdoorChair(); at(F, 49.6, 15, 0); planter(2.6); at(F, 50.9, 25.6, 0); sideTable(0.5); at(F, 48, 17.7, 90); sconce(0, 6.2, 6); at(F, 48, 26.6, 90); sconce(0, 6.2, 6);
  at(F, -0.35, 26, -90); outdoorChair(); at(F, -1.4, 23.7, 0); sideTable(0.55); at(F, -1.6, 28.1, 0); planter(2.8); at(F, 0, 20.3, -90); sconce(0, 6.2, 6);
  at(T, 47, 6.4, -90); outdoorSofa(6.6); at(T, 42.6, 6.4, 0); soft('stone', 0, 1.3, 0, 1.9, 0.14, 3, 0.05); box('black', -0.6, 0.6, 0, 1.23, -1, 1); vase(0, 1.37, -0.6, 0.8); hit(-0.95, 0.95, 1.4, -1.5, 1.5);
  at(T, 42.6, 11.6, 180); outdoorChair(); at(T, 46.6, 11.2, 0); plant(0, 0, 4.6);
  at('roof', 0, 0); for (const [x, y] of [[38.5, 3.2], [38.5, 9.5], [44, 3.2], [44, 9.5]]) downlight(x, y, 26, 11.55);
  at(T, 30, 28.9, 180); planter(6); at(T, 16, 28.9, 180); planter(6); at(T, 0.65, 21, 90); planter(5);
  at(T, 21.5, 24.5, 180); outdoorChair(); at(T, 25.5, 24.5, 180); outdoorChair(); at(T, 23.5, 23.6, 0); sideTable(0.7);
  for (const [x, y] of [[34, 27.4], [12, 27.4], [2.3, 17.5], [19, 23.6]]) { at(T, x, y); lantern(7); }
}

// ---------- Rooftop equipment ----------
const pipe = (material, points, r = 0.07) => { for (let i = 0; i + 1 < points.length; i++) tube(material, points[i], points[i + 1], r, 10); for (const p of points.slice(1, -1)) ball(material, ...p, r * 1.35); };
// Evacuated tube collector with its insulated tank along the top. Faces south; the tank lies on the local a axis
function solarHeater() {
  const len = 6.9, r = 0.78, h = 4.05, top = [h - 0.25, 0.5], foot = [0.62, 5.05], N = 25;
  const lathe = (m, a, profile, seg = 40) => add(m, placed(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg), a, h, 0, 0, 0, -Math.PI / 2));
  lathe('tankWhite', 0, [[r, -len / 2 + 0.16], [r, -1.2], [r, 0], [r, 1.2], [r, len / 2 - 0.16]]);
  for (const s of [-1, 1]) { lathe('galv', (s * len) / 2, s > 0 ? [[r + 0.02, -0.2], [r + 0.02, -0.03], [r - 0.06, 0.03], [r * 0.5, 0.06], [0.001, 0.07]] : [[0.001, -0.07], [r * 0.5, -0.06], [r - 0.06, -0.03], [r + 0.02, 0.03], [r + 0.02, 0.2]]); lathe('galv', s * 1.75, [[r + 0.015, -0.05], [r + 0.015, 0.05]]); }
  occlude('tankWhite', -len / 2, len / 2, h - 0.55, h + 0.55, -0.55, 0.55);
  for (let i = 0; i < N; i++) { const a = -3 + (i * 6) / (N - 1); tube('tubeGlass', [a, ...top], [a, ...foot], 0.095, 14); tube('black', [a, top[0], top[1]], [a, top[0] - 0.12, top[1] + 0.17], 0.12, 12); tube('steel', [a, foot[0] + 0.14, foot[1] - 0.2], [a, foot[0] - 0.03, foot[1] + 0.045], 0.1, 12); }
  // Frame: sloping side rails, legs under the tank, cross bars and braces, on concrete feet
  const S = 3.3, bar = (p, q, t = 0.075) => tube('galv', p, q, t, 6), at0 = (t, d) => [top[0] + (foot[0] - top[0]) * t - d * 0.82, top[1] + (foot[1] - top[1]) * t - d * 0.57];
  soft('galv', 0, foot[0] - 0.1, foot[1] + 0.05, 6.75, 0.14, 0.3, 0.02, { rx: 0.6 });
  for (const t of [0.33, 0.68]) bar([-S, ...at0(t, 0.17)], [S, ...at0(t, 0.17)], 0.05);
  for (const s of [-1, 1]) {
    const a = s * S; bar([a, ...at0(-0.02, 0.2)], [a, 0.35, foot[1] + 0.05]); bar([a, 0.22, -0.55], [a, h - 0.6, -0.35]); bar([a, 0.22, 0.95], [a, ...at0(0.06, 0.2)]); bar([a, 0.35, -0.55], [a, 0.35, foot[1] + 0.05], 0.06); bar([a, 0.4, -0.5], [a, 2.55, 1.05], 0.05); bar([a, 0.35, 2.9], [a, ...at0(0.5, 0.2)], 0.05);
    bar([a, h - 0.72, -0.5], [a, h - 0.72, 0.6], 0.07); for (const c of [-0.55, 0.95, foot[1] + 0.05]) box('rcc', a - 0.3, a + 0.3, 0, 0.26, c - 0.3, c + 0.3);
  }
  bar([-S, 0.4, -0.55], [S, h - 0.75, -0.38], 0.045); bar([S, 0.4, -0.55], [-S, h - 0.75, -0.38], 0.045); bar([-S, h - 0.72, -0.42], [S, h - 0.72, -0.42], 0.06);
  tube('pvc', [2.4, h + 0.7, 0], [2.4, h + 1.75, 0], 0.05); round('galv', -2.3, h + r - 0.03, h + r + 0.12, 0, 0.16, 0.16, 16);
  hit(-S - 0.15, S + 0.15, h + 0.8, -0.95, foot[1] + 0.35);
}
// 2000 litre tank: 4 ft 6 in across, 5 ft 2 in to the lid. Ribbed wall, stepped shoulder with four lugs, screw lid
function waterTank() {
  const R = 2.22, wall = [[0.001, 0.01], [R - 0.12, 0.01], [R - 0.03, 0.06], [R, 0.16]];
  for (const [a, b] of [[0.32, 0.86], [0.98, 1.5], [1.62, 2.12], [2.24, 2.74], [2.86, 3.86]]) wall.push([R - 0.075, a - 0.05], [R - 0.06, a], [R, a + 0.05], [R + 0.012, (a + b) / 2], [R, b - 0.05], [R - 0.06, b]);
  wall.push([R - 0.02, 3.98], [R, 4.06], [R - 0.02, 4.16], [R - 0.16, 4.28], [R - 0.6, 4.5], [R - 1.05, 4.68], [0.98, 4.74], [0.95, 4.86], [0.001, 4.87]);
  turned('tankWhite', 0, 0, 0, wall, 72);
  turned('tankWhite', 0, 4.8, 0, [[0.9, 0], [0.92, 0.04], [0.92, 0.26], [0.87, 0.31], [0.55, 0.35], [0.3, 0.38], [0.001, 0.38]], 48); for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283; tube('tankWhite', [Math.sin(t) * 0.92, 4.85, Math.cos(t) * 0.92], [Math.sin(t) * 0.92, 5.05, Math.cos(t) * 0.92], 0.035, 6); }
  for (let i = 0; i < 4; i++) { const t = Math.PI / 4 + (i * Math.PI) / 2, d = R - 0.42; soft('tankWhite', Math.sin(t) * d, 4.45, Math.cos(t) * d, 0.75, 0.75, 0.6, 0.12, { ry: t }); }
  // Capacity mark, towards the front of the house and towards the south
  for (const t of [Math.PI / 2, 0]) add('tankLabel', placed(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.84, 16, 1, true, t - 0.42, 0.84), 0, 3.36, 0), true);
  occlude('tankWhite', -1.5, 1.5, 0.05, 4.4, -1.5, 1.5); hit(-1.95, 1.95, 5, -1.95, 1.95);
}
function rooftop() {
  const { x, y, height } = ROOF.tank, base = ROOF.tower + height, floor = ROOF.tower, W = 23.8, edge = x - 2.85;
  at('roof', x, y, 0, base); waterTank();
  // On the front roof, with room to walk round it. The 1.5 ft in front of the tubes also keeps them out of the parapet's shade
  const hx = 42.8, hy = 4.5, front = ROOF.sitting, end = hx - 3.4;
  at('roof', hx, hy, 0, front); solarHeater();
  // Pipes, in plan positions. They pass through the overhang of the tower roof and run down its rear wall, out of sight from the front
  at('roof', 0, 0, 0);
  pipe('pvc', [[W, floor - 0.95, y - 1], [W, floor + 0.13, y - 1], [edge, floor + 0.13, y - 1], [edge, base + 4.12, y - 1], [x - 1.85, base + 4.12, y - 1]], 0.06);
  pipe('pvc', [[W, floor - 0.95, y], [W, floor + 0.13, y], [edge, floor + 0.13, y], [edge, base + 0.42, y], [x - 2.1, base + 0.42, y]], 0.085);
  pipe('pvc', [[x - 1.85, base + 4.02, y + 1], [edge, base + 4.02, y + 1], [edge, floor + 0.3, y + 1], [edge - 0.45, floor + 0.16, y + 1]], 0.075);
  // Heater: cold feed from the tank outlet and insulated hot return. Both follow the north edge of the tower roof, clear of the
  // stairs, and drop through its overhang to the front roof
  pipe('pvc', [[24.6, floor + 0.13, y], [24.6, floor + 0.36, y], [24.6, floor + 0.36, -1], [36.65, floor + 0.36, -1], [36.65, floor + 0.36, 0.22], [36.65, front + 0.2, 0.22], [36.65, front + 0.2, hy], [38.95, front + 0.2, hy], [38.95, front + 3.65, hy], [end, front + 3.65, hy]], 0.085);
  pipe('lagging', [[end, front + 4.4, hy], [38.6, front + 4.4, hy], [38.6, front + 4.4, hy - 0.4], [38.6, front + 0.24, hy - 0.4], [37, front + 0.24, hy - 0.4], [37, front + 0.24, 0.22], [37, floor + 0.36, 0.22], [37, floor + 0.36, -1.3], [W, floor + 0.36, -1.3], [W, floor + 0.36, y - 2], [W, floor - 0.95, y - 2]], 0.11);
  for (const [dy, h] of [[0, base + 0.42], [-1, base + 4.12], [1, base + 4.02]]) { const q = dy ? x - 1.98 : x - 2.2; tube('black', [q - 0.06, h, y + dy], [q + 0.06, h, y + dy], 0.15, 16); }
  tube('gold', [edge, floor + 1.05, y], [edge, floor + 1.4, y], 0.12, 10); tube('valve', [edge - 0.02, floor + 1.22, y - 0.05], [edge - 0.24, floor + 1.22, y - 0.05], 0.03, 6); soft('valve', edge - 0.26, floor + 1.22, y + 0.12, 0.05, 0.09, 0.5, 0.02);
  at(T, 0, 0, 0);
  pipe('pvc', [[W, 0, y - 1], [W, floor - 0.9, y - 1]], 0.06);
  pipe('pvc', [[W, 0, y], [W, floor - 0.9, y]], 0.085);
  pipe('lagging', [[W, 0, y - 2], [W, floor - 0.9, y - 2]], 0.11);
  for (const h of [2.5, 6, 9.5, 13]) for (const d of [-2, -1, 0]) box('galv', 23.7, 24, h, h + 0.08, y + d - 0.13, y + d + 0.13);
}

export function buildInterior() {
  solids = []; meshes = new Map(); lights = []; occluders = []; mirrors = []; seed = 4711;
  for (const f of [livingGround, kitchenGround, bedroomFront, toiletFront, toiletRear, bedroomRear, studyRoom, passages, stairLights, livingFirst, kitchenFirst, pujaRoom, bedroomNorth, masterBedroom, bathFirst, outdoors, rooftop]) f();
  const pieces = [...meshes].map(([k, g]) => { const [part, material] = k.split('|'); const list = g.map((q) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', q.attributes.position); t.setAttribute('normal', q.attributes.normal); t.setAttribute('uv', q.attributes.uv); t.setIndex(q.index); return t; }); return { key: k, part, material, geometry: mergeGeometries(list) }; });
  return { solids, pieces, lights, occluders, mirrors };
}
