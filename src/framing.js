// Fits each camera shot to the screen: works out the lens and the picture offset that keep the subject inside the free area
// between the title and the controls, on any screen shape. Pure code, so the tests can check every device size.
import * as THREE from 'three';
import { toWorld } from './house.js';

const corners = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
// What must stay in the picture, in plan feet
export const SUBJECT = {
  house: [...corners(-3.5, 57, -2, 30.8, 0, 28), ...corners(22.6, 49.2, -2, 13, 28, 48)],
  ground: corners(-3.5, 57, -2, 30.8, 0, 13), first: corners(-3.5, 57, -2, 30.8, 0, 24),
  terrace: [...corners(-3.5, 52, -2, 30.8, 8, 28), ...corners(18, 49, -2, 16, 28, 43)], roof: [...corners(0, 49.2, -2, 30.8, 22, 28), ...corners(18, 49.2, -2, 16, 28, 48)],
  plot: corners(-24.5, 81, -28.5, 58.5, 0, 6),
};
const cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
// Where each corner lands, as tangents from the centre of the lens
export function extent(eye, look, points) {
  cam.position.set(...eye); cam.lookAt(...look); cam.updateMatrixWorld(); const b = [1e9, -1e9, 1e9, -1e9];
  for (const p of points) { v.set(...toWorld(...p)).applyMatrix4(cam.matrixWorldInverse); const x = v.x / -v.z, y = v.y / -v.z; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); }
  return b;
}
// free: { left, right, top, bottom } in pixels taken by the title and controls. centre: put the subject in the middle of the free area
export function frame(shot, points, W, H, free, centre) {
  const [x0, x1, y0, y1] = extent(shot.eye, shot.look, points, toWorld), fw = Math.max(80, W - free.left - free.right), fh = Math.max(80, H - free.top - free.bottom);
  const base = Math.tan(THREE.MathUtils.degToRad(shot.fov / 2)), need = Math.max(((y1 - y0) / 2) * (H / fh), ((x1 - x0) / 2) * (H / fw)), s = centre ? need : Math.max(base, need), k = H / (2 * s);
  const L = W / 2 + x0 * k, R = W / 2 + x1 * k, T = H / 2 - y1 * k, B = H / 2 - y0 * k, slot = (a, b, lo, hi) => (centre ? (a + b) / 2 - (lo + hi) / 2 : b > hi ? b - hi : a < lo ? a - lo : 0);
  const ox = slot(L, R, free.left, W - free.right), oy = slot(T, B, free.top, H - free.bottom);
  return { fov: 2 * THREE.MathUtils.radToDeg(Math.atan(s)), ox, oy, box: [L - ox, R - ox, T - oy, B - oy] };
}

const shot = (eye, look, fov = 26, subject = 'house') => ({ eye: toWorld(...eye), look: toWorld(...look), fov, subject });
const CENTRE = [25, 14.75, 18]; // high enough to keep the water tank in the picture
export const ANGLES = {
  approved: { label: 'Approved view', short: 'Main', shot: shot([224.2, -132.7, 42], [31, 14, 18.5], 18.5) },
  front: { label: 'Front', short: 'Front', shot: shot([165, 14.75, 24], CENTRE, 31) },
  north: { label: 'North side', short: 'North', shot: shot([25, -125, 24], CENTRE, 31) },
  south: { label: 'South side', short: 'South', shot: shot([25, 155, 24], CENTRE, 31) },
  rear: { label: 'Rear', short: 'Rear', shot: shot([-115, 14.75, 24], CENTRE, 31) },
  top: { label: 'Top', short: 'Top', shot: shot([28, 23.5, 215], [28, 21, 0], 26, 'plot') },
};
export const FLOOR_SHOTS = { whole: ANGLES.approved.shot, ground: shot([33, 62, 128], [25, 18.5, 0], 26, 'ground'), first: shot([33, 62, 138], [24, 18.5, 10], 26, 'first'), terrace: shot([112, 92, 112], [27, 18, 18], 26, 'terrace'), roof: shot([104, 96, 92], [25, 13.5, 31], 26, 'roof') };
// Seen from above: the whole plot, or the chosen floor. On an upright phone the plan stands up, with the front of the house at the bottom
ANGLES.top.shot.tall = toWorld(30.5, 21, 215);
export const topOf = (view) => ({ ...ANGLES.top.shot, subject: view === 'whole' ? 'plot' : view });
