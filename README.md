# My home 3D

Requires Node.js 22 or newer.

    npm install
    npm run dev      # open the address it prints
    npm run build    # writes dist/index.html, one self-contained page
    npm test         # walks every route and checks collision

- `src/house.js` holds all house measurements, in feet, and builds every wall, opening, stair and finish.
- `src/physics.js` is movement, collision and doors. `src/walk.jsx` is Walk Mode. `src/main.jsx` is the page and exterior view.
- `bake/` makes the indoor daylight. Run it again after changing walls, windows or doors (needs gcc, Python, numpy and Pillow):

      node bake/export.mjs
      gcc -O3 -march=native -ffast-math -fopenmp bake/bake.c -o bake/bake -lm
      ./bake/bake 100 && python3 bake/finish.py draft && ./bake/bake 1024 bake/cache.bin && python3 bake/finish.py
