// Draws the property around the house and the country beyond it. The plan is in site.js, the plants in plants.js.
import * as THREE from 'three';
import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toWorld } from './house.js';
import { buildNeighbourhood, buildSite, GATES, PLOT } from './site.js';
import { LAMP_CODE, paint, shared } from './model.jsx';
import { Q as LEVEL_OF } from './quality.js';
import { lean } from './shaders.js';
import * as P from './plants.js';
import * as T from './textures.js';

export const site = buildSite();
const lamplit = (s) => { s.uniforms.uEve = shared.uEve; s.uniforms.uLamps = shared.uLamps; s.fragmentShader = LAMP_CODE + s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance += lampLight( geometryPosition, geometryNormal );'); };
const std = (o) => { const m = new THREE.MeshStandardMaterial(lean({ roughness: 1, envMapIntensity: 0, ...o })); m.onBeforeCompile = lamplit; m.customProgramCacheKey = () => 'lamplit'; return m; };
const v2 = (k) => new THREE.Vector2(k, k);
// Leaves are lit by the crown's own normals, whichever side of a card is seen. fade: hides far trees between the orbit camera and the house
const uFade = { value: 1 };
const fadeOut = (s) => { s.uniforms.uFade = uFade; s.vertexShader = 'uniform float uFade;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 tr = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz, ey = cameraPosition.xz;
      transformed *= 1.0 - uFade * step( 60.0, length( ey ) ) * smoothstep( 0.42, 0.58, dot( normalize( tr ), normalize( ey ) ) );`); };
const aside = (m, key) => { const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base?.call(m, s, r); fadeOut(s); }; m.customProgramCacheKey = () => key; return m; };
function leafy(o, fade = false) {
  const m = std({ side: THREE.DoubleSide, alphaTest: 0.42, vertexColors: true, ...o });
  m.onBeforeCompile = (s) => {
    lamplit(s);
    // Transparent texels are black: dividing by coverage keeps leaf edges green at a distance
    if (m.map) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb /= max( diffuseColor.a, 0.05 );');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );');
    if (fade) fadeOut(s);
  };
  m.customProgramCacheKey = () => (fade ? 'leafFade' : 'leaf');
  return m;
}
function makeMaterials(aniso) {
  const lawn = T.lawn(), wood = paint('boards'), leaf = T.leaves(), stone = T.splitStone(), plain = paint('plaster', 0.8), bloom = T.blossom();
  const m = {
    lawn: std({ ...lawn, vertexColors: true, normalScale: v2(0.8) }), terrain: std({ map: T.earth().map, vertexColors: true }), pavers: std({ ...T.pavers(), normalScale: v2(0.8) }), flags: std({ ...T.flags(), normalScale: v2(0.7) }), pebbles: std({ ...T.pebbles() }),
    band: std({ color: '#6b6865', ...T.speckle(3, 26, 0.8, 0.8) }), kerb: std({ color: '#b9b3a9', ...T.speckle(3, 22, 0.8, 0.8) }), asphalt: std({ ...T.asphalt() }), paint: std({ color: '#e8e6df' }),
    wallWhite: std({ color: '#f1eee8', ...plain, normalScale: v2(0.4) }), wallDark: std({ color: '#4c4d50', ...plain, normalScale: v2(0.4) }), wallStone: std({ ...stone }), wood: std({ ...wood, color: '#e9d2bd', roughness: 0.7, normalScale: v2(0.6) }),
    metal: std({ color: '#36383b', roughness: 0.45, metalness: 0.4 }), steel: std({ color: '#c4c7ca', roughness: 0.3, metalness: 0.5 }), gold: std({ color: '#b08a4a', roughness: 0.4, metalness: 0.4 }),
    bark: std({ color: '#7d6a58', ...paint('grain'), normalScale: v2(1) }), leaf: leafy({ map: leaf }), frond: leafy({ map: T.frond(), alphaTest: 0.36 }), far: leafy({ map: leaf, alphaTest: 0.36 }, true), bloom: leafy({ map: bloom, vertexColors: false }), tuft: leafy({ alphaTest: 0 }),
    stone: std({ color: '#a39c92', ...T.speckle(2, 40, 1.4, 0.9) }), house: aside(std({ vertexColors: true }), 'houseFade'), hill: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    bulb: new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffb765', emissiveIntensity: 0.25 }), pane: aside(new THREE.MeshStandardMaterial({ color: '#4d5a63', emissive: '#ffb563', emissiveIntensity: 0, roughness: 0.4 }), 'paneFade'),
  };
  for (const q of Object.values(m)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (q[k]) q[k].anisotropy = aniso;
  return m;
}
// A box with its texture laid out in feet, so patterns keep their real size
function boxGeometry(b, pivot = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(b.x1 - b.x0, b.z1 - b.z0, b.y1 - b.y0), [x, y, z] = toWorld((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); g.translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) Math.abs(n.getX(i)) > 0.5 ? u.setXY(i, p.getZ(i), p.getY(i)) : Math.abs(n.getZ(i)) > 0.5 ? u.setXY(i, p.getX(i), p.getY(i)) : u.setXY(i, p.getX(i), p.getZ(i));
  return g.translate(-pivot[0], -pivot[1], -pivot[2]);
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(), AT = new THREE.Vector3(), C = new THREE.Color();
function instanced(geometry, material, items, { cast = false, receive = false, colour, scale, z = 0 } = {}) {
  const m = new THREE.InstancedMesh(geometry, material, items.length);
  items.forEach((q, i) => { AT.set(...toWorld(q.x, q.y, q.z ?? z)); Q.setFromAxisAngle(UP, q.turn ?? 0); scale ? ONE.set(...scale(q)) : ONE.setScalar(q.size ?? 1); m.setMatrixAt(i, M.compose(AT, Q, ONE)); if (colour) m.setColorAt(i, C.set(colour(q)).multiplyScalar(q.shade ?? 1)); });
  m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); return m;
}
const wave = (x, y) => Math.sin(x * 0.021 + 1.3) * Math.sin(y * 0.017 + 0.4) * 0.5 + Math.sin(x * 0.047 + y * 0.033) * 0.3 + Math.sin(x * 0.11 - y * 0.09) * 0.2;
function ground() {
  const w = PLOT.x1 - PLOT.x0, d = PLOT.y1 - PLOT.y0, lawn = new THREE.PlaneGeometry(w, d, 52, 43).rotateX(-Math.PI / 2).translate((PLOT.x0 + PLOT.x1) / 2 - 24, 0, (PLOT.y0 + PLOT.y1) / 2 - 14.75);
  const tint = (g, f) => { const p = g.attributes.position, u = g.attributes.uv, c = []; for (let i = 0; i < p.count; i++) { u.setXY(i, p.getX(i), p.getZ(i)); C.set(...f(p.getX(i), p.getZ(i))); c.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  tint(lawn, (x, z) => { const k = 0.8 + wave(x * 3, z * 3) * 0.12; return [k * 0.9, k, k * 0.8]; });
  // Fields: greener near the house, a patchwork of green and dry grass further out
  const far = tint(new THREE.RingGeometry(1, 2600, 90, 46).rotateX(-Math.PI / 2).translate(0, -0.25, 0), (x, z) => { const cell = Math.sin(Math.floor((x + z * 0.2) / 170) * 12.9 + Math.floor((z - x * 0.15) / 130) * 78.2) * 0.5 + 0.5, k = 0.8 + wave(x, z) * 0.16, dry = Math.min(1, Math.max(0, cell * 0.75 + wave(z, x) * 0.3)); return [k * (0.19 + dry * 0.36), k * (0.29 + dry * 0.13), k * (0.09 + dry * 0.12)]; });
  return { lawn, far };
}
// Low ranges on the horizon, like the hills around the Deccan plateau
function hills() {
  const pos = [], col = [], idx = [], N = 180;
  for (const [R, base, amp, tone, seed] of [[1500, 34, 60, [0.3, 0.4, 0.24], 0], [2050, 80, 120, [0.36, 0.44, 0.38], 4]]) { const o = pos.length / 3; for (let i = 0; i <= N; i++) { const a = (i / N) * 6.2832, f = (k, s) => Math.sin(a * k + s + seed), h = base + amp * Math.max(0, 0.32 + 0.3 * f(3, 0.7) + 0.24 * f(7, 2.1) + 0.12 * f(17, 0.3) + 0.06 * f(41, 1)); pos.push(Math.cos(a) * R, -2, Math.sin(a) * R, Math.cos(a) * (R + 160), h, Math.sin(a) * (R + 160)); col.push(...tone, ...tone); if (i < N) { const q = o + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Plain two-storey neighbours, seen only from a distance
function neighbour(kind) {
  const parts = [], panes = [], add = (list, x0, x1, y0, y1, z0, z1, c) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); C.set(c); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 24 }, () => [C.r, C.g, C.b]).flat(), 3)); list.push(g); };
  const H = kind ? 22 : 12, w = kind ? 15 : 18; add(parts, -w, w, -1, H, -12, 12, '#ffffff'); add(parts, -w - 1, w + 1, H, H + 0.7, -13, 13, '#d8d2c8'); for (const [a, b, c, d] of [[-w, w, -12, -11.5], [-w, w, 11.5, 12], [-w, -w + 0.5, -12, 12], [w - 0.5, w, -12, 12]]) add(parts, a, b, H + 0.7, H + 3.4, c, d, '#f2eee6');
  add(parts, -5, 5, H, H + 9, -5, 4, '#e4ded3'); if (kind) add(parts, -w - 1.5, w + 1.5, 10.6, 11.3, -13.5, 13.5, '#cfc8bc');
  for (let f = 0; f < (kind ? 2 : 1); f++) for (const x of [-9, 0, 9]) for (const z of [-12.1, 12.1]) add(panes, x - 2, x + 2, 3.5 + f * 10.8, 8 + f * 10.8, z - 0.1, z + 0.1, '#ffffff');
  for (let f = 0; f < (kind ? 2 : 1); f++) for (const z of [-5, 5]) for (const x of [-w - 0.1, w + 0.1]) add(panes, x - 0.1, x + 0.1, 3.5 + f * 10.8, 8 + f * 10.8, z - 2, z + 2, '#ffffff');
  return { body: mergeGeometries(parts), panes: mergeGeometries(panes) };
}
const bit = (w, h, d, y = 0, x = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const LAMP = {
  bollard: [mergeGeometries([bit(0.3, 1.6, 0.3), bit(0.36, 0.08, 0.36, 1.95)]), bit(0.24, 0.35, 0.24, 1.6)],
  wall: [mergeGeometries([bit(0.42, 0.12, 0.42, 0.42), bit(0.42, 0.12, 0.42, -0.5), bit(0.12, 0.9, 0.12, -0.45)]), bit(0.27, 0.8, 0.27, -0.38)],
  cap: [mergeGeometries([bit(0.8, 0.1, 0.8), bit(0.86, 0.12, 0.86, 0.95), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => bit(0.07, 0.85, 0.07, 0.1, a * 0.36, b * 0.36)))]), bit(0.56, 0.8, 0.56, 0.12)],
  spot: [mergeGeometries([bit(0.1, 0.3, 0.1, -0.3), bit(0.36, 0.3, 0.36)]), bit(0.26, 0.05, 0.26, 0.29)],
}; LAMP.street = LAMP.wall;

// Phones: plants are drawn in groups by area, so the ones behind the visitor or behind a wall can be left out
const byArea = (items, area) => { if (!LEVEL_OF.cull) return [items]; const m = new Map(); for (const q of items) { const k = area(q); (m.get(k) ?? m.set(k, []).get(k)).push(q); } return [...m.values()]; };
const quarter = (q) => (q.x < 5 ? 0 : q.x < 52 ? 1 : 2) + (q.y < 14.75 ? 0 : 3), sector = (q) => Math.floor(((Math.atan2(q.y - 14.75, q.x - 25) + Math.PI) / 6.2832) * 8) % 8;
function build(mats, small) {
  const root = new THREE.Group(), night = new THREE.Group(), tufts = new THREE.Group(), add = (o, to = root) => (to.add(o), o), mesh = (g, m, cast, to) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return add(q, to); };
  const { lawn, far } = ground(); mesh(lawn, mats.lawn, false); mesh(far, mats.terrain, false); const range = mesh(hills(), mats.hill, false); range.receiveShadow = false;
  const flat = ['pavers', 'flags', 'pebbles', 'band', 'asphalt', 'paint'], groups = new Map(); for (const b of site.boxes) if (!b.door) (groups.get(b.material) ?? groups.set(b.material, []).get(b.material)).push(boxGeometry(b));
  const put = (m, ...q) => (groups.get(m) ?? groups.set(m, []).get(m)).push(boxGeometry({ x0: q[0], x1: q[1], y0: q[2], y1: q[3], z0: q[4], z1: q[5] }));
  // Street in front of the property
  put('asphalt', 88, 110, -900, 900, -0.5, -0.08); put('kerb', 87.4, 88, -900, 900, -0.5, 0.18); put('kerb', 110, 110.6, -900, 900, -0.5, 0.18); put('pavers', 80.6, 87.4, 22, 41, -0.4, 0.1); put('pavers', 87.4, 88.2, 23, 40, -0.4, 0.2); put('flags', 80.6, 87.4, 9, 15, -0.4, 0.1); for (let y = -600; y < 600; y += 24) put('paint', 98.8, 99.2, y, y + 10, -0.2, -0.05);
  for (const [k, g] of groups) mesh(mergeGeometries(g), mats[k], !flat.includes(k));
  // Gates turn on their hinges
  const gates = GATES.map((g) => { const id = `${g.id}-${g.leaf}`, pivot = toWorld(g.hinge[0], g.hinge[1], 0), leaf = new THREE.Group(), by = new Map(); leaf.position.set(...pivot); for (const b of site.boxes) if (b.door === id) (by.get(b.material) ?? by.set(b.material, []).get(b.material)).push(boxGeometry(b, pivot)); for (const [k, q] of by) mesh(mergeGeometries(q), mats[k], true, leaf); add(leaf); return leaf; });
  // Plants
  const GREEN = { tree: ['#7d9a5a', '#8aa35f', '#748f56'], ashoka: ['#6f8f54', '#7a9a5a'], palm: ['#93ad66'], ornamental: ['#829f5e', '#8ca765'], shrub: ['#7f9f58', '#90ad62', '#728f54'], flower: ['#84a45c', '#93b066'] }, green = (k) => (q) => GREEN[k][Math.floor(q.turn * 10) % GREEN[k].length];
  for (const [kind, every] of Object.entries(site.plants)) {
    const s = P[kind](), tall = !['shrub', 'flower'].includes(kind); for (const items of byArea(every, quarter)) { if (s.wood) add(instanced(s.wood, mats.bark, items, { cast: true, receive: true }));
    add(instanced(s.leaf ?? s.frond, s.leaf ? mats.leaf : mats.frond, items, { cast: kind !== 'flower', receive: !tall, colour: green(kind) }));
    if (s.bloom) { const q = items.filter((e) => e.tint); if (q.length) add(instanced(s.bloom, mats.bloom, q, { receive: !tall, colour: (e) => e.tint })); }
  } }
  add(instanced(P.stone(), mats.stone, site.stones, { cast: true, receive: true, z: 0.1, colour: (q) => (q.turn > 3 ? '#ffffff' : '#d9d2c6') }));
  add(instanced(new THREE.BoxGeometry(1, 0.16, 1).translate(0, 0.02, 0), mats.kerb, site.slabs, { receive: true, scale: (q) => [q.w, 1, q.d] }));
  if (!small) { let s = 4001; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, list = []; for (let i = 0; i < 26000; i++) { const x = PLOT.x0 + 0.8 + r() * 102.4, y = PLOT.y0 + 0.8 + r() * 84.4; if (site.free(x, y, 0.35)) list.push({ x, y, turn: r() * 6.283, size: 0.8 + r() * 0.8, shade: 0.8 + r() * 0.4 }); } add(instanced(P.tuft(), mats.tuft, list, { receive: true, colour: () => '#7fa548' }), tufts); add(tufts); }
  // Lamps: fitting, lamp glass, and what they light up in the evening
  for (const [kind, [body, glass]] of Object.entries(LAMP)) { const q = site.lamps.filter((l) => l.kind === kind); if (!q.length) continue; add(instanced(body, mats.metal, q, { cast: kind === 'bollard' })); add(instanced(glass, mats.bulb, q)); }
  const beam = (map, color, opacity) => new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), soft = T.glow();
  const pools = instanced(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), beam(soft, '#ffb366', 0.34), site.lamps.filter((l) => l.radius).map((l) => ({ x: l.kind === 'cap' ? l.x - 1.5 : l.x, y: l.y, size: l.radius })), { z: 0.24 }); add(pools, night);
  const fan = beam(T.fan(), '#ffb469', 0.34); for (const w of site.washes) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), fan); q.position.set(...toWorld(w.x, w.y, w.z)); q.rotation.y = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 }[w.n]; add(q, night); }
  const halo = new THREE.BufferGeometry(), up = { bollard: 1.8, wall: 0, street: 0, cap: 0.5, spot: 0.3 }; halo.setAttribute('position', new THREE.Float32BufferAttribute(site.lamps.flatMap((l) => toWorld(l.x, l.y, l.z + up[l.kind])), 3)); add(new THREE.Points(halo, new THREE.PointsMaterial({ map: soft, color: '#ffbf7a', size: 4.6, opacity: 0.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), night); add(night);
  // Country beyond the wall
  const n = buildNeighbourhood(small), GR = ['#7c9460', '#889d64', '#748a5c', '#979f68']; const crown = P.farTree(), trunk = P.limb([0, 0, 0], [0, 7, 0], 0.6, 0.3, 5), bark = farWood(mats); for (const q of byArea(n.trees, sector)) { add(instanced(crown, mats.far, q, { colour: (t) => GR[Math.floor(t.tone * 4)], z: -0.4 })); add(instanced(trunk, bark, q, { z: -0.4 })); }
  const TONE = ['#efe6d6', '#e8d3bd', '#dfe3e2', '#ecdcae', '#e7c9b8']; for (const k of [0, 1]) { const g = neighbour(k), q = n.houses.filter((h) => h.kind === k); add(instanced(g.body, mats.house, q, { colour: (h) => TONE[Math.floor(h.tone * 5)] })); add(instanced(g.panes, mats.pane, q)); }
  let id = 0; root.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); if (o.isMesh || o.isPoints) { o.name = 'site' + id++; if (!o.material.transparent) o.renderOrder = 2; } }); for (const g of gates) g.matrixAutoUpdate = true;
  return { root, night, tufts, gates };
}
function farWood(mats) { const g = leafy({ color: '#7d6a58', alphaTest: 0, vertexColors: false }, true); g.customProgramCacheKey = () => 'woodFade'; return (mats.farWood = g); }

export const Landscape = memo(function Landscape({ walking, evening, world, small, aniso = LEVEL_OF.aniso }) {
  const mats = useMemo(() => makeMaterials(aniso), []), { root, night, tufts, gates } = useMemo(() => build(mats, small), []), { gl, invalidate } = useThree(), seen = useRef([]);
  useEffect(() => { uFade.value = walking ? 0 : 1; night.visible = evening; tufts.visible = walking; mats.bulb.emissiveIntensity = evening ? 2.2 : 0.25; mats.pane.emissiveIntensity = evening ? 0.5 : 0; invalidate(); }, [walking, evening]);
  useFrame(() => {
    GATES.forEach((g, i) => {
      const e = world.doors.find((d) => d.id === g.id && d.leaf === g.leaf).openness; if (seen.current[i] === e) return; seen.current[i] = e;
      const a = Math.atan2(g.closed[1] * g.open[0] - g.closed[0] * g.open[1], g.closed[0] * g.open[0] + g.closed[1] * g.open[1]); gates[i].rotation.y = a * (e * e * (3 - 2 * e)); if (LEVEL_OF.liveShadows || world.doors.every((d) => d.openness === d.target)) gl.shadowMap.needsUpdate = true;
    });
  }, -1);
  return <primitive object={root} dispose={null} />;
});
