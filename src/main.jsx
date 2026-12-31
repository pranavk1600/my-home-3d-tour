import * as THREE from 'three';
import gsap from 'gsap';
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Footprints, Moon, Sun } from 'lucide-react';
import { LABELS, LEVEL, toWorld } from './house.js';
import { createWorld } from './physics.js';
import { forget, House, shared, solids } from './model.jsx';
import { Walker, WalkUI } from './walk.jsx';
import { Landscape, site } from './landscape.jsx';
import { GATES, PLOT } from './site.js';
import { createGovernor, pace, Q, remember } from './quality.js';
import { screenLike } from './mirrors.jsx';
import { ANGLES, FLOOR_SHOTS, frame, SUBJECT, topOf } from './framing.js';
import './base.css';
import './walk.css';
import './responsive.css';

const FLOORS = [['whole', 'Whole house', 'Whole'], ['ground', 'Ground', 'Ground'], ['first', 'First', 'First'], ['terrace', 'Terrace', 'Terrace'], ['roof', 'Rooftop', 'Roof']];
// Phones, upright or on their side, get the compact controls. Tablets and computers keep the full names
const PHONE = '(max-width: 767px), (max-height: 500px)';
function useMedia(query) { const [on, set] = useState(() => window.matchMedia(query).matches); useEffect(() => { const m = window.matchMedia(query), f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]); return on; }
// Screen edges covered by the title and the controls
function covered(W, H) {
  const box = (q) => document.querySelector(q)?.getBoundingClientRect(), dock = box('.dock'), bar = box('.title'), side = dock && dock.left > W * 0.35, small = window.matchMedia(PHONE).matches, gap = small ? 14 : 24;
  return { left: gap, right: side ? W - dock.left + gap : gap, top: small ? (bar ? bar.bottom : 48) + 12 : W < 1024 ? 130 : 16, bottom: dock && !side ? H - dock.top + (small ? 26 : 14) : gap };
}

function OrbitCamera({ shot: e, move }) {
  const ref = useRef(null), camera = useThree((s) => s.camera), size = useThree((s) => s.size), invalidate = useThree((s) => s.invalidate), first = useRef(true), now = useRef({ ox: 0, oy: 0 }), busy = useRef(false), W = size.width, H = size.height, narrow = W < 1024 || H <= 500, upright = Boolean(e.tall && W < 768 && H > W), eyeAt = upright ? e.tall : e.eye;
  const fit = () => frame({ ...e, eye: eyeAt }, SUBJECT[e.subject], W, H, covered(W, H), narrow);
  const lens = (fov, ox, oy) => { now.current = { ox, oy }; camera.fov = fov; camera.setViewOffset(W, H, ox, oy, W, H); invalidate(); };
  useEffect(() => {
    const c = ref.current; if (!c) return;
    camera.near = 5; camera.far = 5000; camera.rotation.order = 'XYZ';
    const f = fit(), look = new THREE.Vector3(...e.look), eye = new THREE.Vector3(...eyeAt);
    const instant = first.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches; first.current = false;
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target)), b = new THREE.Spherical().setFromVector3(eye.clone().sub(look));
    let turn = b.theta - a.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const from = c.target.clone(), fov = camera.fov, { ox, oy } = now.current, g = { t: 0 }, mix = THREE.MathUtils.lerp;
    const apply = () => {
      const t = g.t; c.target.lerpVectors(from, look, t);
      camera.position.setFromSpherical(new THREE.Spherical(mix(a.radius, b.radius, t), mix(a.phi, b.phi, t), a.theta + turn * t)).add(c.target);
      lens(mix(fov, f.fov, t), mix(ox, f.ox, t), mix(oy, f.oy, t)); c.update();
    };
    if (instant) { g.t = 1; apply(); return; }
    c.enabled = false; busy.current = true; const done = () => { c.enabled = true; busy.current = false; };
    const tween = gsap.to(g, { t: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: apply, onComplete: done });
    return () => { tween.kill(); done(); };
  }, [e, move, upright]);
  // Turning the phone, resizing the window or a change in the controls refits the picture and keeps the visitor's angle
  useEffect(() => {
    const refit = () => { if (!busy.current) { const f = fit(); lens(f.fov, f.ox, f.oy); } }; refit();
    const watch = new ResizeObserver(refit), dock = document.querySelector('.dock'); if (dock) watch.observe(dock);
    const later = setTimeout(refit, 1700); return () => { watch.disconnect(); clearTimeout(later); };
  }, [e, W, H]);
  useEffect(() => () => camera.clearViewOffset(), []);
  if (import.meta.env.VITE_TEST) window.__orbit = { camera, get target() { return ref.current?.target; }, box: () => { const v = new THREE.Vector3(), r = [1e9, -1e9, 1e9, -1e9]; camera.updateMatrixWorld(); for (const p of SUBJECT[e.subject]) { v.set(...toWorld(...p)).project(camera); const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); r[2] = Math.min(r[2], y); r[3] = Math.max(r[3], y); } return { r, free: covered(W, H) }; } };
  // The view always turns around a point on the property, and the camera stays above the ground
  const keep = () => { const c = ref.current; if (!c) return; const t = c.target, [x0, , z0] = toWorld(PLOT.x0, PLOT.y0, 0), [x1, , z1] = toWorld(PLOT.x1, PLOT.y1, 0); const x = Math.min(x1, Math.max(x0, t.x)) - t.x, y = Math.min(45, Math.max(0, t.y)) - t.y, z = Math.min(z1, Math.max(z0, t.z)) - t.z; if (x || y || z) { t.x += x; t.y += y; t.z += z; camera.position.x += x; camera.position.y += y; camera.position.z += z; } if (camera.position.y < 3) camera.position.y = 3; };
  return <OrbitControls ref={ref} makeDefault enableDamping dampingFactor={0.08} minDistance={35} maxDistance={narrow ? 470 : 300} maxPolarAngle={Math.PI / 2 - 0.02} onChange={keep} />;
}

