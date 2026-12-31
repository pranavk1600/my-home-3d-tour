// Picks a quality level for the device, and keeps the picture sharp only as far as the device can keep up.
// Computers always get full quality. Pure code apart from the last lines, so the tests can check it.
export const TIERS = {
  // dpr: starting pixel ratio, min and max: how far it may move. mirror: reflection size in pixels, mirrorEvery: frames between reflections while walking
  // rich: cloth sheen and lacquer. cull: skip what cannot be seen from a room. liveShadows: redraw shadows during a door's swing, not only after it
  // relief: surface bumps fainter than this are left out. taps: samples for each soft shadow edge. pace: draw at most about 60 pictures a second,
  // because a mid-range phone with a 120 Hz screen otherwise does twice the work, gets hot and slows down. release: free the memory pictures were painted in
  desktop: { dpr: 2, min: 1, max: 2, adapt: false, shadow: 4096, mirror: 1024, mirrorEvery: 1, samples: 4, aniso: 8, texture: 1024, rich: true, cull: false, small: false, liveShadows: true, relief: 0, taps: 5, pace: false, release: false },
  high: { dpr: 1.5, min: 1, max: 1.75, adapt: true, shadow: 2048, mirror: 512, mirrorEvery: 1, samples: 4, aniso: 4, texture: 512, rich: true, cull: true, small: true, liveShadows: false, relief: 0, taps: 5, pace: false, release: true },
  mid: { dpr: 1.25, min: 0.85, max: 1.5, adapt: true, shadow: 2048, mirror: 512, mirrorEvery: 2, samples: 0, aniso: 2, texture: 512, rich: false, cull: true, small: true, liveShadows: false, relief: 0.3, taps: 5, pace: true, release: true },
  low: { dpr: 1, min: 0.7, max: 1.25, adapt: true, shadow: 1024, mirror: 256, mirrorEvery: 3, samples: 0, aniso: 1, texture: 256, rich: false, cull: true, small: true, liveShadows: false, relief: 9, taps: 1, pace: true, release: true },
};
const WEAK = /Mali-(4|T|G3|G5[0-2])|Adreno \(TM\) ([345]\d\d|6[01]\d)\b|PowerVR|SwiftShader|llvmpipe/i;
const STRONG = /Adreno \(TM\) (6[5-9]\d|7[3-9]\d|8[2-9]\d)|Mali-G(7[78]\b|71\d|72\d|92\d|1-(Ultra|Premium))|Immortalis|Xclipse (9\d\d|[1-46-9]\d\d\b)|Apple/i; // Xclipse 5xx is the mid-range one, in the Galaxy A55
// memory is in GB and missing on iPhones, which all have fast graphics
export function tierOf({ touch, memory, cores, gpu = '' }) {
  if (!touch) return 'desktop';
  if (WEAK.test(gpu) || memory <= 3 || cores <= 2) return 'low';
  return STRONG.test(gpu) && (memory ?? 8) >= 6 ? 'high' : 'mid';
}
// Watches the time between frames and answers with a new pixel ratio when one is needed, otherwise null.
// The middle value of a run of frames is used, so one slow frame changes nothing. It never stops watching: phones slow down as they get hot
export function createGovernor({ dpr, min, max }, run = 45) {
  let at = dpr, top = max, times = [], calm = 0, patience = 40, trial = null, stuck = 0, over = 0, probe = false;
  const to = (v) => (at = Math.round(v * 100) / 100);
  const judge = (seconds) => {
    if (!(seconds > 0) || seconds > 0.25) return null; // a pause, not a slow frame
    times.push(seconds * 1000); if (times.length < run) return null;
    const mid = times.sort((a, b) => a - b)[run >> 1]; times = [];
    // Fewer pixels made no difference: the limit is elsewhere (a power saver at 30 pictures a second, for one), so sharpness comes back
    if (trial) { const { was, before } = trial; trial = null; if (mid > before * 0.93) { stuck = before; top = Math.max(top, was); return to(was); } }
    if (mid > 21) {
      calm = 0; if (stuck && mid < stuck * 1.15) return null; // as before, and known not to be the pixels
      if (at <= min) { judge.spent = mid > 28 && ++over >= 4; return null; }
      stuck = 0; trial = { was: at, before: mid }; top = Math.max(min, Math.round(at * 86) / 100); if (probe) patience = Math.min(640, patience * 2); probe = false; // a try that failed: wait longer before the next
      return to(Math.max(min, at * 0.85));
    }
    over = 0; if (mid >= 18.2) { calm = 0; return null; }
    stuck = 0; calm++;
    if (at < top && calm >= 6) { calm = 0; return to(Math.min(top, at / 0.85)); }
    if (at < max && calm >= patience) { calm = 0; probe = true; top = Math.min(max, Math.round(at / 0.0085) / 100); return to(top); } // cool again: try a little sharper
    return null;
  };
  judge.spent = false; // true: slow even with the fewest pixels, so this phone needs the next level down
  return judge;
}
// Lets a frame through when enough time has passed: 120 Hz screens get 60 pictures a second, 90 and 60 Hz screens keep all of theirs
export function createPace(gap = 9.6) { let last = -1e9; return { due: true, at(now, must) { this.due = must || now - last >= gap; const since = now - last; if (this.due) last = now; return this.due ? since / 1000 : 0; } }; }
export const pace = createPace();

const ORDER = ['low', 'mid', 'high'], KEY = 'house-quality', WEEK = 6048e5;
export const lower = (a, b) => (ORDER.indexOf(b) >= 0 && ORDER.indexOf(b) < ORDER.indexOf(a) ? b : a);
let chip = '';
// What this phone really managed counts more than its name: a phone that was too slow starts one level lower for the next week
export function remember(now = Date.now()) { const next = ORDER[ORDER.indexOf(tier) - 1]; if (next) try { localStorage.setItem(KEY, JSON.stringify({ chip, tier: next, at: now })); } catch { /* private browsing */ } }
function learned() { try { const k = JSON.parse(localStorage.getItem(KEY)); return k && k.chip === chip && Date.now() - k.at < WEEK ? k.tier : null; } catch { return null; } }

function detect() {
  if (typeof window === 'undefined') return 'desktop';
  const asked = new URLSearchParams(location.search).get('quality'); if (Object.hasOwn(TIERS, asked ?? '')) return asked;
  const touch = matchMedia('(pointer: coarse)').matches; let gpu = '';
  if (touch) try {
    const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* unknown graphics: the middle level */ }
  chip = gpu; const guess = tierOf({ touch, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency, gpu });
  return touch ? lower(guess, learned()) : guess;
}
export const tier = detect();
export const Q = { ...TIERS[tier] };
if (typeof window !== 'undefined') { const screen = window.devicePixelRatio || 1; Q.dpr = Math.min(Q.dpr, screen); Q.max = Math.max(Q.dpr, Math.min(Q.max, screen)); Q.min = Math.min(Q.min, Q.dpr); }
