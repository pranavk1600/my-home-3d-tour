// Plant shapes. Each one is built once and drawn many times with instancing. Sizes in feet, standing on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Clumps of leaf cards inside a set of balls [x, y, z, radius]. Normals point out of the crown, which lights it as one soft mass
export function foliage(seed, balls, cards, size, squash = 0.85) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [], total = balls.reduce((s, b) => s + b[3] ** 2, 0), lo = Math.min(...balls.map((b) => b[1] - b[3])), hi = Math.max(...balls.map((b) => b[1] + b[3]));
  const d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), mid = new THREE.Vector3(0, (lo + hi) / 2 - (hi - lo) * 0.15, 0);
  for (const [x, y, z, R] of balls) for (let i = 0; i < Math.max(3, Math.round((cards * R * R) / total)); i++) {
    d.set(r() - 0.5, r() - 0.42, r() - 0.5).normalize(); const depth = 0.5 + 0.5 * Math.sqrt(r()); c.set(x + d.x * R * depth, y + d.y * R * depth * squash, z + d.z * R * depth);
    n.set(d.x + (r() - 0.5) * 1.1, d.y + (r() - 0.5) * 1.1, d.z + (r() - 0.5) * 1.1).normalize(); a.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); b.crossVectors(n, a);
    const s = size * (0.75 + r() * 0.5), shade = (0.5 + 0.5 * depth) * (0.66 + 0.4 * ((c.y - lo) / (hi - lo))) * (0.9 + r() * 0.2), o = pos.length / 3; n.copy(c).sub(mid).normalize().multiplyScalar(0.7).add(d.multiplyScalar(0.6)); n.y += 0.25; n.normalize();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c.x + (a.x * u + b.x * v) * s, c.y + (a.y * u + b.y * v) * s, c.z + (a.z * u + b.z * v) * s); nor.push(n.x, n.y, n.z); uv.push((u + 1) / 2, (v + 1) / 2); col.push(shade, shade, shade); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return make(pos, nor, uv, idx, col);
}
function make(pos, nor, uv, idx, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export function limb(p, q, r0, r1, seg = 7) {
  const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), seg, 1, true);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
}
// Flower cards on the outer surface of the balls
function blooms(seed, balls, count, size) {
  const r = rng(seed), pos = [], nor = [], uv = [], idx = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < count; i++) { const [x, y, z, R] = balls[i % balls.length]; n.set(r() - 0.5, r() * 0.75 - 0.12, r() - 0.5).normalize(); const o = pos.length / 3, c = [x + n.x * R * 1.03, y + n.y * R * 0.92, z + n.z * R * 1.03], s = size * (0.7 + r() * 0.6); n.y += 0.3; n.normalize(); a.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); b.crossVectors(n, a); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c[0] + (a.x * u + b.x * v) * s, c[1] + (a.y * u + b.y * v) * s, c[2] + (a.z * u + b.z * v) * s); nor.push(n.x, n.y, n.z); uv.push((u + 1) / 2, (v + 1) / 2); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return make(pos, nor, uv, idx);
}
// Shade tree about 19 ft tall
export function tree() {
  const balls = [[0, 13.2, 0, 4.3], [3.1, 11.4, 1.2, 3], [-2.9, 11.8, 1.5, 3.1], [0.8, 11.3, -3.1, 3], [-1.7, 11, -2.3, 2.7], [1.1, 15.9, 0.7, 2.7], [-1.4, 11.2, 3.2, 2.5]];
  const wood = [limb([0, -0.2, 0], [0.12, 4.2, 0.1], 0.52, 0.34, 9), limb([0.12, 4.1, 0.1], [0, 11, 0], 0.34, 0.14)]; for (const [x, y, z] of balls.slice(1)) wood.push(limb([0.1, 4 + Math.abs(x) * 0.5, 0.08], [x * 0.85, y, z * 0.85], 0.2, 0.06, 6));
  return { wood: mergeGeometries(wood), leaf: foliage(31, balls, 520, 0.95) };
}
// Flowering ornamental, 7 ft 6 in
export function ornamental() {
  const balls = [[0, 5.5, 0, 1.75], [1.25, 4.9, 0.5, 1.25], [-1.2, 5, 0.6, 1.25], [0.2, 4.9, -1.3, 1.25]], wood = [limb([0, -0.2, 0], [0.05, 2.4, 0], 0.2, 0.14, 7)]; for (const [x, y, z] of balls) wood.push(limb([0.05, 2.2, 0], [x * 0.8, y, z * 0.8], 0.11, 0.04, 5));
  return { wood: mergeGeometries(wood), leaf: foliage(47, balls, 190, 0.5), bloom: blooms(53, balls, 110, 0.21) };
}
// Ashoka: a tall narrow column of drooping leaves, common along Indian compound walls
export function ashoka() { const balls = []; for (let i = 0; i < 9; i++) balls.push([Math.sin(i * 2) * 0.15, 2.2 + i * 1.6, Math.cos(i * 2) * 0.15, 1.75 - i * 0.14]); return { wood: limb([0, -0.2, 0], [0, 13, 0], 0.3, 0.08, 7), leaf: foliage(59, balls, 330, 0.62, 1.05) }; }
export function palm() {
  const at = (t) => [Math.sin(t * 1.2) * 1.1, t * 14, t * t * 0.6], wood = []; for (let i = 0; i < 8; i++) wood.push(limb(at(i / 8), at((i + 1.08) / 8), 0.42 - i * 0.024, 0.39 - i * 0.024, 9));
  const pos = [], nor = [], uv = [], idx = [], col = [], top = at(1);
  for (let k = 0; k < 17; k++) {
    const a = k * 2.4, lift = 1.15 - (k / 17) * 1.35, L = 6.6 + (k % 3) * 0.7, S = 6, p = [top[0], top[1] - 0.1, top[2]]; let e = lift; const o = pos.length / 3, sx = -Math.sin(a), sz = Math.cos(a);
    for (let i = 0; i <= S; i++) { const w = 1.25, up = Math.cos(e), out = -Math.sin(e); for (const s of [-1, 0, 1]) { pos.push(p[0] + sx * w * s, p[1] - Math.abs(s) * 0.38, p[2] + sz * w * s); nor.push(Math.cos(a) * out * 0.6 + sx * s * 0.4, Math.max(0.35, up), Math.sin(a) * out * 0.6 + sz * s * 0.4); uv.push((s + 1) / 2, i / S); const q = 0.72 + 0.28 * (i / S); col.push(q, q, q); } p[0] += (Math.cos(a) * Math.cos(e) * L) / S; p[1] += (Math.sin(e) * L) / S; p[2] += (Math.sin(a) * Math.cos(e) * L) / S; e -= 0.36; }
    for (let i = 0; i < S; i++) for (let j = 0; j < 2; j++) { const q = o + i * 3 + j; idx.push(q, q + 1, q + 4, q, q + 4, q + 3); }
  }
  return { wood: mergeGeometries(wood), frond: make(pos, nor, uv, idx, col) };
}
export function shrub() { const balls = [[0, 1.05, 0, 1.05], [0.6, 0.8, 0.35, 0.8], [-0.55, 0.85, 0.3, 0.8], [0.05, 0.8, -0.65, 0.8]]; return { leaf: foliage(67, balls, 78, 0.42), bloom: blooms(71, balls, 34, 0.15) }; }
export function flower() { const balls = [[0, 0.42, 0, 0.45]]; return { leaf: foliage(73, balls, 9, 0.3), bloom: blooms(79, [[0, 0.52, 0, 0.44]], 9, 0.17) }; }
// Far trees: the same crowns with few, large cards
export const farTree = () => foliage(83, [[0, 10, 0, 5.4], [3.8, 7.6, 1.8, 4], [-3.8, 7.9, 1.4, 4], [0.4, 7.2, -4, 4], [0.2, 13.8, 0.4, 3.6]], 84, 2.2);
export function tuft() { const r = rng(89), pos = [], nor = [], uv = [], idx = [], col = []; for (let i = 0; i < 6; i++) { const a = r() * 6.283, x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.3, h = 0.16 + r() * 0.14, l = 0.09, o = i * 3; pos.push(x - Math.sin(a) * 0.022, 0, z + Math.cos(a) * 0.022, x + Math.sin(a) * 0.022, 0, z - Math.cos(a) * 0.022, x + Math.cos(a) * l, h, z + Math.sin(a) * l); for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); uv.push(0, 0); const s = k < 2 ? 0.62 : 1.1; col.push(s, s, s); } idx.push(o, o + 1, o + 2); } return make(pos, nor, uv, idx, col); }
export function stone() { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 3.1 + z * 2) * 0.1 + Math.sin(y * 4 + x * 2.3) * 0.08; p.setXYZ(i, x * k, y * k * 0.68, z * k * 0.84); } g.computeVertexNormals(); return g; }
