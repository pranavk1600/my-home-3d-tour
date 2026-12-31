// Walk Mode on phones: hides everything that cannot be seen from the room the visitor is in. visible.json lists, for each room,
// what stays out of sight from every spot in it with all doors open. bake/visible.mjs makes that list. A name it does not know is always drawn.
import table from './visible.json';

// The garden is four places: each side of the house hides the rooms and plants of the others
export const areaOf = (place, p) => (place.room !== 'Outside' ? `${place.floor}/${place.room}` : `Outside/${p.x > 52 ? 'front' : p.x < -1 ? 'rear' : p.y < 14.75 ? 'north' : 'south'}`);
export function createCuller(scene) {
  let named = null, last = null;
  const all = () => { if (named) return named; named = []; scene.traverse((o) => { if (o.name && (o.isMesh || o.isPoints)) named.push(o); }); return named; };
  const sets = {};
  return {
    // whole: show everything for this frame, because the shadows are being redrawn. Returns true when another frame is needed
    update(place, whole) {
      const key = whole ? '' : place in table.rooms ? place : '';
      if (key !== last) { last = key; const off = key && (sets[key] ??= new Set(table.rooms[key].map((i) => table.names[i]))); for (const o of all()) o.visible = !off || !off.has(o.name); }
      return whole;
    },
    restore() { for (const o of all()) o.visible = true; last = null; },
  };
}
