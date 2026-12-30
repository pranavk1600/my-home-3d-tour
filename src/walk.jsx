// Walk Mode: input, camera, doors and on-screen help.
import * as THREE from 'three';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { LEVEL, toWorld } from './house.js';
import { BODY, blocked, canClose, createPlayer, doorInReach, groundAt, placeOf, step, toggleDoor } from './physics.js';
import { daylight } from './model.jsx';
import { Q } from './quality.js';
import { ThumbPad } from './touch.jsx';
import { createCuller } from './visible.js';

export const STARTS = [
  { name: 'Main entrance', at: [69, 6.5, 0], yaw: Math.PI / 2 },
  { name: 'Front unit entrance', at: [68, 17.5, 0], yaw: Math.PI / 2 },
  { name: 'First floor porch', at: [44.5, 4.6, LEVEL.first], yaw: Math.PI * 0.88 },
  { name: 'Terrace', at: [40, 5, LEVEL.terrace], yaw: Math.PI * 0.8 },
];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'fast', ShiftRight: 'fast' };

const GLIDE = 38; // how fast the view follows a finger, per second: evens out jumpy touch reports without a delay that can be felt
export function Walker({ world, control }) {
  const { camera, gl, scene, invalidate } = useThree(), culler = useMemo(() => (Q.cull ? createCuller(scene) : null), [scene]), aspect = useThree((q) => q.size.width / q.size.height);
  const s = useRef(null);
  if (!s.current) s.current = { p: createPlayer(...STARTS[0].at), yaw: STARTS[0].yaw, pitch: 0.02, eye: null, view: null, place: '', stride: 0, keys: {}, hud: '', exposure: null };
  // Upright phones get a taller lens, so doorways and furniture still fit across the narrow screen
  useEffect(() => { camera.clearViewOffset(); camera.fov = aspect >= 1.2 ? 68 : Math.min(84, Math.max(68, 2 * THREE.MathUtils.radToDeg(Math.atan(0.62 / aspect)))); camera.updateProjectionMatrix(); invalidate(); }, [aspect]);
  useEffect(() => {
    const st = s.current, el = gl.domElement;
    camera.near = 0.12; camera.far = 2600; camera.rotation.order = 'YXZ'; camera.updateProjectionMatrix();
    const active = () => control.current.active;
    const turn = (dx, dy, k) => { st.yaw -= dx * k; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch - dy * k)); invalidate(); };
    const use = () => {
      const d = doorInReach(world, st.p, [-Math.sin(st.yaw), -Math.cos(st.yaw)]);
      if (d && (!d.target || canClose(world, d.id, st.p))) toggleDoor(world, d.id);
      st.hud = ''; invalidate();
    };
    const down = (e) => {
      if (!active()) return;
      if (KEYS[e.code]) { st.keys[KEYS[e.code]] = true; e.preventDefault(); invalidate(); }
      if (e.code === 'KeyE' && !e.repeat) use();
      if (e.code === 'Escape' && !document.pointerLockElement) control.current.pause();
    };
    const up = (e) => { if (KEYS[e.code]) st.keys[KEYS[e.code]] = false; };
    const clear = () => { st.keys = {}; control.current.stick = null; drag = null; invalidate(); };
    const move = (e) => { if (active() && document.pointerLockElement === el) turn(Math.max(-180, Math.min(180, e.movementX)), Math.max(-180, Math.min(180, e.movementY)), 0.0022); };
    let drag = null;
    const pd = (e) => { if (!active()) return; if (document.pointerLockElement === el) { use(); return; } if (drag) return; /* a second finger does not take over the view */ drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; el.setPointerCapture?.(e.pointerId); };
    const pm = (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy); turn(-dx, -dy, 0.0045); };
    const pu = (e) => { if (drag?.id === e.pointerId) { if (drag.far < 5 && e.type === 'pointerup') use(); drag = null; } };
    const still = (e) => e.preventDefault(); // no page scrolling, long-press menu or magnifier on the picture
    control.current.kick = invalidate;
    control.current.goTo = (i) => { const a = STARTS[i]; st.p = createPlayer(...a.at); st.p.z = groundAt(world, a.at[0], a.at[1], a.at[2]); st.yaw = a.yaw; st.pitch = 0; st.eye = null; st.view = null; st.exposure = null; invalidate(); };
    control.current.clear = clear; control.current.use = () => { if (active()) use(); };
    if (import.meta.env.VITE_TEST || import.meta.env.DEV) window.__walk = { st, world, toggleDoor, gl, camera, scene, kick: invalidate, culler, blocked, groundAt, placeOf, LEVEL };
    const on = [[window, 'keydown', down], [window, 'keyup', up], [window, 'blur', clear], [document, 'mousemove', move], [el, 'pointerdown', pd], [el, 'pointermove', pm], [el, 'pointerup', pu], [el, 'pointercancel', pu], [el, 'touchstart', still], [el, 'touchmove', still], [el, 'contextmenu', still]];
    for (const [t, n, f] of on) t.addEventListener(n, f, n.startsWith('touch') ? { passive: false } : undefined); invalidate();
    return () => { for (const [t, n, f] of on) t.removeEventListener(n, f); for (const d of world.doors) d.target = d.openness = 0; gl.toneMappingExposure = 0.92; culler?.restore(); invalidate(); };
  }, [world]);
  useFrame((_, delta) => {
    const st = s.current, p = st.p, k = control.current.active ? st.keys : {}, dt = delta > 0.25 ? 1 / 60 : Math.min(delta, 0.05); // after a rest the clock has run on
    const f = (k.f ? 1 : 0) - (k.b ? 1 : 0), r = (k.r ? 1 : 0) - (k.l ? 1 : 0), n = Math.hypot(f, r) || 1, a = Math.sin(st.yaw), b = Math.cos(st.yaw);
    const ox = p.x, oy = p.y;
    const pad = control.current.active && !f && !r ? control.current.stick : null;
    if (pad) { const m = Math.hypot(pad.x, pad.y), q = Math.min(1, m / 0.75) / (m || 1); step(world, p, [(-a * pad.y + b * pad.x) * q, (-b * pad.y - a * pad.x) * q], BODY.walk + (BODY.fast - BODY.walk) * 0.8 * Math.max(0, (m - 0.75) / 0.25), dt); }
    else step(world, p, [(-a * f + b * r) / n, (-b * f - a * r) / n], k.fast ? BODY.fast : BODY.walk, dt);
    const gone = Math.hypot(p.x - ox, p.y - oy); st.stride += gone;
    // stairs and steps are climbed smoothly
    st.eye = st.eye === null ? p.z : st.eye + (p.z - st.eye) * (1 - Math.exp(-dt * 12));
    const bob = calm() ? 0 : Math.sin(st.stride * 2.5) * 0.035 * Math.min(1, gone / Math.max(dt, 1e-4) / BODY.walk);
    camera.position.set(...toWorld(p.x, p.y, st.eye + BODY.eye + bob)); const view = (st.view ??= { yaw: st.yaw, pitch: st.pitch }), follow = Q.small ? 1 - Math.exp(-dt * GLIDE) : 1; view.yaw += (st.yaw - view.yaw) * follow; view.pitch += (st.pitch - view.pitch) * follow;
    camera.rotation.set(view.pitch, view.yaw, 0);
    const want = Math.min(7.5, Math.max(0.66, 0.66 * Math.pow(1.7 / Math.max(daylight(p), 0.03), 0.86)));
    if (st.exposure === null) st.exposure = want;
    st.exposure += (want - st.exposure) * (1 - Math.exp(-dt * 2.6)); gl.toneMappingExposure = st.exposure;
    const place = placeOf(p, LEVEL), d = doorInReach(world, p, [-a, -b]);
    let note = '';
    if (p.edge && p.x < 1 && p.y > 13 && p.y < 17.6 && p.z < 5) note = 'The outside steps here are provisional until the architect confirms them.';
    else if (p.edge && p.z < 5 && p.y < 13.2 && p.x < 13.4) note = 'The plan shows this opening, but no steps outside it.';
    const hud = { ...place, door: d ? { name: d.name, open: !!d.target, blocked: !!d.target && !canClose(world, d.id, p), provisional: !!d.provisional } : null, note };
    const key = JSON.stringify(hud); if (key !== st.hud) { st.hud = key; control.current.hud?.(hud); }
    st.place = place.floor ? `${place.floor}/${place.room}` : '';
    // Keep drawing only while something still moves. A visitor standing still costs the phone nothing
    if (f || r || pad || Math.abs(bob) > 1e-4 || Math.hypot(p.vx, p.vy) > 0.01 || p.vz || Math.abs(p.z - st.eye) > 0.002 || Math.abs(want / st.exposure - 1) > 0.004 || Math.abs(st.yaw - view.yaw) + Math.abs(st.pitch - view.pitch) > 2e-4 || world.doors.some((q) => q.openness !== q.target)) invalidate();
  }, -2);
  useFrame(() => { if (culler?.update(s.current.place, gl.shadowMap.needsUpdate)) invalidate(); }, -0.5);
  return null;
}

