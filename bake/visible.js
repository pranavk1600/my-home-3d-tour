// Stands in every spot of every room, all doors open, looks in six directions and asks the graphics chip which objects show.
// Run again on the same house, it keeps what it knows and tries other spots: each run finds a few more slivers seen through a doorway.
import * as THREE from 'three';
import { screenLike } from '../src/mirrors.jsx';
import { stampOf } from '../src/stamp.js';
import { toWorld } from '../src/house.js';
import { solids } from '../src/model.jsx';
import known from '../src/visible.json';

const STEP = 1.5, wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f) => { let v; while (!(v = f())) await wait(100); return v; };
async function run() {
  (await until(() => !document.querySelector('.loading') && document.querySelector('.enter'))).click();
  const { gl, scene, world, blocked, groundAt, placeOf, LEVEL, culler } = await until(() => window.__walk); await wait(500); culler?.restore();
  const c = gl.getContext(), objects = [], mirrors = [], target = screenLike(256, 256), cam = new THREE.PerspectiveCamera(92, 1, 0.12, 2600);
  scene.traverse((o) => { if (o.name && (o.isMesh || o.isPoints)) objects.push(o); if (o.userData.out) mirrors.push(o); });
  const hidden = []; scene.traverse((o) => { if (o.isGroup && !o.visible) { hidden.push(o); o.visible = true; } }); // evening lights count too
  const solid = (o) => !o.name.startsWith('site') && !o.material.transparent && !o.material.alphaTest && !/\|.+\|.+/.test(o.name) && o.material.depthWrite, walls = new Set(objects.filter(solid)), mats = [...new Set(objects.map((o) => o.material))], writes = mats.map((m) => m.depthWrite);
  for (const d of world.doors) d.openness = 0.5; // neither shut nor in the way
  const spots = new Map(), put = (x, y, base) => { const z = groundAt(world, x, y, base + 0.1); if (Math.abs(z - base) > 0.8 || blocked(world, x, y, z)) return false; const p = placeOf({ x, y, z }, LEVEL); if (!p.floor || p.room === 'Staircase') return true; const k = `${p.floor}/${p.room}`; (spots.get(k) ?? spots.set(k, []).get(k)).push(toWorld(x, y, z + 5.35)); return true; };
  const again = known.stamp === stampOf(solids), any = () => (Math.random() - 0.5) * STEP;
  for (const base of [LEVEL.ground, LEVEL.first, LEVEL.terrace]) {
    for (let x = -4; x <= 52; x += STEP) for (let y = -2; y <= 30; y += STEP) { if (!again) put(x, y, base); else for (let k = 0; k < 6 && !put(x + any(), y + any(), base); k++); }
    for (const d of world.doors) if (Math.abs(d.z0 - base) < 0.1) for (const s of [-1.2, -0.6, -0.1, 0.1, 0.6, 1.2]) put(d.hinge[0] + d.closed[0] * d.length / 2 + d.closed[1] * s, d.hinge[1] + d.closed[1] * d.length / 2 + d.closed[0] * s, base);
  }
  // Mirrors show the room as seen from the glass
  for (const list of spots.values()) for (const m of mirrors) { const v = new THREE.Vector3(); if (list.some((p) => { v.set(...p).sub(m.position); return v.length() < 15 && Math.abs(v.y) < 5 && v.dot(m.userData.out) > 0; })) list.push(m.position.clone().addScaledVector(m.userData.out, 0.15).toArray()); }
  const LOOK = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].map((d) => new THREE.Vector3(...d)), rooms = {}, clear = gl.autoClear; let done = 0; const total = [...spots.values()].reduce((s, l) => s + l.length, 0);
  for (const [key, list] of spots) {
    const off = again && known.rooms[key] ? new Set(known.rooms[key].map((i) => known.names[i])) : null, seen = new Set(off ? objects.map((o) => o.name).filter((n) => !off.has(n)) : []), before = seen.size;
    for (const at of list) {
      const asked = []; cam.position.set(...at);
      for (const o of objects) { o.onBeforeRender = () => { if (o.asking) { const q = c.createQuery(); asked.push([o, q]); c.beginQuery(c.ANY_SAMPLES_PASSED, q); } }; o.onAfterRender = () => { if (o.asking) c.endQuery(c.ANY_SAMPLES_PASSED); }; }
      for (const d of LOOK) {
        cam.up.set(0, d.y ? 0 : 1, d.y ? 1 : 0); cam.lookAt(cam.position.clone().add(d)); cam.updateMatrixWorld(); gl.setRenderTarget(target);
        for (const o of objects) { o.visible = walls.has(o); o.asking = false; } gl.autoClear = true; gl.render(scene, cam);
        for (const o of objects) { o.visible = o.asking = !seen.has(o.name); } for (const m of mats) m.depthWrite = false; gl.autoClear = false; gl.render(scene, cam);
        mats.forEach((m, i) => { m.depthWrite = writes[i]; });
      }
      gl.setRenderTarget(null); c.flush(); await wait(0);
      for (const [o, q] of asked) { while (!c.getQueryParameter(q, c.QUERY_RESULT_AVAILABLE)) await wait(1); if (c.getQueryParameter(q, c.QUERY_RESULT)) seen.add(o.name); c.deleteQuery(q); }
      window.__progress = `${++done}/${total}`; document.title = window.__progress;
    }
    rooms[key] = seen; (window.__found ??= {})[key] = seen.size - before;
  }
  gl.autoClear = clear; for (const o of hidden) o.visible = false;
  // An object that is never out of sight needs no entry
  const names = objects.map((o) => o.name).filter((n) => Object.values(rooms).some((s) => !s.has(n)));
  const out = { stamp: stampOf(solids), names, rooms: Object.fromEntries(Object.entries(rooms).map(([k, s]) => [k, names.flatMap((n, i) => (s.has(n) ? [] : [i]))])) };
  window.__visible = JSON.stringify(out);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([window.__visible], { type: 'application/json' })); a.download = 'visible.json'; a.click();
}
run().catch((e) => { window.__failed = e.stack; throw e; });
