// Draws the house: static surfaces, movable doors, and the baked daylight on both.
import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildSolids, toWorld } from './house.js';
import { layout, facesOf, ATLAS } from './layout.js';
import { DOORS } from './physics.js';
import * as T from './textures.js';
import lightUrl from './light.png';
import fineUrl from './light-fine.png';
import light from './light.json';

export const solids = buildSolids();
const { charts } = layout(solids);
// shared by every material: bake 0 = the approved exterior lighting, 1 = baked daylight for walking
export const shared = { uBake: { value: 0 }, uLift: { value: 0.07 } };

const MAPS_CHUNK = THREE.ShaderChunk.lights_fragment_maps
  .replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', `vec3 baked = lightMapTexel.rgb;`)
  .replace('irradiance += lightMapIrradiance;', 'irradiance = mix( irradiance, baked * ( 1.0 + 1.1 * exp( - 4.5 * dot( baked, vec3( 0.3333 ) ) ) ) + uLift, uBake );')
  .replace('irradiance += getIBLIrradiance( geometryNormal );', '')
  .replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix( 0.3, clamp( dot( baked, vec3( 0.12 ) ), 0.015, 1.0 ), uBake );');
function litBy(map, m) {
  m.lightMap = map;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.fragmentShader = 'uniform float uBake; uniform float uLift;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', MAPS_CHUNK);
  };
  m.customProgramCacheKey = () => 'baked';
  return m;
}
function materials(map, aniso) {
  const plain = T.plaster(0.6), fine = T.speckle(3, 15, 0.45, 0.62), boards = T.speckle(5, 12, 0.6, 0.8);
  const std = (o) => litBy(map, new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0, shadowSide: THREE.DoubleSide, ...o }));
  const wall = (color, k = 0.22) => std({ color, ...plain, normalScale: new THREE.Vector2(k, k) });
  const set = {
    interior: wall('#f1ede6'), ceiling: wall('#f6f4ef', 0.12), greige: wall('#cdc6bf', 0.6), white: wall('#f3efea', 0.4), provisional: wall('#b9babd', 0.6), blue: wall('#b4bdd6', 0.4),
    floor: wall('#c9c3ba'),
    tile: std({ ...T.tiles(), normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 0.9 }),
    terrace: std({ ...T.terraceTiles(), normalScale: new THREE.Vector2(0.6, 0.6) }),
    step: std({ color: '#c6c2be', ...fine, envMapIntensity: 0.35 }),
    counter: std({ color: '#8c8a86', ...fine, roughness: 0.45, envMapIntensity: 0.8 }),
    charcoal: std({ color: '#837f75', ...boards }),
    dark: std({ color: '#2f2d2b', roughness: 0.7 }),
    cladding: std({ ...T.cladding(), roughness: 0.75, normalScale: new THREE.Vector2(0.7, 0.7) }),
    brick: std({ ...T.brick(), roughness: 0.95 }),
    wood: std({ ...T.wood(), roughness: 0.55, envMapIntensity: 0.35, normalScale: new THREE.Vector2(0.6, 0.6) }),
    door: std({ color: '#b0673f', ...T.grain(), envMapIntensity: 0.4, normalScale: new THREE.Vector2(0.6, 0.6) }),
    metal: std({ color: '#3c3e40', roughness: 0.42, metalness: 0.55, envMapIntensity: 0.8 }),
    frame: std({ color: '#fbfaf7', roughness: 0.35, envMapIntensity: 0.4 }),
    glass: std({ color: '#a9bdc4', transparent: true, opacity: 0.3, roughness: 0.04, envMapIntensity: 1.5, depthWrite: false }),
    tint: std({ color: '#5d727b', roughness: 0.08, metalness: 0.35, envMapIntensity: 1.1 }),
  };
  for (const m of Object.values(set)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = aniso;
  return set;
}

const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
function geometry(faces, pivot) {
  const pos = [], nor = [], uv = [], uv1 = [], idx = [];
  for (const c of faces) {
    const base = pos.length / 3, n = toWorldDir(c.n), a = [], q = c;
    for (const [s, t] of CORNERS) {
      const w = toWorld(c.o[0] + c.u[0] * s + c.v[0] * t, c.o[1] + c.u[1] * s + c.v[1] * t, c.o[2] + c.u[2] * s + c.v[2] * t);
      a.push(w); pos.push(w[0] - pivot[0], w[1] - pivot[1], w[2] - pivot[2]); nor.push(...n);
      uv.push(...(Math.abs(n[0]) > 0.5 ? [w[2], w[1]] : Math.abs(n[2]) > 0.5 ? [w[0], w[1]] : [w[0], w[2]]));
      uv1.push((q.px + 0.5 + s * (q.w - 1)) / ATLAS, (q.py + 0.5 + t * (q.h - 1)) / light.height);
    }
    const e = new THREE.Vector3(...a[1]).sub(new THREE.Vector3(...a[0])).cross(new THREE.Vector3(...a[3]).sub(new THREE.Vector3(...a[0])));
    e.dot(new THREE.Vector3(...n)) > 0 ? idx.push(base, base + 1, base + 2, base, base + 2, base + 3) : idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setIndex(idx);
  return g;
}
const toWorldDir = (n) => [n[0], n[2], n[1]];
function barGeometry(b, c) {
  const a = new THREE.Vector3(...toWorld(...b.a)), e = new THREE.Vector3(...toWorld(...b.b)), g = new THREE.BoxGeometry(b.size, b.size, a.distanceTo(e));
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.clone().sub(a).normalize())));
  g.translate((a.x + e.x) / 2, (a.y + e.y) / 2, (a.z + e.z) / 2);
  const u = new Float32Array(48); for (let i = 0; i < 24; i++) { u[i * 2] = (c.px + 0.5) / ATLAS; u[i * 2 + 1] = (c.py + 0.5) / light.height; }
  g.setAttribute('uv1', new THREE.BufferAttribute(u, 2));
  return g;
}
// Floor slabs: tile on top, painted ceiling below, plain edge
const finishOf = (b, c) => (b.material !== 'floor' ? b.material : c.n[2] > 0 ? (b.part === 'terraceSlab' ? 'terrace' : 'tile') : c.n[2] < 0 ? 'ceiling' : 'floor');

