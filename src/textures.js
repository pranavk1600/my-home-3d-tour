// Surface textures, drawn in code so the page loads no outside images. One unit is one foot.
import * as THREE from 'three';
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function noise(period, seed) {
  const r = rng(seed), g = Float32Array.from({ length: period * period }, r), at = (i, j) => g[((j + period) % period) * period + ((i + period) % period)];
  const s = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * period, y = v * period, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}
const fbm = (base, seed, n = 4) => { const o = Array.from({ length: n }, (_, k) => noise(base * 2 ** k, seed + k * 17)); return (u, v) => o.reduce((a, f, k) => a + (f(u, v) - 0.5) * 0.5 ** k, 0); };
function wrap(canvas, fx, fy, colour) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / fx, 1 / fy); t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
// paint(u, v) returns [r, g, b, height, roughness]; colour in 0..255
export function surface(n, fx, fy, relief, paint) {
  const cc = canvas(n), nc = canvas(n), rc = canvas(n), X = cc.getContext('2d'), Y = nc.getContext('2d'), R = rc.getContext('2d');
  const a = X.createImageData(n, n), b = Y.createImageData(n, n), r = R.createImageData(n, n), h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, p = paint((x + 0.5) / n, 1 - (y + 0.5) / n);
    a.data[i * 4] = p[0]; a.data[i * 4 + 1] = p[1]; a.data[i * 4 + 2] = p[2]; a.data[i * 4 + 3] = 255; h[i] = p[3];
    r.data[i * 4] = 255; r.data[i * 4 + 1] = p[4] * 255; r.data[i * 4 + 2] = 0; r.data[i * 4 + 3] = 255;
  }
  normals(h, n, relief, b.data); X.putImageData(a, 0, 0); Y.putImageData(b, 0, 0); R.putImageData(r, 0, 0);
  return { map: wrap(cc, fx, fy, true), normalMap: wrap(nc, fx, fy), roughnessMap: wrap(rc, fx, fy) };
}
function normals(h, n, k, out) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const g = (i, j) => h[((j + n) % n) * n + ((i + n) % n)], dx = (g(x - 1, y) - g(x + 1, y)) * k, dy = (g(x, y + 1) - g(x, y - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    out[i] = (dx * l * 0.5 + 0.5) * 255; out[i + 1] = (dy * l * 0.5 + 0.5) * 255; out[i + 2] = (l * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
}
// The approved cladding, brick and timber patterns, unchanged, with relief taken from the same drawing
function drawn(fx, fy, relief, draw) {
  const c = canvas(512), g = c.getContext('2d', { willReadFrequently: true }); draw(g, 512, 512);
  const d = g.getImageData(0, 0, 512, 512).data, h = new Float32Array(512 * 512), nc = canvas(512), y = nc.getContext('2d'), b = y.createImageData(512, 512);
  for (let i = 0; i < h.length; i++) h[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765;
  normals(h, 512, relief, b.data); y.putImageData(b, 0, 0);
  return { map: wrap(c, fx, fy, true), normalMap: wrap(nc, fx, fy) };
}
const shift = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();
export const cladding = () => drawn(8, 8, 2.2, (e, t, n) => {
  const r = rng(7);
  for (let i = 0; i < 12; i++) {
    const a = (i * n) / 12;
    e.fillStyle = shift('#fbdcb2', (r() - 0.5) * 0.035); e.fillRect(0, a, t, n / 12 + 1);
    for (let k = 0; k < 16; k++) { e.fillStyle = `rgba(150, 100, 50, ${0.04 + r() * 0.07})`; e.fillRect(r() * t * 0.8, a + r() * (n / 12), 60 + r() * 240, 1.2); }
    e.fillStyle = 'rgba(120, 80, 40, 0.28)'; e.fillRect(0, a, t, 1.2); e.fillRect(((i * 0.37) % 1) * t, a, 1.2, n / 12);
  }
});
export const brick = () => drawn(4.5, 3, 3.5, (e, t, n) => {
  const r = rng(11); e.fillStyle = '#6a544c'; e.fillRect(0, 0, t, n);
  const i = t / 5, a = n / 10;
  for (let y = 0; y < 10; y++) for (let x = -1; x < 5; x++) { const o = (x + (y % 2) / 2) * i; e.fillStyle = shift('#a07a6b', (r() - 0.5) * 0.09); e.fillRect(o + 3, y * a + 4, i - 6, a - 8); }
});
export const wood = () => drawn(6, 2.5, 1.2, (e, t, n) => {
  const r = rng(23); e.fillStyle = '#cf8a5c'; e.fillRect(0, 0, t, n);
  for (let i = 0; i < 260; i++) { e.fillStyle = `rgba(${r() > 0.5 ? '90, 45, 20' : '220, 150, 105'}, ${0.05 + r() * 0.12})`; e.fillRect(r() * t * 0.7, r() * n, 80 + r() * 300, 1 + r() * 2); }
});
const mix = (a, b, t) => a + (b - a) * t;
export function plaster(relief = 1.1) {
  const f = fbm(24, 3, 4), g = fbm(3, 91, 3);
  return surface(512, 7, 7, relief, (u, v) => { const k = 252 + g(u, v) * 4 + f(u, v) * 3; return [k, k, k, f(u, v), 0.9 + f(u, v) * 0.08]; });
}
export function tiles() {
  const vein = fbm(4, 5, 5), warp = fbm(3, 41, 3), cloud = fbm(2, 77, 4), tone = [0.6, -0.5, -0.2, 0.7], J = 0.0028;
  return surface(1024, 4, 4, 5, (u, v) => {
    const i = Math.floor(u * 2), j = Math.floor(v * 2), fu = (u * 2) % 1, fv = (v * 2) % 1;
    const edge = Math.min(fu, 1 - fu, fv, 1 - fv);
    if (edge < J) return [168, 161, 151, 0, 0.92];
    const U = u + i * 0.31 + j * 0.17, V = v + j * 0.23 + i * 0.11;
    const w = Math.abs(vein(U + warp(U, V) * 0.1, V + warp(V, U) * 0.1)), k = Math.max(0, 1 - w * 11) ** 2, c = cloud(U, V) * 9 + tone[i + j * 2] * 1.8;
    return [mix(202 + c, 178, k * 0.5), mix(196 + c, 169, k * 0.5), mix(187 + c, 156, k * 0.5), Math.min(1, (edge - J) * 260) * 0.35, 0.26 + cloud(V, U) * 0.06];
  });
}
export function terraceTiles() {
  const f = fbm(16, 19, 4), g = fbm(3, 57, 3), r = rng(31), t = Array.from({ length: 16 }, () => r() - 0.5);
  return surface(512, 4, 4, 3, (u, v) => {
    const i = Math.floor(u * 4), j = Math.floor(v * 4), a = (u * 4) % 1, b = (v * 4) % 1, e = Math.min(a, 1 - a, b, 1 - b);
    if (e < 0.014) return [180, 174, 165, 0, 0.95];
    const c = f(u, v) * 13 + g(u, v) * 4 + t[i + j * 4] * 5;
    return [202 + c, 196 + c, 187 + c, 0.5 + f(u, v) * 0.35, 0.86];
  });
}
export function speckle(size, amount, relief = 0.8, rough = 0.6) {
  const f = fbm(64, 29, 3), g = fbm(4, 63, 3);
  return surface(512, size, size, relief, (u, v) => { const k = 240 + f(u, v) * amount + g(u, v) * amount * 0.4; return [k, k, k, f(u, v) * 0.5, rough + f(u, v) * 0.1]; });
}
// Timber grain running upright, for the door leaves
export function grain() {
  const a = noise(96, 13), b = fbm(6, 71, 3), c = noise(256, 5);
  return surface(512, 2.6, 7, 1.2, (u, v) => {
    const w = u + b(u, v) * 0.03, l = Math.sin((w * 9 + b(w, v * 0.5) * 2.2) * 6.283) * 0.5 + 0.5, k = 214 + l * 22 + (a(w, v * 0.03) - 0.5) * 30 + (c(w, v * 0.05) - 0.5) * 18;
    return [k + 4, k, k - 6, l * 0.3 + c(w, v * 0.05) * 0.4, 0.5];
  });
}
export function earth() {
  const f = fbm(32, 7, 4), g = fbm(3, 23, 4);
  return surface(1024, 26, 26, 2, (u, v) => { const k = 244 + f(u, v) * 14 + g(u, v) * 14; return [k, k - 1, k - 3, f(u, v), 0.97]; });
}
