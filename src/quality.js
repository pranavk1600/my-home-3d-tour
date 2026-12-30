// Picks a quality level for the device, and keeps the picture sharp only as far as the device can keep up.
// Computers always get full quality. Pure code apart from the last lines, so the tests can check it.
export const TIERS = {
  // dpr: starting pixel ratio, min and max: how far it may move. mirror: reflection size in pixels, mirrorEvery: frames between reflections while walking
  // rich: cloth sheen and lacquer. cull: skip what cannot be seen from a room. liveShadows: redraw shadows during a door's swing, not only after it
  desktop: { dpr: 2, min: 1, max: 2, adapt: false, shadow: 4096, mirror: 1024, mirrorEvery: 1, samples: 4, aniso: 8, texture: 1024, rich: true, cull: false, small: false, liveShadows: true },
  high: { dpr: 1.5, min: 1, max: 1.75, adapt: true, shadow: 2048, mirror: 512, mirrorEvery: 1, samples: 4, aniso: 4, texture: 512, rich: true, cull: true, small: true, liveShadows: false },
  mid: { dpr: 1.25, min: 0.85, max: 1.5, adapt: true, shadow: 2048, mirror: 512, mirrorEvery: 2, samples: 0, aniso: 2, texture: 512, rich: false, cull: true, small: true, liveShadows: false },
  low: { dpr: 1, min: 0.7, max: 1.25, adapt: true, shadow: 1024, mirror: 256, mirrorEvery: 3, samples: 0, aniso: 1, texture: 256, rich: false, cull: true, small: true, liveShadows: false },
};
const WEAK = /Mali-(4|T|G3|G5[0-2])|Adreno \(TM\) ([345]\d\d|6[01]\d)\b|PowerVR|SwiftShader|llvmpipe/i;
const STRONG = /Adreno \(TM\) (6[5-9]\d|7[3-9]\d|8\d\d)|Mali-G(7[7-9]|[67]1\d|720|925)|Immortalis|Xclipse|Apple/i;
// memory is in GB and missing on iPhones, which all have fast graphics
export function tierOf({ touch, memory, cores, gpu = '' }) {
  if (!touch) return 'desktop';
  if (WEAK.test(gpu) || memory <= 3 || cores <= 2) return 'low';
  return STRONG.test(gpu) && (memory ?? 8) >= 6 ? 'high' : 'mid';
}
// Watches the time between frames and answers with a new pixel ratio when one is needed, otherwise null.
// The middle value of a run of frames is used, so one slow frame changes nothing.
export function createGovernor({ dpr, min, max }, run = 45) {
  let at = dpr, top = max, times = [], calm = 0, trial = null, fixed = false;
  const to = (v) => (at = Math.round(v * 100) / 100);
  return (seconds) => {
    if (fixed || !(seconds > 0) || seconds > 0.25) return null; // a pause, not a slow frame
    times.push(seconds * 1000); if (times.length < run) return null;
    const mid = times.sort((a, b) => a - b)[run >> 1]; times = [];
    // Fewer pixels made no difference: the limit is elsewhere (a power saver at 30 pictures a second, for one), so sharpness comes back
    if (trial) { const { was, before } = trial; trial = null; if (mid > before * 0.93) { fixed = true; return to(was); } }
    if (mid > 21) { calm = 0; if (at <= min) return null; trial = { was: at, before: mid }; top = Math.max(min, at * 0.86); return to(Math.max(min, at * 0.85)); }
    if (mid < 18.2 && at < top && ++calm >= 6) { calm = 0; return to(Math.min(top, at / 0.85)); }
    return null;
  };
}

function detect() {
  if (typeof window === 'undefined') return 'desktop';
  const asked = new URLSearchParams(location.search).get('quality'); if (Object.hasOwn(TIERS, asked ?? '')) return asked;
  const touch = matchMedia('(pointer: coarse)').matches; let gpu = '';
  if (touch) try {
    const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* unknown graphics: the middle level */ }
  return tierOf({ touch, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency, gpu });
}
export const tier = detect();
export const Q = { ...TIERS[tier] };
if (typeof window !== 'undefined') { const screen = window.devicePixelRatio || 1; Q.dpr = Math.min(Q.dpr, screen); Q.max = Math.max(Q.dpr, Math.min(Q.max, screen)); Q.min = Math.min(Q.min, Q.dpr); }
