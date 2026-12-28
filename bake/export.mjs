// Writes the solids and texture patches in a simple binary form for the light baker.
import fs from 'node:fs';
import { buildSolids } from '../src/house.js';
import { layout, ATLAS } from '../src/layout.js';
const hex = { interior: 'f1ede6', cladding: 'dcb98a', greige: 'cdc6bf', white: 'f3efea', provisional: 'b9babd', charcoal: '7d796f', dark: '2f2d2b', blue: 'b4bdd6', wood: 'a9663f', door: 'a25c36', brick: '8f6a5d', floor: 'c9c3ba', step: 'bdb9b5', metal: '3c3e40', frame: 'fbfaf7', counter: '8c8a86', tint: '6d8088' };
const lin = (h) => [0, 2, 4].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const S = buildSolids(), L = layout(S);
const boxes = S.filter((b) => b.type === 'box' && b.material !== 'glass');
const f = [boxes.length, L.charts.length, ATLAS, L.height];
const first = new Map(); L.charts.forEach((c, i) => { if (!first.has(c.solid)) first.set(c.solid, i); });
for (const b of boxes) f.push(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, ...lin(hex[b.material]), first.get(S.indexOf(b)));
for (const c of L.charts) f.push(c.px, c.py, c.w, c.h, ...c.o, ...c.u, ...c.v, ...c.n);
fs.writeFileSync('bake/scene.bin', Buffer.from(new Float32Array(f).buffer));
