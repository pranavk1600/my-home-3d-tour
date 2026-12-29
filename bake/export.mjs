// Writes the house, the interior, its lamps and the texture patches in a simple binary form for the light baker.
import fs from 'node:fs';
import { buildSolids } from '../src/house.js';
import { buildInterior, FINISH } from '../src/interior.js';
import { layout, ATLAS } from '../src/layout.js';
const hex = { interior: 'f1ede6', cladding: 'dcb98a', greige: 'cdc6bf', white: 'f3efea', provisional: 'b9babd', charcoal: '7d796f', dark: '2f2d2b', blue: 'b4bdd6', wood: 'a9663f', door: 'a25c36', walnut: 'a4734a', walnutPanel: '98694a', chocolateTrim: '3d1f12', brick: '8f6a5d', floor: 'c9c3ba', step: 'bdb9b5', metal: '3c3e40', frame: 'fbfaf7', counter: '8c8a86', tint: '6d8088', drape: 'e2d5c0', shade: 'f3e2c4', southWhite: 'f2f0ec', southGrey: 'c6c5c4', southCharcoal: '6b6d70', blueGrey: '9ba7bc', teak: 'ad7b55', ...FINISH };
const lin = (h) => [0, 2, 4].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const I = buildInterior(), S = buildSolids().concat(I.solids), L = layout(S);
const boxes = S.filter((b) => b.type === 'box' && b.material !== 'glass' && b.material !== 'led');
const first = new Map(), index = new Map(S.map((b, i) => [b, i])); L.charts.forEach((c, i) => { if (!first.has(c.solid)) first.set(c.solid, i); });
const f = [boxes.length + I.occluders.length, L.charts.length, ATLAS, L.height];
const put = (b, chart) => f.push(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, ...lin(hex[b.material]), chart);
for (const b of boxes) put(b, first.get(index.get(b)));
for (const b of I.occluders) put(b, -1);
for (const c of L.charts) f.push(c.px, c.py, c.w, c.h, ...c.o, ...c.u, ...c.v, ...c.n);
f.push(I.lights.length); for (const l of I.lights) f.push(l.x, l.y, l.z, l.ex, l.ey, 0.02, ...l.power, l.dir);
const pts = []; for (const { geometry: g } of I.pieces) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) pts.push(p.getX(i) + 24, p.getZ(i) + 14.75, p.getY(i), n.getX(i), n.getZ(i), n.getY(i)); }
f.push(pts.length / 6); for (const v of pts) f.push(v);
fs.writeFileSync('bake/scene.bin', Buffer.from(new Float32Array(f).buffer));