export function WalkUI({ control, onExit, evening, onEvening }) {
  // Kept here, so a new room name or door button never makes the 3D view update itself
  const [hud, setHud] = useState({ floor: '', room: 'Outside', door: null, note: '' });
  useLayoutEffect(() => { control.current.hud = setHud; return () => { control.current.hud = null; }; }, []);
  const [state, setState] = useState('intro'); // intro, walking, paused
  const [drag, setDrag] = useState(false), first = useRef(null), note = useRef(''), [shown, setShown] = useState('');
  const touch = useRef(window.matchMedia('(pointer: coarse)').matches).current;
  useEffect(() => { if (hud.note && hud.note !== note.current) { note.current = hud.note; setShown(hud.note); const t = setTimeout(() => { setShown(''); note.current = ''; }, 5500); return () => clearTimeout(t); } }, [hud.note]);
  const pause = () => { control.current.active = false; control.current.clear?.(); setState((v) => (v === 'walking' ? 'paused' : v)); };
  control.current.pause = pause;
  useEffect(() => {
    const change = () => { if (document.pointerLockElement) { control.current.locked = true; setDrag(false); } else if (control.current.locked) { control.current.locked = false; pause(); } };
    const fail = () => setDrag(true);
    document.addEventListener('pointerlockchange', change); document.addEventListener('pointerlockerror', fail);
    return () => { document.removeEventListener('pointerlockchange', change); document.removeEventListener('pointerlockerror', fail); control.current.active = false; control.current.locked = false; if (document.pointerLockElement) document.exitPointerLock(); };
  }, []);
  useEffect(() => { if (state !== 'walking') first.current?.focus(); }, [state]);
  const start = async (i) => {
    if (i !== undefined) control.current.goTo?.(i);
    setState('walking'); control.current.active = true; document.activeElement?.blur();
    if (touch) { setDrag(true); return; }
    try { await document.querySelector('.stage canvas').requestPointerLock(); } catch { setDrag(true); }
  };
  return (
    <>
      <div className="place" aria-live="polite"><b>{hud.room || 'Outside'}</b>{hud.floor && <span>{hud.floor}</span>}</div>
      {state === 'walking' && <>
        {!drag && <i className="dot" aria-hidden="true" />}
        {hud.door && touch && <button className="use" disabled={hud.door.blocked} onClick={() => control.current.use?.()}>{hud.door.blocked ? 'Step clear to close' : hud.door.open ? 'Close' : 'Open'}<b>{hud.door.name}</b></button>}
        {touch && <><ThumbPad control={control} /><p className="tip" aria-hidden="true">Push the pad to walk. Drag anywhere else to look.</p></>}
        {hud.door && !touch && <p className="prompt glass">{hud.door.blocked ? `Step clear to close: ${hud.door.name.toLowerCase()}` : <><kbd>E</kbd>{hud.door.open ? 'Close' : 'Open'} {hud.door.name.toLowerCase()}</>}{hud.door.provisional && <em>Outside steps provisional</em>}</p>}
        {shown && <p className="notice glass" role="status">{shown}</p>}
        {!touch && <p className="keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>walk</span><span>{drag ? 'Drag to look' : 'Mouse to look'}</span><span><kbd>Shift</kbd>faster</span><span><kbd>E</kbd>doors</span><span><kbd>Esc</kbd>pause</span></p>}
        {drag && <button className="glass leave" onClick={pause}>Pause</button>}
      </>}
      {state !== 'walking' && <div className="veil"><section className="sheet" role="dialog" aria-label="Walk Mode">
        <h2>{state === 'intro' ? 'Walk through the house' : 'Paused'}</h2>
        {touch ? <p>Push the round pad with your left thumb to walk, further to go faster. Drag anywhere else to look around. A button appears when a door or gate is close.</p> : <p>Move with W, A, S and D and look with the mouse. Hold Shift to walk faster. Press E, or click, to open a door.</p>}
        <button ref={first} className="go" onClick={() => start()}>{state !== 'intro' ? 'Continue' : 'Start walking'}</button>
        <h3>Start from</h3>
        <div className="starts">{STARTS.map((q, i) => <button key={q.name} onClick={() => start(i)}>{q.name}</button>)}</div>
        <button className="back" aria-pressed={evening} onClick={onEvening}>{evening ? 'Switch to daylight' : 'Switch to evening lights'}</button>
        <button className="back" onClick={onExit}>Back to exterior view</button>
      </section></div>}
    </>
  );
}
