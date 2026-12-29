// Draws the house: static surfaces, movable doors, and the baked daylight on both.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildSolids, LEVEL, toWorld } from './house.js';
import { buildInterior, FINISH } from './interior.js';
import { layout, facesOf, ATLAS } from './layout.js';
import { DOORS } from './physics.js';
import { EVENING_LAMPS } from './site.js';
import * as T from './textures.js';
import lightUrl from './light.png';
import fineUrl from './light-fine.png';
import furnitureUrl from './light-furniture.png';
import light from './light.json';

const interior = buildInterior();
export const solids = buildSolids().concat(interior.solids);
const { charts } = layout(solids);
// shared by every material: bake 0 = the approved exterior lighting, 1 = baked daylight for walking
export const shared = { uBake: { value: 0 }, uLift: { value: 0.07 }, uEve: { value: 0 }, uLamps: { value: EVENING_LAMPS.map(([x, y, z, d]) => new THREE.Vector4(...toWorld(x, y, z), d)) } };
// Evening lamps are worked out inside every material. Real light objects would make the page rebuild all of them at each switch
export const LAMP_CODE = `uniform float uEve; uniform vec4 uLamps[ ${EVENING_LAMPS.length} ];
vec3 lampLight( vec3 p, vec3 n ) { float s = 0.0; if ( uEve > 0.0 ) for ( int i = 0; i < ${EVENING_LAMPS.length}; i ++ ) { vec3 l = ( viewMatrix * vec4( uLamps[ i ].xyz, 1.0 ) ).xyz - p; float d = length( l ), k = clamp( 1.0 - pow( d / uLamps[ i ].w, 4.0 ), 0.0, 1.0 ); s += max( dot( n, l / d ), 0.0 ) * k * k / max( d * d, 1.0 ); } return s * uEve * 75.0 * vec3( 1.0, 0.479, 0.162 ); }
`;
// Evening: open surfaces turn dim and blue, sheltered ones keep a warm lamp glow. The daylight picture does not change
const DUSK = 'float bl = dot( baked, vec3( 0.3333 ) ); float open = smoothstep( 0.95, 1.95, bl ); baked = mix( baked, mix( vec3( bl ), baked, 0.3 + 0.7 * open ) * 0.4 / ( bl + 0.35 ) * mix( vec3( 1.5, 0.98, 0.56 ), vec3( 0.42, 0.52, 0.82 ), open ), uEve );';
const dusk = (l) => (0.4 * l) / (l + 0.35);

const MAPS_CHUNK = THREE.ShaderChunk.lights_fragment_maps
  .replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', `vec3 baked = lightMapTexel.rgb;`)
  .replace('irradiance += lightMapIrradiance;', DUSK + ' irradiance = mix( irradiance, baked * ( 1.0 + 1.1 * exp( - 4.5 * dot( baked, vec3( 0.3333 ) ) ) ) + uLift, uBake ); irradiance += lampLight( geometryPosition, geometryNormal );')
  .replace('irradiance += getIBLIrradiance( geometryNormal );', '')
  .replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix( 0.3, clamp( dot( baked, vec3( 0.12 ) ), 0.015, 1.0 ), uBake );');