function assemble() {
  const hidden = new Set(light.hidden), groups = new Map(), bars = new Map();
  charts.forEach((c, i) => {
    const b = solids[c.solid];
    if (b.type === 'bar') { const k = `${b.part}|${b.material}`; (bars.get(k) ?? bars.set(k, []).get(k)).push(barGeometry(b, c)); return; }
    if (hidden.has(i) && !b.door && c.n[2] <= 0) return; // wall tops stay: the cut-away floor views show them
    const k = `${b.part}|${finishOf(b, c)}|${b.door ?? ''}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(c);
  });
  const out = [];
  for (const [k, faces] of groups) {
    const [part, material, door] = k.split('|'), d = door && DOORS.find((q) => `${q.id}-${q.leaf}` === door);
    const pivot = d ? toWorld(d.hinge[0], d.hinge[1], 0) : [0, 0, 0];
    out.push({ key: k, part, material, door, pivot, geometry: geometry(faces, pivot) });
  }
  for (const [k, g] of bars) { const [part, material] = k.split('|'); out.push({ key: 'bar' + k, part, material, door: '', pivot: [0, 0, 0], geometry: mergeGeometries(g) }); }
  return out;
}
// Rebuilds the high-range light texture from its two small images
function unpack(coarse, fine) {
  const w = coarse.width, h = coarse.height, read = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, w, h).data; };
  const a = read(coarse), b = read(fine), out = new Uint16Array(w * h * 4), one = THREE.DataUtils.toHalfFloat(1);
  for (let i = 0; i < out.length; i += 4) {
    if (a[i] === 0 && b[i] === 0) { out[i + 3] = one; continue; }
    const l = (a[i] * 16 + (b[i] >> 4)) / 4095, s = l * l * l * light.max * 3, r = (a[i + 1] + 42) / 510, v = (a[i + 2] + 42) / 510;
    out[i] = THREE.DataUtils.toHalfFloat(s * r); out[i + 1] = THREE.DataUtils.toHalfFloat(s * (1 - r - v)); out[i + 2] = THREE.DataUtils.toHalfFloat(s * v); out[i + 3] = one;
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true;
  return t;
}
const PARTS = {
  whole: ['base', 'ground', 'firstSlab', 'first', 'terraceSlab', 'terrace', 'roof'], ground: ['base', 'ground'], first: ['base', 'ground', 'firstSlab', 'first'],
  terrace: ['base', 'ground', 'firstSlab', 'first', 'terraceSlab', 'terrace'],
};
export function House({ view, world, maxAniso, reflections }) {
  const [coarse, fine] = useLoader(THREE.ImageLoader, [lightUrl, fineUrl]);
  const map = useMemo(() => unpack(coarse, fine), [coarse, fine]);
  const mats = useMemo(() => { return materials(map, maxAniso); }, [map, maxAniso]);
  useMemo(() => { for (const m of Object.values(mats)) if (m.envMapIntensity > 0) { m.envMap = reflections; m.needsUpdate = true; } }, [mats, reflections]);
  const pieces = useMemo(assemble, []), leaves = useRef({});
  useFrame(({ gl }) => {
    for (const d of world.doors) {
      const k = `${d.id}-${d.leaf}`, a = Math.atan2(d.closed[1] * d.open[0] - d.closed[0] * d.open[1], d.closed[0] * d.open[0] + d.closed[1] * d.open[1]);
      const e = d.openness, turn = a * (e * e * (3 - 2 * e));
      for (const m of leaves.current[k] ?? []) if (m && m.rotation.y !== turn) { m.rotation.y = turn; gl.shadowMap.needsUpdate = true; }
    }
  });
  leaves.current = {};
  return pieces.map((p) => (
    <mesh key={p.key} ref={p.door ? (m) => { if (m) (leaves.current[p.door] ??= []).push(m); } : undefined} geometry={p.geometry} material={mats[p.material]} position={p.pivot}
      visible={PARTS[view].includes(p.part)} castShadow={p.material !== 'glass'} receiveShadow={p.material !== 'glass'} dispose={null} />
  ));
}
// Average daylight around a point, used to adjust the view the way an eye does
export function daylight(p) {
  const L = [5.3, 8.6, 19.1, 29.6], h = p.z + 5.35; let z = 0; for (let i = 1; i < 4; i++) if (Math.abs(L[i] - h) < Math.abs(L[z] - h)) z = i;
  const x = Math.min(38.99, Math.max(0, (p.x + 8) / 2)), y = Math.min(25.99, Math.max(0, (p.y + 11) / 2)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  let s = 0, w = 0;
  for (const [di, dj, k] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const v = light.probes[z * 1080 + Math.min(26, j + dj) * 40 + Math.min(39, i + di)]; if (v > 0) { s += v * k; w += k; } }
  return w > 0.01 ? s / w : 0.3;
}
