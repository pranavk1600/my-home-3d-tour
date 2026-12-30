// Quality levels, the frame-time watcher and the room visibility list used on phones
import fs from 'node:fs';
import { createGovernor, TIERS, tierOf } from './src/quality.js';
import { buildSolids } from './src/house.js';
import { buildInterior } from './src/interior.js';
import { stampOf } from './src/stamp.js';
let fails = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };

ok('Computers always get full quality', tierOf({ touch: false, memory: 2, cores: 2, gpu: 'Intel' }) === 'desktop' && !TIERS.desktop.adapt && TIERS.desktop.shadow === 4096 && TIERS.desktop.rich);
const phones = { 'Adreno (TM) 740': [8, 8, 'high'], 'Adreno (TM) 830': [8, 8, 'high'], 'Mali-G715': [8, 8, 'high'], 'Adreno (TM) 619': [4, 8, 'low'], 'Adreno (TM) 642L': [8, 8, 'mid'], 'Mali-G52': [4, 8, 'low'], 'Mali-G57 MC2': [4, 8, 'mid'], 'Mali-G68': [8, 8, 'mid'], 'Apple GPU': [undefined, 6, 'high'], 'PowerVR Rogue GE8320': [4, 8, 'low'], '': [4, 8, 'mid'] };
{ const bad = Object.entries(phones).filter(([gpu, [memory, cores, want]]) => tierOf({ touch: true, memory, cores, gpu }) !== want).map(([g]) => g); ok('Phones get the level that suits them', !bad.length, bad.join(', ')); }

// cost: frame time in ms for a pixel ratio
const play = (tier, cost, frames = 6000) => { const g = createGovernor(TIERS[tier]), seen = [TIERS[tier].dpr]; for (let i = 0; i < frames; i++) { const v = g(cost(seen.at(-1), i) / 1000); if (v) seen.push(v); } return seen; };
{ const s = play('mid', () => 16.7); ok('A fast phone gets a sharper picture, up to the limit', s.at(-1) === TIERS.mid.max, s.join(' > ')); }
{ const s = play('mid', (d) => Math.max(16.7, 26 * d * d)); ok('A slow phone gets fewer pixels until it runs smoothly, then stays put', s.at(-1) >= TIERS.mid.min && Math.max(16.7, 26 * s.at(-1) ** 2) <= 21 + 5 && s.length < 6, s.join(' > ')); }
{ const s = play('mid', () => 33.3); ok('A power saver at 30 pictures a second does not cost sharpness', s.at(-1) === TIERS.mid.dpr && s.length === 3, s.join(' > ')); }
{ const s = play('mid', (d, i) => (i % 20 ? 16.8 : 180)); ok('Single slow frames change nothing for the worse', Math.min(...s) >= TIERS.mid.dpr, s.join(' > ')); }
{ const g = createGovernor(TIERS.low); let n = 0; for (let i = 0; i < 500; i++) if (g(3)) n++; ok('Standing still is not taken for a slow phone', n === 0); }

const table = JSON.parse(fs.readFileSync(new URL('./src/visible.json', import.meta.url), 'utf8'));
ok('visible.json belongs to this house (if not, run bake/visible.html again)', table.stamp === stampOf(buildSolids().concat(buildInterior().solids)));
const need = ['Ground floor/Bedroom', 'Ground floor/Rear bedroom', 'Ground floor/Room 1', 'Ground floor/Kitchen', 'Ground floor/Living room', 'Ground floor/Toilet', 'Ground floor/Toilet, rear unit', 'First floor/Living room', 'First floor/Kitchen', 'First floor/North bedroom', 'First floor/West bedroom', 'First floor/Bath', 'First floor/WC'];
{ const bad = need.filter((r) => !(table.rooms[r]?.length > 40)); ok('Every room leaves out what cannot be seen from it', !bad.length, bad.join(', ')); }
{ const bad = []; for (const [room, off] of Object.entries(table.rooms)) { const own = room.startsWith('Ground') ? 'ground|interior|' : room.startsWith('First') ? 'first|interior|' : 'terrace|'; for (const i of off) if (own.endsWith('interior|') && table.names[i] === own) bad.push(room); } ok('No room hides the walls of its own floor', !bad.length, bad.join(', ')); }
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exitCode = fails ? 1 : 0;
