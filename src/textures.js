// Surface textures, drawn in code so the page loads no outside images. One unit is one foot.
import * as THREE from 'three';
import { Q } from './quality.js';
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Phones and tablets get smaller textures, to save memory and loading time
// These run millions of times while the page loads, so they are written for speed
const grid = (period, seed) => Float32Array.from({ length: period * period }, rng(seed));
const fold = (i, n) => (i >= 0 && i < n ? i : ((i % n) + n) % n);
function sample(g, n, u, v) {
  const x = u * n, y = v * n, fx = Math.floor(x), fy = Math.floor(y), p = x - fx, q = y - fy, a = p * p * (3 - 2 * p), b = q * q * (3 - 2 * q);
  const i = fold(fx, n), j = fold(fy, n), i1 = i + 1 === n ? 0 : i + 1, r0 = j * n, r1 = j + 1 === n ? 0 : r0 + n;
  return (g[r0 + i] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + i1] * a) * b;
}
const noise = (period, seed) => { const g = grid(period, seed); return (u, v) => sample(g, period, u, v); };
const fbm = (base, seed, n = 4) => { const o = Array.from({ length: n }, (_, k) => grid(base * 2 ** k, seed + k * 17)); return (u, v) => { let a = 0, w = 1, m = base; for (let k = 0; k < n; k++) { a += (sample(o[k], m, u, v) - 0.5) * w; w *= 0.5; m *= 2; } return a; }; };
function wrap(canvas, fx, fy, colour) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / fx, 1 / fy); t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
// paint(u, v) returns [r, g, b, height, roughness]; colour in 0..255
export function surface(size, fx, fy, relief, paint) {
  const n = Math.min(size, Q.texture); relief *= n / size;
  const cc = canvas(n), nc = canvas(n), rc = canvas(n), X = cc.getContext('2d'), Y = nc.getContext('2d'), R = rc.getContext('2d');
  const a = X.createImageData(n, n), b = Y.createImageData(n, n), r = R.createImageData(n, n), h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, p = paint((x + 0.5) / n, 1 - (y + 0.5) / n);
    a.data[i * 4] = p[0]; a.data[i * 4 + 1] = p[1]; a.data[i * 4 + 2] = p[2]; a.data[i * 4 + 3] = 255; h[i] = p[3];
    r.data[i * 4] = 255; r.data[i * 4 + 1] = p[4] * 255; r.data[i * 4 + 2] = 0; r.data[i * 4 + 3] = 255;
  }
  let gloss = 0; for (let i = 1; i < r.data.length; i += 4) gloss += r.data[i];
  normals(h, n, relief, b.data); X.putImageData(a, 0, 0); Y.putImageData(b, 0, 0); R.putImageData(r, 0, 0);
  const roughnessMap = wrap(rc, fx, fy); roughnessMap.userData.mean = gloss / (n * n * 255);
  return { map: wrap(cc, fx, fy, true), normalMap: wrap(nc, fx, fy), roughnessMap };
}
function normals(h, n, k, out) {
  for (let y = 0; y < n; y++) {
    const row = y * n, up = (y ? y - 1 : n - 1) * n, down = (y + 1 === n ? 0 : y + 1) * n;
    for (let x = 0; x < n; x++) {
      const dx = (h[row + (x ? x - 1 : n - 1)] - h[row + (x + 1 === n ? 0 : x + 1)]) * k, dy = (h[down + x] - h[up + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4;
      out[i] = (dx * l * 0.5 + 0.5) * 255; out[i + 1] = (dy * l * 0.5 + 0.5) * 255; out[i + 2] = (l * 0.5 + 0.5) * 255; out[i + 3] = 255;
    }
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
// Light walnut: warm brown with fine, nearly straight upright grain and soft growth lines. One repeat is 14 ft tall, so no seam crosses a door
export function walnut() {
  const bend = fbm(2, 37, 3), tone = fbm(3, 83, 3), fibre = noise(200, 21), band = noise(26, 47), pore = noise(340, 9);
  return surface(1024, 2.6, 14, 0.7, (u, v) => {
    const w = u + bend(u, v) * 0.022, ring = Math.sin((w * 11 + bend(w, v * 0.6) * 0.9) * 6.283) * 0.5 + 0.5, f = fibre(w, v * 0.06), p = pore(u, v * 0.2);
    const k = Math.min(1, Math.max(0, 0.3 + ring ** 4 * 0.24 + (f - 0.5) * 0.34 + (band(w, v * 0.08) - 0.5) * 0.4 + tone(u, v * 0.8) * 0.16 + (p > 0.82 ? (p - 0.82) * 1.4 : 0)));
    return [mix(208, 140, k), mix(168, 100, k), mix(134, 72, k), 0.5 - k * 0.4, 0.95];
  });
}
// Horizontal timber boards: natural brown, grain along the board, each board its own tone and its own joint. One repeat is 12 ft by 6 ft: ten boards of 0.6 ft
export function boards() {
  const bend = fbm(3, 29, 3), fibre = noise(220, 61), streak = noise(48, 33), r = rng(97), tone = Array.from({ length: 10 }, () => [r() - 0.5, r()]);
  return surface(1024, 12, 6, 0.9, (u, v) => {
    const [t, o] = tone[Math.floor(v * 10) % 10], x = (u + o) % 1, w = v + bend(x, v) * 0.012, ring = Math.sin((w * 34 + bend(x * 1, v) * 1.6 + o * 5) * 6.283) * 0.5 + 0.5;
    const k = Math.min(1, Math.max(0, 0.36 + t * 0.42 + ring ** 3 * 0.2 + (fibre(x * 0.09, w) - 0.5) * 0.42 + (streak(x * 0.12, w) - 0.5) * 0.34));
    return [mix(208, 140, k), mix(156, 92, k), mix(112, 60, k), 0.5 - k * 0.4, 0.8];
  });
}
export function earth() {
  const f = fbm(32, 7, 4), g = fbm(3, 23, 4);
  return surface(1024, 26, 26, 2, (u, v) => { const k = 244 + f(u, v) * 14 + g(u, v) * 14; return [k, k - 1, k - 3, f(u, v), 0.97]; });
}
// ---------- Interior finishes ----------
export function marble(base = [236, 230, 221], vein = [176, 160, 140], size = 6) {
  const a = fbm(3, 15, 5), b = fbm(4, 61, 4), c = fbm(2, 99, 4);
  return surface(1024, size, size, 0.2, (u, v) => { const x = u + b(u, v) * 0.16, y = v + b(v, u) * 0.16, k = Math.max(0, 1 - Math.abs(a(x, y)) * 15) ** 2 * 0.75 + Math.max(0, 1 - Math.abs(c(y, x)) * 26) ** 2 * 0.35, t = c(u, v) * 12; return [mix(base[0] + t, vein[0], k), mix(base[1] + t, vein[1], k), mix(base[2] + t, vein[2], k), 0.5, 0.22]; });
}
export function granite() { const f = noise(300, 7), g = noise(140, 33); return surface(512, 2.5, 2.5, 0.2, (u, v) => { const k = 34 + (f(u, v) > 0.86 ? 60 : 0) + (g(u, v) > 0.9 ? 40 : 0) + f(v, u) * 12; return [k + 2, k, k - 3, 0.5, 0.2]; }); }
export function weave(size = 1.2, threads = 64, relief = 2.2) {
  const f = noise(threads, 17), g = fbm(4, 51, 3);
  return surface(512, size, size, relief, (u, v) => { const x = u * threads, y = v * threads, o = (Math.floor(x) + Math.floor(y)) % 2, h = o ? Math.sin((x % 1) * Math.PI) : Math.sin((y % 1) * Math.PI), k = 234 + h * 14 + (f(u, v) - 0.5) * 18 + g(u, v) * 10; return [k, k, k, h * 0.8 + f(u, v) * 0.3, 0.96]; });
}
export function planks() {
  const r = rng(77), tone = Array.from({ length: 24 }, () => r() - 0.5), off = Array.from({ length: 6 }, () => r()), f = noise(220, 41), w = fbm(4, 67, 3);
  return surface(1024, 4, 8, 1.2, (u, v) => { const X = u * 6, i = Math.floor(X), V = (v + off[i]) % 1, j = Math.floor(V * 2), e = Math.min(X % 1, 1 - (X % 1)) / 6 * 4, d = Math.min((V * 2) % 1, 1 - ((V * 2) % 1)) * 4; if (e < 0.012 || d < 0.012) return [112, 80, 52, 0, 0.8]; const g = (f(u + tone[i] * 0.2, v * 0.05) - 0.5) * 34 + Math.sin((u * 26 + w(u, v * 0.6) * 5 + i * 1.7) * 6.283) * 5 + tone[(i * 4 + j) % 24] * 30; return [188 + g, 146 + g * 0.9, 104 + g * 0.8, 0.5 + g * 0.004, 0.5]; });
}
export function wallTile(w = 2, h = 1, base = [229, 219, 202]) {
  const a = fbm(3, 25, 4), r = rng(5), t = Array.from({ length: 16 }, () => r() - 0.5);
  return surface(1024, w * 2, h * 4, 2, (u, v) => { const i = Math.floor(u * 2), j = Math.floor(v * 4), x = (u * 2) % 1, y = (v * 4) % 1, e = Math.min(Math.min(x, 1 - x) * w, Math.min(y, 1 - y) * h); if (e < 0.012) return [200, 190, 175, 0, 0.8]; const k = a(u + t[i + j * 2], v) * 26 + t[(i + j * 2) % 16] * 7, q = Math.max(0, 1 - Math.abs(a(v + t[j], u)) * 18) ** 2 * 18; return [base[0] + k - q, base[1] + k - q, base[2] + k - q * 1.2, Math.min(1, e * 30), 0.3]; });
}
function drawing(w, h, paint, transparent) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (!transparent) { g.fillStyle = '#e9dfcf'; g.fillRect(0, 0, w, h); } paint(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export const rug = () => drawing(1024, 1024, (g, w, h) => {
  const r = rng(12); g.fillStyle = '#ddd0ba'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a98b63'; g.lineWidth = 10; g.strokeRect(46, 46, w - 92, h - 92); g.lineWidth = 4; g.strokeRect(74, 74, w - 148, h - 148); g.save(); g.beginPath(); g.rect(90, 90, w - 180, h - 180); g.clip(); g.strokeStyle = '#c3ae8e'; g.lineWidth = 7;
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const X = x * 128, Y = y * 128; for (const k of [58, 36, 14]) { g.beginPath(); g.moveTo(X, Y - k); g.lineTo(X + k, Y); g.lineTo(X, Y + k); g.lineTo(X - k, Y); g.closePath(); g.stroke(); } } g.restore();
  for (let i = 0; i < 90000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,250,240,.10)' : 'rgba(80,60,35,.10)'; g.fillRect(r() * w, r() * h, 2, 4); }
});
export const artwork = (kind) => drawing(768, 640, (g, w, h) => {
  const r = rng(kind === 'A' ? 31 : 58); g.fillStyle = '#efe6d8'; g.fillRect(0, 0, w, h);
  if (kind === 'A') { for (const [y, c] of [[250, '#dcc6a4'], [330, '#c8a77c'], [420, '#a67c56'], [510, '#6f4d35']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.008 + y) * 46 + Math.sin(x * 0.021 + y * 2) * 14); g.lineTo(w, h); g.fill(); } g.fillStyle = '#c69a4e'; g.beginPath(); g.arc(w * 0.66, 170, 62, 0, 7); g.fill(); }
  else { const petal = (x, y, s, c) => { g.fillStyle = c; for (let k = -4; k <= 4; k++) { g.save(); g.translate(x, y); g.rotate(k * 0.33); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * 0.3, -s * 0.6, 0, -s); g.quadraticCurveTo(s * 0.3, -s * 0.6, 0, 0); g.globalAlpha = 0.72; g.fill(); g.restore(); } }; petal(w * 0.5, 430, 270, '#b98d5f'); petal(w * 0.5, 430, 190, '#d9bd92'); petal(w * 0.5, 430, 110, '#c69a4e'); g.strokeStyle = '#7b5a3e'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.5, 430); g.quadraticCurveTo(w * 0.47, 540, w * 0.52, h); g.stroke(); }
  for (let i = 0; i < 26000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(60,40,20,.06)'; g.fillRect(r() * w, r() * h, 3, 1); }
});
export const omDisc = () => drawing(512, 512, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2); q.addColorStop(0, '#f6e7c4'); q.addColorStop(1, '#d8b472'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = '#9a6b2c'; g.lineWidth = 5; for (let k = 0; k < 24; k++) { g.save(); g.translate(w / 2, w / 2); g.rotate((k * Math.PI) / 12); g.beginPath(); g.moveTo(-18, -178); g.quadraticCurveTo(0, -240, 18, -178); g.stroke(); g.restore(); } g.beginPath(); g.arc(w / 2, w / 2, 172, 0, 7); g.stroke(); g.fillStyle = '#7a3f16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '230px "Nirmala UI", "Noto Sans Devanagari", "Kohinoor Devanagari", Mangal, serif'; g.fillText('\u0950', w / 2, w / 2 + 14); });
export const jaali = () => drawing(256, 1792, (g, w, h) => { g.fillStyle = '#a97f58'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; const s = 64; for (let y = 1; y < h / s - 1; y++) for (let x = 0; x < 3; x++) { const X = x * s + 64, Y = y * s + 32; for (let k = 0; k < 4; k++) { g.save(); g.translate(X, Y); g.rotate((k * Math.PI) / 2); g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(13, -16, 0, -28); g.quadraticCurveTo(-13, -16, 0, -4); g.fill(); g.restore(); } g.beginPath(); g.moveTo(X + 32, Y + 22); g.lineTo(X + 42, Y + 32); g.lineTo(X + 32, Y + 42); g.lineTo(X + 22, Y + 32); if (x < 2) g.fill(); } }, true);
export const tankMark = () => drawing(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1d4f8f'; g.textAlign = 'center'; g.font = '800 250px Arial, sans-serif'; g.fillText('2000', w / 2, 270); g.font = '700 104px Arial, sans-serif'; g.fillText('LITRES', w / 2, 400); g.fillRect(w * 0.24, 440, w * 0.52, 14); });
// ---------- Outdoors ----------
export function lawn() {
  const blade = noise(256, 5), fine = fbm(48, 11, 3);
  return surface(512, 7, 7, 2.4, (u, v) => { const b = blade(u, v * 0.5) * 0.6 + blade(v, u) * 0.4, k = b * 0.75 + fine(u, v) * 0.5; return [mix(98, 162, k), mix(118, 180, k), mix(62, 104, k), b, 0.96]; });
}
// Interlocking concrete pavers, 8 in by 4 in, laid in a basket weave
export function pavers() {
  const f = fbm(48, 9, 3), r = rng(211), t = Array.from({ length: 512 }, () => r() - 0.5);
  return surface(1024, 5.33, 5.33, 3, (u, v) => {
    const X = u * 8, Y = v * 8, i = Math.floor(X), j = Math.floor(Y), flip = (i + j) % 2, a = X - i, b = Y - j, s = (flip ? a : b) * 2, k = Math.floor(s), e = Math.min(flip ? b : a, 1 - (flip ? b : a), (s - k) / 2, (1 - s + k) / 2);
    if (e < 0.03) return [118, 112, 104, 0, 1];
    const n = t[(i * 8 + j) * 2 + k], c = f(u, v) * 26 + n * 30; return [168 + c + n * 6, 160 + c, 150 + c - n * 6, Math.min(1, e * 9) * 0.6 + f(u, v) * 0.25, 0.9];
  });
}
// Natural stone flags in three sizes
export function flags() {
  const f = fbm(14, 45, 4), g = fbm(3, 87, 3), rects = [[0, 0, 3, 2], [3, 0, 3, 3], [0, 2, 2, 2], [2, 2, 1, 2], [3, 3, 2, 1], [5, 3, 1, 2], [0, 4, 3, 2], [3, 4, 2, 2], [5, 5, 1, 1]], tone = [0.4, -0.5, 0.1, -0.9, 0.8, -0.1, -0.35, 0.55, 0.2], hue = [0, 1, 0.3, 0.6, 0.1, 0.9, 0.5, 0.2, 0.8];
  return surface(1024, 7.5, 7.5, 3, (u, v) => {
    const X = u * 6, Y = v * 6, n = rects.findIndex(([x, y, w, h]) => X >= x && X < x + w && Y >= y && Y < y + h), [x, y, w, h] = rects[n], e = Math.min(X - x, x + w - X, Y - y, y + h - Y) + f(u, v) * 0.02;
    if (e < 0.035) return [142, 134, 122, 0, 1];
    const c = f(u, v) * 30 + g(u, v) * 14 + tone[n] * 13; return [198 + c + hue[n] * 7, 186 + c, 166 + c - hue[n] * 9, Math.min(1, e * 8) * 0.5 + f(u, v) * 0.5, 0.88];
  });
}
// Split-face stone for the compound wall: long thin courses
export function splitStone() {
  const f = fbm(24, 13, 4), r = rng(307), rows = Array.from({ length: 12 }, () => { const o = r(); return Array.from({ length: 5 }, () => [r() - 0.5, r(), o]); });
  return surface(512, 4, 4, 4, (u, v) => {
    const j = Math.floor(v * 12), x = (u * 5 + rows[j][0][2]) % 5, i = Math.floor(x), [t, h] = rows[j][i], e = Math.min((x - i) * 0.8, (1 - x + i) * 0.8, (v * 12) % 1 * 0.33, (1 - ((v * 12) % 1)) * 0.33);
    const c = f(u, v) * 34 + t * 40; return e < 0.02 ? [92, 89, 85, 0, 1] : [168 + c, 163 + c, 156 + c, 0.25 + h * 0.6 + f(u, v) * 0.4, 0.95];
  });
}
export function pebbles() {
  const r = rng(401), N = 14, p = Array.from({ length: N * N }, () => [r(), r(), r() - 0.5, 0.75 + r() * 0.5]);
  return surface(512, 2.4, 2.4, 4, (u, v) => {
    const X = u * N, Y = v * N, i = Math.floor(X), j = Math.floor(Y); let best = 9, tone = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = p[((j + b + N) % N) * N + ((i + a + N) % N)], d = Math.hypot(X - i - a - q[0], Y - j - b - q[1]) / q[3]; if (d < best) { best = d; tone = q[2]; } }
    const k = Math.max(0.2, 1 - best * 0.95), c = tone * 60; return [(205 + c) * k + 24, (198 + c) * k + 22, (186 + c) * k + 20, Math.sqrt(Math.max(0, 1 - best * best)), 0.85];
  });
}
export function asphalt() { const f = noise(256, 15), g = fbm(3, 83, 3); return surface(512, 12, 12, 1.4, (u, v) => { const k = 92 + f(u, v) * 26 + g(u, v) * 16; return [k, k, k + 2, f(u, v), 0.97]; }); }
// Cut-out pictures for foliage
export const leaves = () => drawing(256, 256, (g, w) => {
  const r = rng(503); g.clearRect(0, 0, w, w);
  for (let i = 0; i < 92; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 98, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 15 + r() * 13, k = 0.62 + r() * 0.38; g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 2); g.fillStyle = `rgb(${Math.round(206 * k)},${Math.round(232 * k)},${Math.round(150 * k)})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.62, l, 0); g.quadraticCurveTo(0, l * 0.62, -l, 0); g.fill(); g.strokeStyle = 'rgba(70,90,40,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); }
}, true);
export const frond = () => drawing(128, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = '#c4cf86'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke();
  for (let i = 0; i < 46; i++) { const y = h - 26 - i * 10.2, l = 60 * Math.sin(Math.min(1, (i + 6) / 26) * 1.57) * (i > 30 ? 1 - (i - 30) / 22 : 1); for (const s of [-1, 1]) { g.fillStyle = i % 3 ? '#c3dc8c' : '#a9c876'; g.beginPath(); g.moveTo(w / 2, y + 5); g.quadraticCurveTo(w / 2 + s * l * 0.6, y - 8, w / 2 + s * l, y - 28); g.quadraticCurveTo(w / 2 + s * l * 0.5, y - 16, w / 2, y - 3); g.fill(); } }
}, true);
export const blossom = () => drawing(128, 128, (g, w) => {
  g.clearRect(0, 0, w, w); for (let k = 0; k < 5; k++) { g.save(); g.translate(64, 64); g.rotate((k * 6.283) / 5); g.fillStyle = k % 2 ? '#ffffff' : '#ececec'; g.beginPath(); g.ellipse(0, -31, 21, 29, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill();
}, true);
// Soft round glow, and a fan of light for the wall washers
export const glow = () => drawing(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, w, w); g.fillStyle = q; g.fillRect(0, 0, w, w); }, true);
export const fan = () => drawing(128, 256, (g, w, h) => {
  const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = 1 - y / h, a = Math.abs(x / w - 0.5) / (0.16 + t * 0.34), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.max(0, 1 - a * a) ** 1.5 * (1 - t) ** 1.3 * Math.min(1, t * 14); } g.putImageData(im, 0, 0);
}, true);
