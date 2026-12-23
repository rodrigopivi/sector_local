# CORE_33 evidence

Rodrigo asked on 22 December 2026 to bring the new places into the ordinary game.

## What changed

- `src/places.ts` holds one rule: Jerusalén, the café and the generated northern houses are on, the story and the tour included. `?jerusalen=off`, `?interiors=off` and `?north=off` turn each one off. `?pilot` keeps the older map it was built for.
- The ordinary game starts at the usual place in the plaza. Only `?north=study` and `?north=control` start in the north and give the N key.
- Rain: the ground where two old rails stood, on Moral and on Jerusalén, still counted as sheltered and would have stayed without rain. Some slanted streaks also crossed sheltered ground at the corners. Both are fixed.

## Checks

- With all three off, the map hash is `9cb1d2f7238c5153fe92dc20`, the value recorded in ENV_69 for the closed map.
- `npm test`: 1,049 tests, 1,042 pass, 0 fail, 7 skipped.
- Tests that describe the map now describe the shipped one. Five tests of the generator (GEN_02, 06, 07, 13, 32) compare against a pinned older map, so they load that map with the switches off.
- `tests/core_33.test.mjs` walks one loop in the simulation: café and back, Mercaderes, Jerusalén, Moral, San Francisco and the plaza side again.
- `places.jpg`: plain `?play` and `?campaign=opening` on WebGPU and the tour on WebGL 2, in headless Chrome on a laptop, made with `look.mjs`. No page errors or console warnings.

## Limitations

- The story was started on the new map, not played to the end there.
- Jerusalén's fronts are invented until the photographs arrive (ENV_71), and heights there are not measured.
- If Jerusalén's code fails to download, the city does not start. The café and the northern houses fall back instead.
- Nothing here was checked on a phone.

## Pending

Frame time, memory and start time with `cost.mjs`, on a quiet machine, once ENV_62, ART_22 and CORE_32 have landed.
