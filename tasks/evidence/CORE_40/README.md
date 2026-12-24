# CORE_40 • One copy of the repeated parts of houses

23 December 2026

**The 648 generated houses now share their repeated parts. City geometry falls by 129 MB in the page and by the same on the graphics card after a full lap, and the picture is the same. It costs about 10 % more draws. Frame time on a laptop did not clearly change.** It is in the ordinary game on every street that `drawStreets` builds. `?parts=baked` gives each house its own copies again, for comparison.

![Day, WebGPU. Left: a copy in each house. Right: shared](day.jpg)

![Night and rain, WebGL 2. Left: a copy in each house. Right: shared](night-rain-webgl.jpg)

## What takes the memory

`kinds.mjs` draws all 648 houses again and books each vertex to the function that asked for it: 150 MB in all. "Shared" is 44 bytes for each piece shown.

| Kind of part | Copies | MB baked | MB shared | Shared now |
|---|---:|---:|---:|---|
| Plain and iron boxes: goods on shelves, joinery, balusters, cornices | 87,000 | 87.5 | 4.0 | yes, except under a lit fanlight |
| Timber balcony of DCC_14, 79 houses | 26,000 | 32.6 | 2.5 | yes |
| Stone doorways of DCC_15, 122 houses | 1,300 | 11.9 | 0.6 | yes |
| Cut stone around openings | 16,000 | 8.3 | – | no: its shading follows the opening beside it |
| Flowers and leaves, 96 houses | 17,600 | 4.0 | 0.8 | no |
| Flat bars and boards, one face each | 24,000 | 4.0 | 1.0 | no |
| Raised door panels | 4,100 | 1.7 | 0.2 | no |
| Glass | 2,700 | 0.5 | 0.1 | no |

The surprise is the first row. Plain boxes weigh more than twice as much as the balconies. Goods on shop shelves alone are 20 MB.

## How it works

- `src/houseParts.ts` cuts every part into pieces of at most six quads and keeps each piece once, in a small picture of 0.5 MB.
- A street holds 44 bytes for each piece it shows: place, direction, stretch, colour and height of the doorstep. The vertex shader does the sums that `streetBatch` did, including normals under uneven stretch.
- **One extra draw for a street and one for each shadow layer it is in, however many kinds of part there are.** One instanced mesh for each kind would have needed about 19 for the balcony and doorway alone.
- No instance matrices are used, so the 16 KiB limit of WebGL 2 uniform blocks does not apply.
- A new part made in Blender needs no work here: `StreetBatch.form` shares it. The shelf has room for 672 pieces and uses 131 today. It stops with a clear message when full.
- **From afar:** when the player is more than 70 m from a street, parts smaller than 25 cm in every direction are left out, 6 to 25 % of the pieces of a street.
- Collision and layout are untouched. The northern houses of GEO_08 keep their own copies, because their height follows the slope at every vertex.

## Same picture

`same.mjs`, 960 × 540: doors and upper floors of every house type on all five groups of streets, long views, and four views from 70 m and more. The baked build was taken twice to measure the noise. Rain and people were hidden, the wet ground was not.

| | Views | Differ | Largest share of pixels changed |
|---|---:|---:|---:|
| Day, WebGPU | 74 | 0 | 0.04 % |
| Day, WebGL 2 | 74 | 0 | 0.04 % |
| Night and rain, WebGL 2 | 74 | 0 | 0.53 %, noise 0.51 % |

A view differs when more than twice the noise plus 0.05 % of the pixels change by more than 12 steps of 255. A few single pixels on edges do change strongly. Night on WebGPU was not compared.

## Memory

| | Baked | Shared |
|---|---:|---:|
| Geometry held in the page, WebGPU | 594 MB | 465 MB |
| Geometry held in the page, WebGL 2 | 590 MB | 461 MB |
| On the card after one lap of all streets, WebGPU | 595 MB | 466 MB |
| On the card after one lap of all streets, WebGL 2 | 555 MB | 425 MB |
| Calle Jerusalén and its cross streets | 29.9 MB | 4.9 MB |
| The other four groups of streets | 132.7 MB | 28.3 MB |

On Jerusalén the balconies and doorways alone saved 8.1 MB, boxes the other 17. The lap figures leave out the 0.5 MB picture of parts.

## Draws and triangles

One lap at phone settings, about 10,200 frames (`tasks/evidence/ENV_87/loop.mjs`):

