// Real reflections, for the closest mirror in view only. Each one is a picture of the room taken from behind the glass and framed
// exactly by the mirror. Such a picture depends on where the visitor stands, not on where they look, so turning round costs nothing.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { pace, Q } from './quality.js';

// A target that takes the same colours as the screen, so every material draws into it with the shader it already has.
// With an ordinary target three.js builds a second shader for each material, which froze phones for seconds
export function screenLike(w, h, samples = 0) {
  const t = new THREE.WebGLRenderTarget(w, h, { samples, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', generateMipmaps: false });
  t.isXRRenderTarget = true; return t;
}
const GLASS = {
  toneMapped: false,
  vertexShader: 'varying vec2 at; void main() { at = vec2( 1.0 - uv.x, uv.y ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
  fragmentShader: 'uniform sampler2D room; varying vec2 at; void main() { gl_FragColor = vec4( texture2D( room, at ).rgb * 0.963, 1.0 ); }',
};
export function Mirrors({ list, shared, world }) {
  const { camera, gl, scene, invalidate } = useThree(), tick = useRef(0), eye = useMemo(() => new THREE.PerspectiveCamera(), []);
  const group = useMemo(() => {
    const g = new THREE.Group();
    for (const m of list) {
      const k = Q.mirror / Math.max(m.w, m.h), r = new THREE.Mesh(m.circle ? new THREE.CircleGeometry(m.w / 2, 48) : new THREE.PlaneGeometry(m.w, m.h), new THREE.ShaderMaterial({ ...GLASS, uniforms: { room: { value: null } } }));
      r.position.set(...m.at); r.rotation.y = m.turn; r.visible = false;
      Object.assign(r.userData, { w: m.w, h: m.h, out: new THREE.Vector3(Math.sin(m.turn), 0, Math.cos(m.turn)), side: new THREE.Vector3(Math.cos(m.turn), 0, -Math.sin(m.turn)), size: [Math.round(m.w * k), Math.round(m.h * k)], from: new THREE.Vector3(1e9, 0, 0), look: null, tick: -99, target: null });
      g.add(r);
    }
    return g;
  }, [list]), v = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), []);
  const draw = (r) => {
    const u = r.userData, d = Math.max(0.05, v.copy(camera.position).sub(r.position).dot(u.out)), x = v.dot(u.side), y = v.y, near = d + 0.002, s = near / d;
    u.target ??= screenLike(...u.size, Q.samples); r.material.uniforms.room.value = u.target.texture;
    eye.position.copy(r.position).addScaledVector(u.side, x).addScaledVector(u.out, -d); eye.position.y += y; eye.rotation.y = r.rotation.y + Math.PI; eye.near = near; eye.far = camera.far;
    eye.projectionMatrix.makePerspective((x - u.w / 2) * s, (x + u.w / 2) * s, (u.h / 2 - y) * s, (-u.h / 2 - y) * s, near, camera.far); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const before = gl.getRenderTarget(); r.visible = false; gl.setRenderTarget(u.target); gl.render(scene, eye); gl.setRenderTarget(before); r.visible = true;
  };
  useFrame(() => {
    if (!pace.due) return; let best = null, near = 15; tick.current++; camera.getWorldDirection(look);
    if (shared.uBake.value === 1 && camera.near < 1) for (const r of group.children) { v.copy(r.position).sub(camera.position); const d = v.length(); if (d < near && Math.abs(v.y) < 5 && v.dot(r.userData.out) < 0 && (d < 3 || v.dot(look) / d > 0.45)) { near = d; best = r; } }
    for (const r of group.children) r.visible = r === best;
    if (!best) return;
    const u = best.userData, state = `${shared.uEve.value}|${world.doors.reduce((s, d) => s + d.openness, 0).toFixed(3)}`, light = gl.toneMappingExposure;
    if (u.look === state && Math.abs(light / u.light - 1) < 0.04 && u.from.distanceToSquared(camera.position) < 1e-5) return;
    if (u.look !== null && tick.current - u.tick < Q.mirrorEvery) { invalidate(); return; } // soon, not now
    u.look = state; u.light = light; u.from.copy(camera.position); u.tick = tick.current; draw(best);
  });
  useEffect(() => () => { for (const r of group.children) { r.userData.target?.dispose(); r.userData.target = null; r.userData.look = null; r.geometry.dispose(); r.material.dispose(); } }, [group]);
  return <primitive object={group} />;
}
