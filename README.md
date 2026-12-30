# My home 3D

Requires Node.js 22 or newer.

    npm install
    npm run dev      # open the address it prints
    npm run build    # writes dist/index.html, one self-contained page
    npm test         # walks every route and checks collision

- `src/house.js` holds all house measurements, in feet, and builds every wall, opening, stair and finish.
- `src/physics.js` is movement, collision and doors. `src/walk.jsx` is Walk Mode. `src/main.jsx` is the page and exterior view.
- `src/site.js` is the plan of the property: compound wall, gates, paving, planting and lights. `src/plants.js` builds the plants and `src/landscape.jsx` draws it all, with the street, trees and hills beyond. None of it touches the house or its baked light, so it can change without running the baker.
- `src/framing.js` holds the camera shots and fits each one to the screen. `src/responsive.css` holds the desktop, tablet and phone layouts, and `src/touch.jsx` is the thumb pad for walking. `test-responsive.mjs` checks that every view fits on every screen size.
- `src/quality.js` picks a quality level (computers: always full; phones: high, mid or low) and adjusts the sharpness on phones to how fast they draw. Add `?quality=low`, `mid`, `high` or `desktop` to the address to try one. `src/mirrors.jsx` draws the mirrors.
- `src/visible.json` lists what cannot be seen from each room, so phones can skip it. **Make it again after changing walls, openings, furniture or the garden**: run `npm run dev`, open `/bake/visible.html?quality=mid`, wait about 3 minutes and save the download as `src/visible.json`. Doing it twice makes it more exact. `npm test` fails if the house has changed since.
- `bake/` makes the indoor daylight. Run it again after changing walls, windows or doors (needs gcc, Python, numpy and Pillow):

      node bake/export.mjs
      gcc -O3 -march=native -ffast-math -fopenmp bake/bake.c -o bake/bake -lm
      ./bake/bake 100 && python3 bake/finish.py draft && ./bake/bake 1024 bake/cache.bin && python3 bake/finish.py
