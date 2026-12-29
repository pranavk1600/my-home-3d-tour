// Checks that every view fits the free part of the screen on every device size. Usage: node test-responsive.mjs
import fs from 'node:fs';
import { ANGLES, FLOOR_SHOTS, frame, SUBJECT, topOf } from './src/framing.js';

// width, height, then the edges covered by the title and the controls
const SCREENS = { desktop: [1920, 1080, 24, 24, 16, 144], laptop: [1366, 768, 24, 24, 16, 144], tablet: [768, 1024, 24, 24, 130, 152], 'phone 390': [390, 844, 14, 14, 62, 206], 'phone 360': [360, 800, 14, 14, 62, 206], 'small phone 320': [320, 568, 14, 14, 62, 206], 'phone on its side': [844, 390, 14, 362, 62, 14] };
const VIEWS = { ...Object.fromEntries(Object.entries(ANGLES).map(([k, a]) => [k, a.shot])), ...Object.fromEntries(Object.entries(FLOOR_SHOTS).map(([k, s]) => [`${k} floor`, s])), ...Object.fromEntries(Object.keys(FLOOR_SHOTS).map((k) => [`${k} from above`, topOf(k)])) };
let bad = 0;
const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
for (const [screen, [W, H, left, right, top, bottom]] of Object.entries(SCREENS)) {
  const narrow = W < 1024 || H <= 500, off = [], small = [];
  for (const [name, s] of Object.entries(VIEWS)) {
    const shot = s.tall && W < 768 && H > W ? { ...s, eye: s.tall } : s, f = frame(shot, SUBJECT[s.subject], W, H, { left, right, top, bottom }, narrow), [l, r, t, b] = f.box;
    if (l < left - 1 || r > W - right + 1 || t < top - 1 || b > H - bottom + 1) off.push(name);
    if (narrow && Math.max((r - l) / (W - left - right), (b - t) / (H - top - bottom)) < 0.98) small.push(name);
  }
  check(`${screen}: all ${Object.keys(VIEWS).length} views fit`, !off.length, off.join(', '));
  check(`${screen}: the subject fills the free area`, !small.length, small.join(', '));
}
const css = fs.readFileSync(new URL('./src/responsive.css', import.meta.url), 'utf8');
check('Tablet and phone breakpoints', css.includes('(min-width:768px) and (max-width:1023px)') && css.includes('(max-width:767px)'));
console.log(bad ? `\n${bad} FAILED` : '\nALL PASSED'); process.exit(bad ? 1 : 0);