const tagsFor = (view) => { const f = view === 'whole' ? 'terrace' : view, z = f === 'roof' ? LEVEL.terrace + 14 : LEVEL[f] + (f === 'terrace' ? 4 : 3); return LABELS[f].map((e) => ({ ...e, id: `${f}-${e.name}`, at: [...e.at, z] })); };
function TagMover({ view, layer }) {
  const tags = useMemo(() => tagsFor(view).map((t) => ({ id: t.id, p: new THREE.Vector3(...toWorld(...t.at)) })), [view]), v = useMemo(() => new THREE.Vector3(), []), down = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  useFrame(({ camera, size }) => {
    const show = camera.getWorldDirection(v).angleTo(down) < Math.PI / 18;
    const on = [];
    for (const { id, p } of tags) { const el = layer.current?.querySelector(`[data-id="${id}"]`); if (!el) continue; v.copy(p).project(camera); el.style.visibility = show && v.z < 1 ? 'visible' : 'hidden'; if (show) on.push({ el, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, w: el.offsetWidth / 2 + 1.5, h: el.offsetHeight / 2 + 1.5 }); }
    // Labels that would touch are pushed apart, the short way
    for (let k = 0; k < 40; k++) { for (const a of on) if (a.x > -20 && a.x < size.width + 20) a.x = Math.min(size.width - a.w - 2, Math.max(a.w + 2, a.x)); for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) { const a = on[i], b = on[j], ox = a.w + b.w - Math.abs(a.x - b.x), oy = a.h + b.h - Math.abs(a.y - b.y); if (ox <= 0 || oy <= 0) continue; if (oy <= ox) { const s = (a.y <= b.y ? oy : -oy) / 2; a.y -= s; b.y += s; } else { const s = (a.x <= b.x ? ox : -ox) / 2; a.x -= s; b.x += s; } } }
    for (const { el, x, y } of on) el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
  });
  return null;
}

