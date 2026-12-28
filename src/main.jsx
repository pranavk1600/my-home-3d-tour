import * as THREE from 'three';
import gsap from 'gsap';
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Footprints, Info, X } from 'lucide-react';
import { LABELS, LEVEL, estimates, openPoints, toWorld } from './house.js';
import { createWorld } from './physics.js';
import { House, shared, solids } from './model.jsx';
import { Walker, WalkUI } from './walk.jsx';
import { earth } from './textures.js';
import './base.css';
import './walk.css';

const shot = (eye, look, fov = 26) => ({ eye: toWorld(...eye), look: toWorld(...look), fov });
const CENTRE = [25, 14.75, 13];
const ANGLES = {
  approved: { label: 'Approved view', shot: shot([224.2, -132.7, 22], [30, 14, 17], 13.8) },
  front: { label: 'Front', shot: shot([165, 14.75, 24], CENTRE) },
  north: { label: 'North side', shot: shot([25, -125, 24], CENTRE) },
  south: { label: 'South side', shot: shot([25, 155, 24], CENTRE) },
  rear: { label: 'Rear', shot: shot([-115, 14.75, 24], CENTRE) },
  top: { label: 'Top', shot: shot([25, 21, 175], [25, 18.5, 0]) },
};
const FLOOR_SHOTS = { whole: ANGLES.approved.shot, ground: shot([33, 62, 128], [25, 18.5, 0]), first: shot([33, 62, 138], [24, 18.5, 10]), terrace: shot([112, 92, 112], [27, 18, 18]) };
const FLOORS = [['whole', 'Whole house'], ['ground', 'Ground'], ['first', 'First'], ['terrace', 'Terrace']];

function OrbitCamera({ shot: e, move }) {
  const ref = useRef(null), camera = useThree((s) => s.camera), size = useThree((s) => s.size), invalidate = useThree((s) => s.invalidate), first = useRef(true);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    camera.near = 5; camera.far = 1500; camera.rotation.order = 'XYZ';
    const far = Math.max(1, 1.18 / (size.width / size.height)), look = new THREE.Vector3(...e.look), eye = new THREE.Vector3(...e.eye).sub(look).multiplyScalar(far).add(look);
    const instant = first.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches; first.current = false;
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target)), b = new THREE.Spherical().setFromVector3(eye.clone().sub(look));
    let turn = b.theta - a.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const from = c.target.clone(), fov = camera.fov, g = { t: 0 };
    const apply = () => {
      const t = g.t; c.target.lerpVectors(from, look, t);
      camera.position.setFromSpherical(new THREE.Spherical(THREE.MathUtils.lerp(a.radius, b.radius, t), THREE.MathUtils.lerp(a.phi, b.phi, t), a.theta + turn * t)).add(c.target);
      camera.fov = THREE.MathUtils.lerp(fov, e.fov, t); camera.updateProjectionMatrix(); c.update(); invalidate();
    };
    if (instant) { g.t = 1; apply(); return; }
    c.enabled = false;
    const tween = gsap.to(g, { t: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: apply, onComplete: () => { c.enabled = true; } });
    return () => { tween.kill(); c.enabled = true; };
  }, [e, move]);
  return <OrbitControls ref={ref} makeDefault enableDamping dampingFactor={0.08} minDistance={35} maxDistance={620} maxPolarAngle={Math.PI / 2 - 0.02} />;
}