| | Triangles median / 95 % | Draws median / 95 % |
|---|---:|---:|
| WebGPU baked | 2.98 / 6.01 M | 194 / 362 |
| WebGPU shared | 2.97 / 5.99 M | 213 / 387 |
| WebGL 2 baked | 2.98 / 5.99 M | 194 / 363 |
| WebGL 2 shared | 2.96 / 5.98 M | 212 / 386 |

The worst single views are in the west, where many streets show at once: 456 to 521 draws on Simón Bolívar and 242 to 291 on Ugarte.

## Frame time

`swap.mjs`: baked and shared took turns every ten frames in one page, by day. Median ms.

| | Phone settings WebGPU | Phone settings WebGL 2 | Desktop WebGPU |
|---|---:|---:|---:|
| Jerusalén south | 7.7 → 8.1 | 7.5 → 7.8 | 8.2 → 8.2 |
| Jerusalén, looking back | 8.4 → 9.9 | 9.2 → 9.6 | 8.5 → 8.5 |
| Jerusalén north | 7.0 → 7.5 | 9.7 → 9.6 | 6.7 → 7.9 |
| Moral east | 9.4 → 9.5 | 10.3 → 9.4 | 15.8 → 15.3 |
| Ugarte east | 8.7 → 8.2 | 10.0 → 10.1 | 7.4 → 8.9 |
| Corner of Zela | 11.1 → 9.7 | 9.8 → 10.3 | 15.8 → 15.3 |
| Simón Bolívar | 9.5 → 9.8 | 9.7 → 9.9 | 9.8 → 10.0 |
| Moral west | 9.2 → 8.9 | 9.7 → 10.2 | 8.3 → 8.4 |
| Ugarte west | 8.6 → 9.1 | 9.6 → 9.5 | 8.1 → 8.4 |
| Bolognesi | 8.0 → 7.8 | 9.9 → 9.9 | 8.1 → 7.9 |
| Square | 8.9 → 9.0 | 9.8 → 10.2 | 9.2 → 9.2 |
| **Mean** | 8.8 → 8.9 | 9.6 → 9.7 | 9.6 → 9.8 |

- The mean is 1 to 2 % slower. Single rows jump by up to 1.5 ms either way, and the two halves of one run differ as much, so this is not a firm figure.
- The phone columns were taken before parts were left out from afar.
- Balconies and doorways on Jerusalén were measured first, alone: 8 to 21 more draws in a view and no clear change in time. One desktop view read 9.5 → 16.7 ms then, and 15.8 → 15.3 in the later run.
- Ready to play: 10.6 s against 10.8 to 11.0 on WebGPU, two runs each. WebGL 2 varied too much between runs to say.

## Tests

`tests/core_40.test.mjs`: every triangle, normal, colour and picture coordinate of a shared house matches the baked one, for each house type; the cutting keeps every triangle; the bounds hold everything; small parts go from afar only. It repeats the sums of the shader in plain code, so the pictures check the shader itself. `tests/geo_12.test.mjs` now counts shared parts too.

Unit tests: 1,244 run, 1,237 passed, 0 failed, 0 cancelled, 7 skipped. Four browser files (start-up budget, plaza, CORE_31, traversal): 26 passed, 0 failed. The other browser tests were not run.

## Limits

- After the laps, the night pictures and the timings, one fix was made: the callback that leaves out small parts kept 21 MB of building lists alive in the page. Memory, the day pictures on WebGL 2 and all tests were repeated after it. The rest was not.

- **No phone was used.** A phone may feel the extra draws, or the reads in the vertex shader, more than this laptop does. Try `?parts=baked` against the ordinary game on one.
- Frame time at night and in rain was not measured.
- Streets not built by `drawStreets` (Mercaderes, San Francisco, Santa Catalina and the first cross streets) were not measured and keep their copies.

## For CORE_39

- The new meshes are named `<Street> parts` and are children of `<Street> stone`. The rules of `blocks.ts` already show and hide them. No name has to be added.
- `sectors.ts` leaves them alone, because their attributes are instanced. All 34 of them together take 7.1 MB, 0.07 to 0.38 MB a street, so releasing them is hardly worth the work.
- If they are to be released anyway: keep `position`, `normal` and the index, which all streets share; bring back an `InstancedBufferGeometry` with its `instanceCount`; and call the mesh's own `onBeforeRender` as well, since it leaves out the small parts.

## Next

1. Try a phone before adding more.
2. Flowers and leaves, then flat bars: about 6 MB more, with no further draws. DCC_06 parts drawn with `form` are shared from the start.
3. Cut stone needs the shading of its opening in the shader. With flat boards shared too, the baked mesh and its draw could go.