const SKY = {
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { gain: { value: 1 }, eve: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 d; uniform float gain; uniform float eve;
    float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
    void main(){ vec3 v = normalize(d); float u = max(v.y, 0.0);
      vec3 c = mix(vec3(0.74, 0.84, 0.93), vec3(0.13, 0.33, 0.72), pow(u, 0.5));
      float k = smoothstep(0.50, 0.78, fbm(v.xz / (u + 0.16) * 1.1)) * smoothstep(0.02, 0.22, u);
      c = mix(c, vec3(0.98), k * 0.75);
      float w = 0.5 - 0.5 * v.x; // the sun sets behind the house, in the west
      vec3 e = mix(mix(vec3(0.16, 0.13, 0.20), vec3(0.72, 0.27, 0.11), w * w), vec3(0.012, 0.022, 0.075), pow(u, 0.42)); e = mix(e, mix(vec3(0.05, 0.05, 0.10), vec3(0.62, 0.20, 0.14), w * w), k * 0.45 * (1.0 - u));
      e += step(0.9985, h(floor(v.xz / (v.y + 0.35) * 260.0))) * smoothstep(0.25, 0.6, u) * 0.5; c = mix(c, e, eve);
      c = mix(c, mix(vec3(0.42, 0.44, 0.36), vec3(0.02, 0.025, 0.04), eve), smoothstep(0.0, -0.03, v.y));
      gl_FragColor = vec4(c * gain, 1.0); 
      #include <colorspace_fragment>
    }`,
};
// Tight shadow box: the light sees the whole property and nothing more
const SUN = new THREE.Vector3(90, 95, -75);
const SHADOW = (() => {
  const c = new THREE.OrthographicCamera(); c.position.copy(SUN); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const b = new THREE.Box3(), [x0, , z0] = toWorld(PLOT.x0, PLOT.y0, 0), [x1, , z1] = toWorld(PLOT.x1 + 2, PLOT.y1, 0), v = new THREE.Vector3(), add = (x, y, z) => b.expandByPoint(c.worldToLocal(v.set(x, y, z)));
  for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, 20]) add(x, y, z); for (const x of [-28, 34]) for (const z of [-17, 16]) add(x, 49, z); return b;
})();
// Sun, sky and reflections. Walk Mode uses the stronger sun that the baked light was made with
const LIGHT = {
  day: { sun: 1.6, tint: '#fff1dc', sky: '#ffffff', earth: '#e6dace', hemi: 2.5, fog: '#dfe9f3' }, walk: { sun: 3.3, tint: new THREE.Color(1, 0.924, 0.818), sky: '#ffffff', earth: '#e6dace', hemi: 2.2, fog: '#dfe9f3' },
  evening: { sun: 0.22, tint: '#9fb4ff', sky: '#a3aed4', earth: '#66564f', hemi: 0.72, fog: '#4d4456' },
};
function Surroundings({ walking, evening, sky, onReflections }) {
  const { gl, scene, invalidate } = useThree(), dome = useRef(null), mat = useMemo(() => new THREE.ShaderMaterial(SKY), []);
  useEffect(() => {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ ...SKY, uniforms: { gain: { value: evening ? 0.8 : 1.25 }, eve: { value: evening ? 1 : 0 } } }), g = new THREE.SphereGeometry(50, 32, 16); s.add(new THREE.Mesh(g, m));
    const p = new THREE.PMREMGenerator(gl), r = p.fromScene(s, 0.01); onReflections(r.texture); p.dispose(); g.dispose(); m.dispose(); invalidate(); return () => r.dispose();
  }, [evening]);
  const S = LIGHT[evening ? 'evening' : walking ? 'walk' : 'day'];
  useEffect(() => {
    shared.uBake.value = walking || evening ? 1 : 0; shared.uEve.value = mat.uniforms.eve.value = evening ? 1 : 0;
    scene.background = null; scene.fog = new THREE.Fog(S.fog, 380, 3600); if (!walking) gl.toneMappingExposure = evening ? 1.9 : 0.92;
    gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; invalidate();
  }, [walking, evening]);
  useFrame(({ camera }) => { if (dome.current) dome.current.position.copy(camera.position); });
  return (
    <>
      <hemisphereLight color={S.sky} groundColor={S.earth} intensity={S.hemi} />
      <directionalLight position={SUN} intensity={S.sun} color={S.tint} castShadow shadow-mapSize={sky.shadow} shadow-bias={-4e-4} shadow-normalBias={0.05}
        shadow-camera-left={SHADOW.min.x - 1} shadow-camera-right={SHADOW.max.x + 1} shadow-camera-top={SHADOW.max.y + 1} shadow-camera-bottom={SHADOW.min.y - 1} shadow-camera-near={-SHADOW.max.z - 20} shadow-camera-far={-SHADOW.min.z + 5} />
      <mesh ref={dome} frustumCulled={false} renderOrder={3} /* last, and only where nothing stands in front: the clouds are costly */ material={mat}><sphereGeometry args={[1400, 32, 16]} /></mesh>
    </>
  );
}
// Gets everything ready while "Loading" is still up: shaders are built side by side, pictures and shapes are sent to the graphics chip
// in small portions. Otherwise each of them would stop the view for a moment when it first comes into sight
const pause = () => new Promise((r) => setTimeout(r)), limit = (ms) => new Promise((r) => setTimeout(r, ms));
function Ready({ house, onReady }) {
  const { gl, scene, camera, invalidate, setDpr } = useThree();
  useEffect(() => {
    let live = true;
    // Back from another app, or after the phone took the graphics memory away: draw again, since nothing else asks for it
    const again = () => { if (Q.release) { location.reload(); return; } gl.shadowMap.needsUpdate = true; invalidate(); }, back = () => { if (!document.hidden) invalidate(); };
    gl.domElement.addEventListener('webglcontextrestored', again); document.addEventListener('visibilitychange', back);
    (async () => {
      const root = house.current;
      try {
        await Promise.race([gl.compileAsync(scene, camera), limit(20000)]);
        const pictures = new Set(); root.traverse((o) => { if (o.material) for (const v of Object.values(o.material)) if (v?.isTexture && !v.isRenderTargetTexture) pictures.add(v); });
        let t = performance.now(); for (const p of pictures) { if (!live) return; gl.initTexture(p); if (performance.now() - t > 12) { await pause(); t = performance.now(); } }
        if (!live) return;
        // Draw every object once, seen or not, into a tiny picture
        const was = []; root.visible = true; root.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
        const tiny = screenLike(16, 16), before = gl.getRenderTarget(); gl.shadowMap.needsUpdate = true;
        try { gl.setRenderTarget(tiny); gl.render(scene, camera); } finally { gl.setRenderTarget(before); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } tiny.dispose(); }
        if (!live) return;
        if (Q.release) for (const p of pictures) { const i = p.image; if (i instanceof HTMLCanvasElement) i.width = i.height = 0; else if (p.isDataTexture) i.data = null; } if (Q.release) forget(); // the graphics chip has its own copy now
        if (Q.adapt) { // How long does this phone really take? Start with fewer pixels if it is slow
          const c = gl.getContext(), px = new Uint8Array(4), took = []; for (let i = 0; i < 4; i++) { const t = performance.now(); gl.render(scene, camera); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); took.push(performance.now() - t); await pause(); }
          const ms = Math.min(...took.slice(1)); if (ms > 28) { Q.dpr = ms > 60 ? Q.min : Math.max(Q.min, Q.dpr * 0.85); setDpr(Q.dpr); }
        }
      } catch (e) { console.warn('Warm-up skipped', e); }
      if (!live) return;
      root.visible = true; gl.shadowMap.needsUpdate = true; invalidate(); requestAnimationFrame(() => requestAnimationFrame(onReady));
    })();
    return () => { live = false; gl.domElement.removeEventListener('webglcontextrestored', again); document.removeEventListener('visibilitychange', back); };
  }, []);
  return null;
}
// Phones: lowers the pixel ratio when frames take too long, and raises it again when there is time to spare.
// A new ratio costs one slow frame, so a sharper picture waits until the view is at rest
function Governor() {
  const judge = useMemo(() => createGovernor(Q), []), setDpr = useThree((s) => s.setDpr), last = useRef(0), later = useRef(0);
  const set = (v) => { later.current = 0; Q.dpr = v; setDpr(v); }, size = useRef(''), told = useRef(false);
  useFrame(({ gl }, delta) => {
    const now = performance.now(), c = gl.domElement, is = c.width + 'x' + c.height, since = pace.at(now, !Q.pace || is !== size.current); size.current = is; last.current = now; if (!pace.due) return;
    const v = judge(delta > 0.25 ? 1 : since); if (v) v < Q.dpr ? set(v) : (later.current = v); size.current = c.width + 'x' + c.height;
    if (judge.spent && !told.current) { told.current = true; Q.mirrorEvery = Math.max(4, Q.mirrorEvery); remember(); }
  }, -3);
  useEffect(() => { const t = setInterval(() => { if (later.current && performance.now() - last.current > 200) set(later.current); }, 150); return () => clearInterval(t); }, []);
  return null;
}
// Mid-range and budget phones: draws the frames that are due. A frame left out keeps the last picture on the screen
function Paced() { useFrame(({ gl, scene, camera, invalidate }) => { if (pace.due) gl.render(scene, camera); else invalidate(); }, 1); return null; }
function PartWatcher({ view }) { const { gl, invalidate } = useThree(); useEffect(() => { gl.shadowMap.needsUpdate = true; invalidate(); }, [view]); return null; }

class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError(e) { return { failed: true, network: /could not load/i.test(e?.message) }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? <div className="grid h-full place-items-center p-8 text-center">{this.state.network ? <p className="max-w-sm">The house could not be downloaded. Check your internet connection and try again.<br /><button className="retry" onClick={() => location.reload()}>Try again</button></p> : <p className="max-w-sm">The 3D view could not start on this device. Turn on hardware acceleration in the browser settings, or open this page in an up-to-date Chrome, Edge or Safari.</p>}</div> : this.props.children; }
}

function App() {
  const [view, setView] = useState('whole'), [angle, setAngle] = useState('approved'), [cam, setCam] = useState(FLOOR_SHOTS.whole), [move, setMove] = useState(0), [ready, setReady] = useState(false);
  const [reflections, setReflections] = useState(null), [walking, setWalking] = useState(false), [evening, setEvening] = useState(false);
  const layer = useRef(null), control = useRef({ active: false, locked: false }), world = useMemo(() => createWorld(solids.concat(site.blockers), LEVEL, GATES), []);
  const house = useRef(null), sky = useMemo(() => ({ shadow: [Q.shadow, Q.shadow] }), []), done = useCallback(() => setReady(true), []);
  const phone = useMedia(PHONE), touch = useMedia('(pointer: coarse)');
  useEffect(() => { const stop = (e) => e.preventDefault(), on = ['gesturestart', 'gesturechange']; for (const n of on) document.addEventListener(n, stop, { passive: false }); return () => { for (const n of on) document.removeEventListener(n, stop); }; }, []); // iPhone: pinching zooms the house, not the page
  const go = (e) => { setCam(e); setMove((n) => n + 1); };
  const pickFloor = (f) => { setView(f); if (angle === 'top') go(topOf(f)); else { setAngle(f === 'whole' ? 'approved' : null); go(FLOOR_SHOTS[f]); } };
  const pickAngle = (a) => { setAngle(a); go(a === 'top' ? topOf(view) : ANGLES[a].shot); };
  const enter = () => { setView('whole'); setWalking(true); };
  const leave = () => { setWalking(false); setView('whole'); setAngle('approved'); setCam(FLOOR_SHOTS.whole); };
  return (
    <main className={['stage', walking && 'walking', evening && 'evening'].filter(Boolean).join(' ')}>
      <Guard onFail={() => setReady(true)}>
        <Canvas shadows="percentage" frameloop="demand" gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92, powerPreference: 'high-performance' }} dpr={Q.adapt ? Q.dpr : [1, 2]}
          camera={{ fov: 13.5, near: 5, far: 5000, position: [200, 22, -147] }} aria-label="3D model of the house">
          <Surroundings walking={walking} evening={evening} sky={sky} onReflections={setReflections} />
          <Suspense fallback={null}><group ref={house} visible={false}><House view={view} world={world} maxAniso={Q.aniso} reflections={reflections} /><Landscape walking={walking} evening={evening} world={world} small={Q.small} /></group>{reflections && <Ready house={house} onReady={done} />}</Suspense>
          {Q.adapt && ready && <Governor />}{Q.pace && ready && <Paced />}
          <PartWatcher view={view} />
          {walking ? <Walker world={world} control={control} /> : <><TagMover view={view} layer={layer} /><OrbitCamera shot={cam} move={move} /></>}
        </Canvas>
      </Guard>
      {!ready && <p className="loading" role="status">Loading the house…</p>}
      {walking ? <WalkUI control={control} onExit={leave} evening={evening} onEvening={() => setEvening((v) => !v)} /> : <>
        <div className="labels" ref={layer}>{tagsFor(view).map((t) => <div key={t.id} data-id={t.id} className={`tag ${t.note ? 'tag-open' : ''}`}><b>{t.name}</b>{t.size && <span>{t.size}</span>}{t.note && <em>{t.note}</em>}</div>)}</div>
        <header className="title"><h1>My home</h1><p>{touch ? 'Draft model. Drag to turn, pinch to zoom.' : 'Draft model. Drag to rotate, scroll or pinch to zoom.'}</p>{angle === 'rear' && <p>The rear side is not final.</p>}</header>
        <button className="info glass time" onClick={() => setEvening((v) => !v)} aria-pressed={evening} aria-label={evening ? 'Daylight' : 'Evening lights'}>{evening ? <Sun size={phone ? 21 : 18} /> : <Moon size={phone ? 21 : 18} />}<span>{evening ? 'Daylight' : 'Evening lights'}</span></button>
        <nav className="dock">
          <div className="first">
            <button className="enter" onClick={enter}><Footprints size={19} /> Walk inside</button>
            <div className="row glass" role="group" aria-label="Floor">{FLOORS.map(([k, n, short]) => <button key={k} aria-label={n} aria-pressed={view === k} onClick={() => pickFloor(k)}>{phone ? short : n}</button>)}</div>
          </div>
          <div className="row glass" role="group" aria-label="Camera angle">{Object.keys(ANGLES).map((k) => <button key={k} aria-label={ANGLES[k].label} aria-pressed={angle === k} onClick={() => pickAngle(k)}>{phone ? ANGLES[k].short : ANGLES[k].label}</button>)}</div>
        </nav>
      </>}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