function litBy(map, m) {
  m.lightMap = map;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.fragmentShader = 'uniform float uBake; uniform float uLift;\n' + LAMP_CODE + s.fragmentShader.replace('#include <lights_fragment_maps>', MAPS_CHUNK);
  };
  m.customProgramCacheKey = () => 'baked';
  return m;
}
// South elevation: that side never sees the sun, so the baked sky light also gives its recesses soft shade in the exterior views
function shaded(map, m) {
  litBy(map, m); const base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace('irradiance = mix( irradiance,', 'irradiance = mix( irradiance * mix( 0.5, 1.38, smoothstep( 0.0, 1.0, dot( baked, vec3( 0.3333 ) ) / 2.4 ) ),'); };
  m.customProgramCacheKey = () => 'shaded';
  return m;
}
// Furniture carries its baked light on each vertex instead of in the texture
const VERTEX_CHUNK = MAPS_CHUNK.replace('#ifdef USE_LIGHTMAP', '#if 1').replace('vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );', '').replace('vec3 baked = lightMapTexel.rgb;', 'vec3 baked = vBaked;');
function litByVertex(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = 'attribute vec3 aBaked; varying vec3 vBaked;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBaked = aBaked;');
    s.fragmentShader = 'uniform float uBake; uniform float uLift; varying vec3 vBaked;\n' + LAMP_CODE + s.fragmentShader.replace('#include <lights_fragment_maps>', VERTEX_CHUNK);
  };
  m.customProgramCacheKey = () => 'furniture';
  return m;
}
// Each interior texture is drawn once and shared by every material that uses it
const painted = {};
const paint = (name, ...args) => (painted[name + JSON.stringify(args)] ??= T[name](...args));
// Interior finishes. light joins each one to its baked light
function finishes(light) {
  const c = (k) => '#' + FINISH[k], std = (o) => light(new THREE.MeshPhysicalMaterial({ roughness: 1, envMapIntensity: 0, shadowSide: THREE.DoubleSide, ...o })), n = (k) => new THREE.Vector2(k, k);
  const cloth = paint('weave', 1.2, 64), rough = paint('weave', 1.6, 40, 3), timber = paint('walnut'), pale = paint('marble'), warm = paint('marble', [221, 205, 180], [186, 160, 124], 5), fine = paint('speckle', 3, 6, 0.3, 1);
  const fabric = (k, t = cloth) => std({ color: c(k), ...t, normalScale: n(0.55), specularIntensity: 0.25, sheen: 0.35, sheenRoughness: 0.6, sheenColor: '#fff2dd' });
  const lacquer = (k) => std({ color: c(k), ...fine, roughness: 0.42, specularIntensity: 0.5, envMapIntensity: 0.35, normalScale: n(0.1) });
  const metal = (k, rough = 0.28, env = 1.3) => std({ color: c(k), roughness: rough, metalness: 0.85, envMapIntensity: env });
  const glow = (color, k) => light(new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: color, emissiveIntensity: k, envMapIntensity: 0 }));
  return {
    linen: fabric('linen'), ivory: fabric('ivory'), taupe: fabric('taupe'), weave: fabric('weave', rough), drape: std({ color: '#efe5d4', ...cloth, normalScale: n(0.3), side: THREE.DoubleSide, specularIntensity: 0.2 }),
    timber: std({ color: '#ffffff', ...timber, roughness: 0.55, specularIntensity: 0.35, envMapIntensity: 0.25, normalScale: n(0.3) }), darkwood: std({ color: '#7d5a41', ...timber, roughness: 0.6, specularIntensity: 0.2, normalScale: n(0.3) }), planks: std({ ...paint('planks'), specularIntensity: 0.4, envMapIntensity: 0.35, normalScale: n(0.4) }),
    marble: std({ ...pale, envMapIntensity: 0.6, normalScale: n(0.1) }), stone: std({ ...warm, envMapIntensity: 0.4, normalScale: n(0.1) }), granite: std({ ...paint('granite'), envMapIntensity: 0.6, normalScale: n(0.1) }),
    cream: lacquer('cream'), beige: lacquer('beige'), plasterboard: std({ color: c('plasterboard'), specularIntensity: 0.3 }), gold: metal('gold'), black: std({ color: c('black'), roughness: 0.35, specularIntensity: 0.4, envMapIntensity: 0.25 }), steel: metal('steel', 0.36, 1.1),
    ceramic: std({ color: c('ceramic'), roughness: 0.12, envMapIntensity: 0.7 }), mirror: metal('mirror', 0.04, 1.5), screen: std({ color: c('screen'), roughness: 0.08, envMapIntensity: 0.6 }), leaf: std({ color: c('leaf'), roughness: 0.6, specularIntensity: 0.4, side: THREE.DoubleSide }), soil: std({ color: c('soil') }), pot: std({ color: c('pot'), ...fine, roughness: 0.8, normalScale: n(0.3) }),
    bathTile: std({ ...paint('wallTile'), envMapIntensity: 0.5, normalScale: n(0.4) }), bathFloor: std({ ...paint('wallTile', 1, 1, [186, 172, 152]), roughness: 0.9, normalScale: n(0.5) }), books: std({ color: c('books'), roughness: 0.8 }),
    rug: std({ map: paint('rug'), normalMap: rough.normalMap, normalScale: n(0.5), specularIntensity: 0.1 }), artA: std({ map: paint('artwork', 'A'), roughness: 0.8 }), artB: std({ map: paint('artwork', 'B'), roughness: 0.8 }), om: std({ map: paint('omDisc'), roughness: 0.5 }), jaali: std({ map: paint('jaali'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, specularIntensity: 0.3 }),
    rcc: std({ color: c('rcc'), ...fine, normalScale: n(0.6) }), steelBlue: std({ color: c('steelBlue'), roughness: 0.45, specularIntensity: 0.5, envMapIntensity: 0.35 }), railBlue: std({ color: c('railBlue'), roughness: 0.45, specularIntensity: 0.5, envMapIntensity: 0.35 }),
    tankWhite: std({ color: c('tankWhite'), roughness: 0.42, specularIntensity: 0.5, envMapIntensity: 0.3 }), tankLabel: std({ color: c('tankLabel'), map: paint('tankMark'), transparent: true, depthWrite: false, roughness: 0.42, specularIntensity: 0.5, envMapIntensity: 0.3 }), pvc: std({ color: c('pvc'), roughness: 0.5, specularIntensity: 0.4, envMapIntensity: 0.25 }), lagging: std({ color: c('lagging'), roughness: 0.9 }), valve: std({ color: c('valve'), roughness: 0.5, specularIntensity: 0.4 }),
    tubeGlass: std({ color: c('tubeGlass'), roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1 }), galv: metal('galv', 0.42, 1),
    led: glow('#ffc987', 1.6), shade: glow('#ffcf95', 0.75), glass: std({ color: '#cfdcdc', transparent: true, opacity: 0.18, roughness: 0.04, envMapIntensity: 0.9, depthWrite: false }),
  };
}
function materials(map, aniso) {
  const plain = T.plaster(0.6), fine = T.speckle(3, 15, 0.45, 0.62), boards = T.speckle(5, 12, 0.6, 0.8);
  const std = (o) => litBy(map, new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0, shadowSide: THREE.DoubleSide, ...o }));
  const wall = (color, k = 0.22) => std({ color, ...plain, normalScale: new THREE.Vector2(k, k) });
  // Outside doors: light walnut leaves in dark frames. Little surface sheen, so it stays brown when the view brightens indoors
  const satin = (color, grain = T.grain()) => litBy(map, new THREE.MeshPhysicalMaterial({ color, ...grain, roughness: 0.9, specularIntensity: 0.12, envMapIntensity: 0, shadowSide: THREE.DoubleSide, normalScale: new THREE.Vector2(0.25, 0.25) }));
  const walnut = paint('walnut');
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
    walnut: satin('#ffffff', walnut), walnutPanel: satin('#d2c6be', walnut), chocolateTrim: satin('#4a2513'),
    metal: std({ color: '#3c3e40', roughness: 0.42, metalness: 0.55, envMapIntensity: 0.8 }),
    frame: std({ color: '#fbfaf7', roughness: 0.35, envMapIntensity: 0.4 }),
    glass: std({ color: '#a9bdc4', transparent: true, opacity: 0.3, roughness: 0.04, envMapIntensity: 1.5, depthWrite: false }),
    tint: std({ color: '#5d727b', roughness: 0.08, metalness: 0.35, envMapIntensity: 1.1 }),
  };
  const south = (o, k) => shaded(map, new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0, shadowSide: THREE.DoubleSide, ...o, normalScale: new THREE.Vector2(k, k) }));
  Object.assign(set, { southWhite: south({ color: '#f6f4f0', ...plain }, 0.35), southGrey: south({ color: '#cbcac9', ...plain }, 0.5), southCharcoal: south({ color: '#6b6d70', ...plain }, 0.45), blueGrey: south({ color: '#9ba7bc', ...plain }, 0.3), teak: south({ ...T.boards(), roughness: 0.75 }, 0.6) });
  const house = { ...set }; Object.assign(set, finishes((m) => litBy(map, m)), house); set.stair = std({ ...T.marble([214, 205, 191], [170, 152, 130], 5), envMapIntensity: 0.4, normalScale: new THREE.Vector2(0.1, 0.1) });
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
const finishOf = (b, c) => (b.material === 'step' && b.part !== 'base' ? 'stair' : b.material !== 'floor' ? b.material : c.n[2] > 0 ? (b.part === 'terraceSlab' ? 'terrace' : 'tile') : c.n[2] < 0 ? 'ceiling' : 'floor');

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
function furnish(image) {
  const c = document.createElement('canvas'); c.width = image.width; c.height = image.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let at = 0;
  for (const p of interior.pieces) { const n = p.geometry.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = (d[(at + Math.floor(i / 3)) * 4 + (i % 3)] / 255) ** 3 * light.max; at += n; p.geometry.setAttribute('aBaked', new THREE.BufferAttribute(a, 3)); }
  return interior.pieces;
}
// Real reflections, for the closest mirror in view only: each one draws the room a second time
function Mirrors() {
  const { camera } = useThree(), group = useMemo(() => {
    const g = new THREE.Group();
    for (const m of interior.mirrors) { const r = new Reflector(m.circle ? new THREE.CircleGeometry(m.w / 2, 48) : new THREE.PlaneGeometry(m.w, m.h), { textureWidth: 768, textureHeight: 768, clipBias: 0.002 }); r.material.fragmentShader = r.material.fragmentShader.replace('blendOverlay( base.rgb, color )', 'base.rgb * 0.92'); /* plain glass: the stock tint clips bright rooms */ r.position.set(...m.at); r.rotation.y = m.turn; r.visible = false; r.userData.out = new THREE.Vector3(Math.sin(m.turn), 0, Math.cos(m.turn)); g.add(r); }
    return g;
  }, []), v = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    let best = null, near = 15; camera.getWorldDirection(look);
    if (shared.uBake.value === 1) for (const r of group.children) { v.copy(r.position).sub(camera.position); const d = v.length(); if (d < near && Math.abs(v.y) < 5 && v.dot(r.userData.out) < 0 && (d < 3 || v.dot(look) / d > 0.45)) { near = d; best = r; } }
    for (const r of group.children) r.visible = r === best;
  });
  useEffect(() => () => { for (const r of group.children) { r.dispose(); r.geometry.dispose(); } }, [group]);
  return <primitive object={group} />;
}
const PARTS = {
  roof: ['base', 'ground', 'firstSlab', 'first', 'terraceSlab', 'terrace', 'roof'],
  whole: ['base', 'ground', 'firstSlab', 'first', 'terraceSlab', 'terrace', 'roof'], ground: ['base', 'ground'], first: ['base', 'ground', 'firstSlab', 'first'],
  terrace: ['base', 'ground', 'firstSlab', 'first', 'terraceSlab', 'terrace'],
};
// A dropped connection, common on phones, must not leave the page on "Loading": each picture is tried four times
class PatientLoader extends THREE.ImageLoader {
  load(url, done, progress, fail) {
    const attempt = (n) => super.load(n && !url.startsWith('data:') ? `${url}${url.includes('?') ? '&' : '?'}retry=${n}` : url, done, progress, (e) => (n < 3 ? setTimeout(attempt, 400 * (n + 1), n + 1) : fail?.(e)));
    return attempt(0);
  }
}
export function House({ view, world, maxAniso, reflections }) {
  const [coarse, fine, vertices] = useLoader(PatientLoader, [lightUrl, fineUrl, furnitureUrl]);
  const furniture = useMemo(() => furnish(vertices), [vertices]), soft = useMemo(() => finishes(litByVertex), []);
  const map = useMemo(() => unpack(coarse, fine), [coarse, fine]);
  const mats = useMemo(() => { return materials(map, maxAniso); }, [map, maxAniso]);
  useMemo(() => { for (const m of Object.values(mats)) if (m.envMapIntensity > 0) { m.envMap = reflections; m.needsUpdate = true; } }, [mats, reflections]);
  useMemo(() => { for (const m of Object.values(soft)) { for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = maxAniso; if (m.envMapIntensity > 0) { m.envMap = reflections; m.needsUpdate = true; } } }, [soft, reflections, maxAniso]);
  const pieces = useMemo(assemble, []), leaves = useRef({});
  useFrame(({ gl }) => {
    for (const d of world.doors) {
      const k = `${d.id}-${d.leaf}`;
      if (d.slide) {
        const q = d.openness, s = q * q * (3 - 2 * q), [x, , z] = toWorld(d.hinge[0] + d.slide[0] * s, d.hinge[1] + d.slide[1] * s, 0);
        for (const m of leaves.current[k] ?? []) if (m && (m.position.x !== x || m.position.z !== z)) { m.position.set(x, 0, z); gl.shadowMap.needsUpdate = true; }
        continue;
      }
      const a = Math.atan2(d.closed[1] * d.open[0] - d.closed[0] * d.open[1], d.closed[0] * d.open[0] + d.closed[1] * d.open[1]);
      const e = d.openness, turn = a * (e * e * (3 - 2 * e));
      for (const m of leaves.current[k] ?? []) if (m && m.rotation.y !== turn) { m.rotation.y = turn; gl.shadowMap.needsUpdate = true; }
    }
  });
  leaves.current = {};
  const lit = (m) => m !== 'glass' && m !== 'led' && m !== 'shade';
  return <>{pieces.map((p) => (
    <mesh key={p.key} ref={p.door ? (m) => { if (m) (leaves.current[p.door] ??= []).push(m); } : undefined} geometry={p.geometry} material={mats[p.material]} position={p.pivot}
      visible={PARTS[view].includes(p.part)} castShadow={lit(p.material)} receiveShadow={p.material !== 'glass'} dispose={null} />
  ))}{furniture.map((p) => <mesh key={'f' + p.key} geometry={p.geometry} material={soft[p.material]} visible={PARTS[view].includes(p.part)} castShadow={lit(p.material)} receiveShadow={lit(p.material)} dispose={null} />)}<Mirrors /></>;
}
// Average daylight around a point, used to adjust the view the way an eye does
export const daylight = (p) => (shared.uEve.value ? dusk(probe(p)) * 1.35 : probe(p));
function probe(p) {
  if (p.z > LEVEL.terrace + 9) return 2; // the upper roofs are in the open; the probes below them are not
  const L = [5.3, 8.6, 19.1, 29.6], h = p.z + 5.35; let z = 0; for (let i = 1; i < 4; i++) if (Math.abs(L[i] - h) < Math.abs(L[z] - h)) z = i;
  const x = Math.min(38.99, Math.max(0, (p.x + 8) / 2)), y = Math.min(25.99, Math.max(0, (p.y + 11) / 2)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  let s = 0, w = 0;
  for (const [di, dj, k] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const v = light.probes[z * 1080 + Math.min(26, j + dj) * 40 + Math.min(39, i + di)]; if (v > 0) { s += v * k; w += k; } }
  return w > 0.01 ? s / w : 0.3;
}
