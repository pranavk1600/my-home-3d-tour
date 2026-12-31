// Quality levels, the frame-time watcher and the room visibility list used on phones
import fs from 'node:fs';
import * as THREE from 'three';
import { createGovernor, createPace, lower, TIERS, tierOf } from './src/quality.js';
const stock = THREE.ShaderChunk.shadowmap_pars_fragment, { cheaperShadows, lean } = await import('./src/shaders.js');
import { buildSolids } from './src/house.js';
import { buildInterior } from './src/interior.js';
import { stampOf } from './src/stamp.js';
let fails = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };

ok('Computers always get full quality', tierOf({ touch: false, memory: 2, cores: 2, gpu: 'Intel' }) === 'desktop' && !TIERS.desktop.adapt && TIERS.desktop.shadow === 4096 && TIERS.desktop.rich);
const phones = { 'Adreno (TM) 740': [8, 8, 'high'], 'Adreno (TM) 830': [8, 8, 'high'], 'Mali-G715': [8, 8, 'high'], 'Adreno (TM) 619': [4, 8, 'low'], 'Adreno (TM) 642L': [8, 8, 'mid'], 'Mali-G52': [4, 8, 'low'], 'Mali-G57 MC2': [4, 8, 'mid'], 'Mali-G68': [8, 8, 'mid'], 'Apple GPU': [undefined, 6, 'high'], 'PowerVR Rogue GE8320': [4, 8, 'low'], '': [4, 8, 'mid'],
  'ANGLE (ARM, Mali-G68, OpenGL ES 3.2)': [8, 8, 'mid'] /* Galaxy A35, A34, A54 */, 'Mali-G68 MC4': [4, 8, 'mid'], 'ANGLE (Samsung Xclipse 530)': [8, 8, 'mid'] /* A55 */, 'ANGLE (Samsung Xclipse 940)': [8, 8, 'high'] /* S24 */, 'Adreno (TM) 710': [8, 8, 'mid'], 'Adreno (TM) 750': [8, 8, 'high'], 'Mali-G615 MC2': [8, 8, 'mid'], 'Mali-G78': [8, 8, 'high'], 'Immortalis-G720': [8, 8, 'high'] };
{ const bad = Object.entries(phones).filter(([gpu, [memory, cores, want]]) => tierOf({ touch: true, memory, cores, gpu }) !== want).map(([g]) => g); ok('Phones get the level that suits them', !bad.length, bad.join(', ')); }

