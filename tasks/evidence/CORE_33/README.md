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

- Jerusalén's fronts are invented until the photographs arrive (ENV_71), and heights there are not measured.
- If Jerusalén's code fails to download, the city does not start. The café and the northern houses fall back instead.
- Nothing here was checked on a phone.

## Cost, measured 23 December 2026

Main at 91413f5, on a quiet laptop, headless Chrome, nine views. "Off" is `?jerusalen=off&interiors=off&north=off`; "on" is plain `?play`. Order: off, on, on, off. Full tables in `cost.txt`, made with `cost.mjs`. The phone rows use phone settings on the laptop, not a phone.

| | Off | On |
|---|---:|---:|
| Geometry in memory, WebGPU | 319.2 MB | 345.7 MB |
| Slowest view, 95th percentile, desktop settings | 12.1 ms | 11.1 ms |
| Slowest view, 95th percentile, phone settings, WebGPU | 10.9 ms | 10.45 ms |
| Slowest view, 95th percentile, phone settings, WebGL 2 | 12.55 ms | 13.25 ms |
| Start, desktop settings | 4.7 and 4.5 s | 4.8 and 5.0 s |
| Start, phone settings, WebGPU | 5.3 and 5.4 s | 5.8 and 5.9 s |

- Every view stays under the 16.7 ms of a 60 fps frame on this laptop.
- Two equal runs differ by up to 49%, so this cannot show a difference between the maps smaller than that. It does not prove that there is none.
- The new places add up to 13% more triangles in a view.
- Start on WebGL 2 varied from 6.2 to 13.5 s and gives no comparison.

## Shop, conversations and riding

ENV_62, ART_22 and CORE_32 were merged on 22 December 2026 and the shop was opened for everyone. All test files on the build with shop and conversations: 1,064 passed, 0 failed, 7 skipped. Rodrigo played the map before those two joined, from a list with the café, the loop, the northern houses, night and rain, the bicycle and the story, and approved it.
