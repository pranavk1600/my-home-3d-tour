// A short number that changes when any wall, opening or built-in piece changes, so a test can tell that visible.json is out of date
export function stampOf(solids) {
  const s = JSON.stringify(solids.map((q) => [q.type, q.part, q.material, q.door, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.a, q.b])); let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h;
}