// cost: frame time in ms for a pixel ratio
const play = (tier, cost, frames = 6000) => { const g = createGovernor(TIERS[tier]), seen = [TIERS[tier].dpr]; for (let i = 0; i < frames; i++) { const v = g(cost(seen.at(-1), i) / 1000); if (v) seen.push(v); } return seen; };
{ const s = play('mid', () => 16.7); ok('A fast phone gets a sharper picture, up to the limit', s.at(-1) === TIERS.mid.max, s.join(' > ')); }
{ const s = play('mid', (d) => Math.max(16.7, 26 * d * d)); ok('A slow phone gets fewer pixels until it runs smoothly, then stays put', s.at(-1) >= TIERS.mid.min && Math.max(16.7, 26 * s.at(-1) ** 2) <= 21 + 5 && s.length < 6, s.join(' > ')); }
{ const s = play('mid', () => 33.3); ok('A power saver at 30 pictures a second does not cost sharpness', s.at(-1) === TIERS.mid.dpr && s.length === 3, s.join(' > ')); }
{ const s = play('mid', (d, i) => (i % 20 ? 16.8 : 180)); ok('Single slow frames change nothing for the worse', Math.min(...s) >= TIERS.mid.dpr, s.join(' > ')); }
{ // a phone that runs well, gets hot for a while, then cools down
  const g = createGovernor(TIERS.mid), at = [TIERS.mid.dpr]; let hot = 0, worst = 9; for (let i = 0; i < 60000; i++) { const heat = i > 12000 && i < 24000 ? 24 : 9, v = g(Math.max(16.7, heat * at.at(-1) ** 2) / 1000); if (v) at.push(v); if (i === 23000) hot = at.at(-1); worst = Math.min(worst, at.at(-1)); }
  ok('Hot phone: sharpness drops, and comes back when it has cooled', hot < TIERS.mid.dpr && at.at(-1) > hot && at.length < 40, `hot ${hot}, later ${at.at(-1)}, ${at.length} changes`); }
{ // power saver first (30 a second whatever is drawn), then real heat on top
  const g = createGovernor(TIERS.mid), at = [TIERS.mid.dpr]; for (let i = 0; i < 9000; i++) { const v = g((i < 4000 ? 33.3 : 50 * (0.3 + 0.7 * (at.at(-1) / 1.25) ** 2)) / 1000); if (v) at.push(v); } ok('Heat is noticed even after a power saver', at.at(-1) < TIERS.mid.dpr, at.join(' > ')); }
{ const g = createGovernor(TIERS.mid), at = [1.25]; for (let i = 0; i < 3000; i++) { const v = g((20 + 50 * at.at(-1) ** 2) / 1000); if (v) at.push(v); } const f = createGovernor(TIERS.mid); for (let i = 0; i < 3000; i++) f(0.0167); ok('Too slow even with the fewest pixels: asks for the next level down, others do not', g.spent && !f.spent && lower('mid', 'low') === 'low' && lower('low', 'mid') === 'low' && lower('high', null) === 'high'); }
{ const rate = (hz) => { const p = createPace(); let n = 0; for (let i = 0; i < hz * 10; i++) { p.at((i * 1000) / hz + (i % 3) * 0.4, false); if (p.due) n++; } return Math.round(n / 10); }, r = [60, 90, 120, 144].map(rate); ok('120 Hz screens draw 60 pictures a second, 60 and 90 Hz screens keep theirs', r[0] === 60 && r[1] === 90 && r[2] === 60 && r[3] === 72, r.join(', ')); }
{ // the shorter shadow sum gives the same sample points
  const out = cheaperShadows(stock, 5), pts = [...out.matchAll(/spin \* vec2\( (-?[\d.]+), (-?[\d.]+) \)/g)].map((m) => [+m[1], +m[2]]); let far = 0; for (let phi = 0; phi < 6.28; phi += 0.1) pts.forEach(([x, y], i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653 + phi; far = Math.max(far, Math.hypot(x * Math.cos(phi) - y * Math.sin(phi) - Math.cos(a) * r, x * Math.sin(phi) + y * Math.cos(phi) - Math.sin(a) * r)); });
  ok('Shadow edges: same sample points, less work', pts.length === 5 && far < 1e-5 && !out.includes('vogelDiskSample( 0') && cheaperShadows(stock, 1).split('texture( shadowMap').length < stock.split('texture( shadowMap').length); }
{ const o = { normalMap: {}, normalScale: { x: 0.2 }, roughnessMap: { userData: { mean: 0.9 } }, roughness: 1, envMapIntensity: 0 }, m = lean(o, TIERS.mid); ok('Faint bumps are left out on mid-range phones only', !m.normalMap && m.roughness === 0.9 && lean(o, TIERS.high) === o && lean(o, TIERS.desktop) === o && lean({ ...o, normalScale: { x: 0.6 } }, TIERS.mid).normalMap); }
{ const g = createGovernor(TIERS.low); let n = 0; for (let i = 0; i < 500; i++) if (g(3)) n++; ok('Standing still is not taken for a slow phone', n === 0); }

const table = JSON.parse(fs.readFileSync(new URL('./src/visible.json', import.meta.url), 'utf8'));
ok('visible.json belongs to this house (if not, run bake/visible.html again)', table.stamp === stampOf(buildSolids().concat(buildInterior().solids)));
const need = ['Ground floor/Bedroom', 'Ground floor/Rear bedroom', 'Ground floor/Room 1', 'Ground floor/Kitchen', 'Ground floor/Living room', 'Ground floor/Toilet', 'Ground floor/Toilet, rear unit', 'First floor/Living room', 'First floor/Kitchen', 'First floor/North bedroom', 'First floor/West bedroom', 'First floor/Bath', 'First floor/WC', 'Outside/front', 'Outside/rear', 'Outside/north', 'Outside/south', 'Ground floor/Staircase', 'First floor/Staircase', 'Rooftop/Upper roof', 'Rooftop/Front roof'];
{ const bad = need.filter((r) => !(table.rooms[r]?.length > 40)); ok('Every room leaves out what cannot be seen from it', !bad.length, bad.join(', ')); }
{ const bad = []; for (const [room, off] of Object.entries(table.rooms)) { const own = room.startsWith('Ground') ? 'ground|interior|' : room.startsWith('First') ? 'first|interior|' : 'terrace|'; for (const i of off) if (own.endsWith('interior|') && table.names[i] === own) bad.push(room); } ok('No room hides the walls of its own floor', !bad.length, bad.join(', ')); }
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exitCode = fails ? 1 : 0;