const tagsFor = (view) => { const f = view === 'whole' ? 'terrace' : view, z = LEVEL[f] + (f === 'terrace' ? 4 : 3); return LABELS[f].map((e) => ({ ...e, id: `${f}-${e.name}`, at: [...e.at, z] })); };
function TagMover({ view, layer }) {
  const tags = useMemo(() => tagsFor(view).map((t) => ({ id: t.id, p: new THREE.Vector3(...toWorld(...t.at)) })), [view]), v = useMemo(() => new THREE.Vector3(), []), down = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  useFrame(({ camera, size }) => {
    const show = camera.getWorldDirection(v).angleTo(down) < Math.PI / 18;
    for (const { id, p } of tags) { const el = layer.current?.querySelector(`[data-id="${id}"]`); if (!el) continue; v.copy(p).project(camera); el.style.visibility = show && v.z < 1 ? 'visible' : 'hidden'; el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`; }
  });
  return null;
}

const SKY = {
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { gain: { value: 1 } },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; }',
  fragmentShader: `varying vec3 d; uniform float gain;
    float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
    void main(){ vec3 v = normalize(d); float u = max(v.y, 0.0);
      vec3 c = mix(vec3(0.86, 0.89, 0.93), vec3(0.36, 0.55, 0.80), pow(u, 0.55));
      float k = smoothstep(0.50, 0.78, fbm(v.xz / (u + 0.16) * 1.1)) * smoothstep(0.02, 0.22, u);
      c = mix(c, vec3(0.98), k * 0.75);
      c = mix(c, vec3(0.74, 0.69, 0.64), smoothstep(0.0, -0.03, v.y));
      gl_FragColor = vec4(c * gain, 1.0); 
      #include <colorspace_fragment>
    }`,
};
// Sun, sky, ground and reflections. Walk Mode uses the stronger sun that the baked light was made with
function Surroundings({ walking, sky, onReflections }) {
  const { gl, scene, invalidate } = useThree(), sun = useRef(null), dome = useRef(null);
  const ground = useMemo(() => { const t = earth(); return t; }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial(SKY), []);
  useEffect(() => {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ ...SKY, uniforms: { gain: { value: 1.25 } } }); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), m));
    const p = new THREE.PMREMGenerator(gl), r = p.fromScene(s, 0.01); onReflections(r.texture); p.dispose(); invalidate();
  }, []);
  useEffect(() => {
    shared.uBake.value = walking ? 1 : 0;
    scene.background = walking ? null : new THREE.Color('#dcdcee');
    scene.fog = walking ? new THREE.Fog('#d3cdc8', 260, 1000) : new THREE.Fog('#dcdcee', 420, 1100);
    gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; invalidate();
  }, [walking]);
  useFrame(({ camera }) => { if (dome.current) dome.current.position.copy(camera.position); });
  const S = walking ? { i: 3.3, c: new THREE.Color(1, 0.924, 0.818) } : { i: 1.35, c: new THREE.Color('#fff1dc') };
  return (
    <>
      <hemisphereLight args={['#ffffff', '#e6dace', 2.6]} intensity={walking ? 2.2 : 2.6} />
      <directionalLight ref={sun} position={[90, 95, -75]} intensity={S.i} color={S.c} castShadow shadow-mapSize={sky.shadow} shadow-bias={-4e-4} shadow-normalBias={0.05}
        shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={55} shadow-camera-bottom={-55} shadow-camera-near={20} shadow-camera-far={280} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[700, 64]} /><meshStandardMaterial color={walking ? '#c9bdb4' : '#c9bdb4'} map={ground.map} normalMap={ground.normalMap} roughness={1} envMapIntensity={0} /></mesh>
      <mesh ref={dome} visible={walking} frustumCulled={false} renderOrder={-1} material={mat}><sphereGeometry args={[1500, 32, 16]} /></mesh>
    </>
  );
}
function Ready({ onReady }) { const n = useRef(0), inv = useThree((s) => s.invalidate); useFrame(({ gl }) => { if (n.current < 4) { n.current++; gl.shadowMap.needsUpdate = true; inv(); if (n.current === 3) onReady(); } }); return null; }
function PartWatcher({ view }) { const { gl, invalidate } = useThree(); useEffect(() => { gl.shadowMap.needsUpdate = true; invalidate(); }, [view]); return null; }

function Notes({ onClose }) {
  return (
    <aside className="panel glass" aria-label="What is not final">
      <header className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">What is not final</h2><button className="icon" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
      <h3>Waiting for confirmation</h3>
      <ul>{openPoints.map((e) => <li key={e.title}><b>{e.title}</b><br />{e.text}</li>)}</ul>
      <h3>Estimates, not architect-approved</h3>
      <dl>{estimates.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    </aside>
  );
}
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="grid h-full place-items-center p-8 text-center"><p className="max-w-sm">The 3D view could not start on this device. Turn on hardware acceleration in the browser settings, or open this page in an up-to-date Chrome or Edge.</p></div> : this.props.children; }
}

function App() {
  const [view, setView] = useState('whole'), [angle, setAngle] = useState('approved'), [cam, setCam] = useState(FLOOR_SHOTS.whole), [move, setMove] = useState(0), [notes, setNotes] = useState(false), [ready, setReady] = useState(false);
  const [reflections, setReflections] = useState(null), [walking, setWalking] = useState(false), [hud, setHud] = useState({ floor: '', room: 'Outside', door: null, note: '' });
  const layer = useRef(null), control = useRef({ active: false, locked: false }), world = useMemo(() => createWorld(solids, LEVEL), []);
  const device = useMemo(() => { const small = window.matchMedia('(hover: none) and (pointer: coarse)').matches; return { shadow: small ? [2048, 2048] : [4096, 4096], dpr: small ? [1, 1.5] : [1, 2] }; }, []);
  const go = (e) => { setCam(e); setMove((n) => n + 1); };
  const pickFloor = (f) => { setView(f); if (angle === 'top') go(ANGLES.top.shot); else { setAngle(f === 'whole' ? 'approved' : null); go(FLOOR_SHOTS[f]); } };
  const pickAngle = (a) => { setAngle(a); go(ANGLES[a].shot); };
  const enter = () => { setNotes(false); setView('whole'); setWalking(true); };
  const leave = () => { setWalking(false); setView('whole'); setAngle('approved'); setCam(FLOOR_SHOTS.whole); };
  return (
    <main className={walking ? 'stage walking' : 'stage'}>
      <Guard>
        <Canvas shadows="percentage" frameloop={walking ? 'always' : 'demand'} gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92, powerPreference: 'high-performance' }} dpr={device.dpr}
          camera={{ fov: 13.5, near: 5, far: 1500, position: [200, 22, -147] }} aria-label="3D model of the house">
          <Surroundings walking={walking} sky={device} onReflections={setReflections} />
          <Suspense fallback={null}><House view={view} world={world} maxAniso={8} reflections={reflections} /><Ready onReady={() => setReady(true)} /></Suspense>
          <PartWatcher view={view} />
          {walking ? <Walker world={world} control={control} onHud={setHud} /> : <><TagMover view={view} layer={layer} /><OrbitCamera shot={cam} move={move} /></>}
        </Canvas>
      </Guard>
      {!ready && <p className="loading" role="status">Loading the house…</p>}
      {walking ? <WalkUI hud={hud} control={control} onExit={leave} /> : <>
        <div className="labels" ref={layer}>{tagsFor(view).map((t) => <div key={t.id} data-id={t.id} className={`tag ${t.note ? 'tag-open' : ''}`}><b>{t.name}</b>{t.size && <span>{t.size}</span>}{t.note && <em>{t.note}</em>}</div>)}</div>
        <header className="title"><h1>My home</h1><p>Draft model. Drag to rotate, scroll or pinch to zoom.</p>{(angle === 'south' || angle === 'rear') && <p>The south and rear sides are not final.</p>}</header>
        <button className="info glass" onClick={() => setNotes((n) => !n)} aria-expanded={notes}><Info size={18} /> What is not final</button>
        {notes && <Notes onClose={() => setNotes(false)} />}
        <nav className="dock">
          <div className="first">
            <button className="enter" onClick={enter}><Footprints size={19} /> Walk inside</button>
            <div className="row glass" role="group" aria-label="Floor">{FLOORS.map(([k, n]) => <button key={k} aria-pressed={view === k} onClick={() => pickFloor(k)}>{n}</button>)}</div>
          </div>
          <div className="row glass" role="group" aria-label="Camera angle">{Object.keys(ANGLES).map((k) => <button key={k} aria-pressed={angle === k} onClick={() => pickAngle(k)}>{ANGLES[k].label}</button>)}</div>
        </nav>
      </>}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
