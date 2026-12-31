// Cheaper ways to work out the same picture
import * as THREE from 'three';
import { Q } from './quality.js';

// Soft shadow edges: three.js turns five sample points with ten sines and cosines for each pixel. Turning them all by one shared angle
// gives the same points for two. taps 1: a single sample, which the graphics chip already blends from four
export function cheaperShadows(chunk, taps) {
  const from = chunk.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'), end = ') * 0.2;', to = chunk.indexOf(end, from); if (from < 0 || to < 0) return chunk;
  const at = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653; return `vec2( ${(Math.cos(a) * r).toFixed(6)}, ${(Math.sin(a) * r).toFixed(6)} )`; });
  const soft = `float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2; vec2 cs = vec2( cos( phi ), sin( phi ) ) * radius.x; mat2 spin = mat2( cs.x, cs.y, - cs.y, cs.x );
shadow = ( ${at.map((p) => `texture( shadowMap, vec3( shadowCoord.xy + spin * ${p}, shadowCoord.z ) )`).join(' + ')} ) * 0.2;`;
  return chunk.slice(0, from) + (taps === 1 ? 'shadow = texture( shadowMap, vec3( shadowCoord.xy, shadowCoord.z ) );' : soft) + chunk.slice(to + end.length);
}
THREE.ShaderChunk.shadowmap_pars_fragment = cheaperShadows(THREE.ShaderChunk.shadowmap_pars_fragment, Q.taps);

// Leaves out what cannot be noticed on a phone screen: very faint bumps, and gloss pictures on matt surfaces that reflect nothing
export function lean(o, level = Q) {
  if (!level.relief) return o; const m = { ...o };
  if (m.normalMap && (m.normalScale?.x ?? 1) <= level.relief) { delete m.normalMap; delete m.normalScale; }
  if (m.roughnessMap && !(m.envMapIntensity > 0)) { m.roughness = (m.roughness ?? 1) * (m.roughnessMap.userData.mean ?? 1); delete m.roughnessMap; }
  return m;
}
