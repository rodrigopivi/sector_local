# ENV_58 evidence: Mercaderes shop window displays

Branch `codex/env_58-iris`, based on `901371b`. Captured with Chrome and SwiftShader in headless Playwright on one Apple-silicon Mac. **These are headless results, not device results.** Frame times are capped at the 60 Hz vsync of the headless page, so they show regressions in stalls, not GPU cost on hardware.

## What changed

The old open bays had a riser, two mullions and two shelves of plain boxes. They are now dressed by `src/mercaderes/displays.ts`. Each window takes the trade of the sign above its half of the front:

| Trade | Shopfront | Arrangement |
| --- | --- | --- |
| Stationery (LIBRERÍA) | Teal, 42 cm riser, two bars | Stepped white risers with face-out books, two back shelves of spines, notebook piles, globe, postcard spinner and pencil cup |
| Knitwear (TEXTILES) | Slate, low 22 cm stone riser, open glass | Jumper form and poncho form, garment rail, chullos on pegs, a bench of folded jumpers and scarves |
| Pastry (CAFÉ) | Brown, 60 cm panelled counter riser, three bars, one rail | Counter with cake stands, panetón shelf, trays, sweet jars and pendant lamps |
| Antiquarian (LIBROS) | Near-black, panelled riser, two bars, two rails | Bookcase with brass bands, a lectern with an open folio, book piles and a reading lamp |
| Weaving (TEJIDOS) | Rust, stone riser, one rail | Hung mantas with stripes, a lozenge band and fringes; three pedestals of different heights with a jar, a bowl and a torito de Pucará; folded blankets |
| Coffee (CAFÉ) | Rust, panelled riser, centre bar, one rail | Shelves of bags, two stencilled sacks, a crate of green beans, a potted plant and a chalkboard easel |

How the windows vary:
- Arrangements are seeded per window: parcel seed, bay and the front's x position. The x term matters because several parcels share seeds.
- Arrangements mirror on alternate bays.
- Everything is deterministic: there are no `Math.random` calls, and the same window always gets the same parts.
- Lit bays (`(seed+i)%3!==0`) give joinery and panels the warm `lightY` spill, and the pendant bulbs take the lantern tint.

Trades on the eight display fronts:

```
b1n x 122.8 bays 3: knitwear, door, antiquarian
b2n x 198.4 bays 4: weaving, weaving, door, knitwear
b2n x 283.5 bays 3: antiquarian, door, coffee
b2s x 265.6 bays 3: pastry, door, weaving
b3n x 355.0 bays 5: knitwear, knitwear, door, coffee, coffee
b3s x 383.5 bays 4: weaving, weaving, door, knitwear
b4n x 506.5 bays 3: pastry, door, weaving
b4s x 445.1 bays 4: stationery, stationery, door, antiquarian
```

What is unchanged:
- signs, doors, transoms, shutters, lantern strips, headers, backing panes and their lit pattern;
- parcel and building footprints, collisions, routes, exports and shared materials;
- `streetFacade.ts` and the shaders.

The only edit outside the new file is the open-bay branch of `shops()` in `frontages.ts`, plus a `dress()` helper there.

## Bounds and clipping

`tests/mercaderesDisplays.test.mjs` checks every part of every trade, across all bay widths on the street plus 2.6 m and 4.2 m, both mirrors and 12 seeds:
- **Across:** inside ±(width/2 − 5 mm).
- **Depth:** between the backing at v −0.42 and the glazing bars at v −0.09, with 3 mm tolerance. Rotated boxes are measured by their turned corners.
- **Height:** between the trade's riser and the 2.56 m lantern strip.

Writing this test caught and fixed three overreaches: a book cover over the lantern strip, a 45° cake plate 1 cm into the backing, and a bookcase back quad above the case.

ENV_56's ray sample for coplanar overlapping faces (`tests/mercaderesFrontages.test.mjs`) still passes.

Visual checks covered all 34 poses on each renderer. I saw no goods through glass bars, panes or piers and no z-fighting. One small issue: at night, stone-tinted risers and pedestals read as dark silhouettes against the lit backing (see limitations).

## Geometry, draws and bytes

| | Base 901371b | ENV_58 |
| --- | --- | --- |
| `marketBuildings` meshes | 8 | 8 |
| Materials | 2 | 2 |
| Triangles (all Mercaderes buildings) | 331,772 | 339,190 (cap 340,000) |
| Geometry bytes | 28,750,280 | 29,364,576 (+614,296) |
| `vite build` dist bytes, 31 files both | 27,330,564 | 27,343,740 (+13,176) |
| Gzipped JS | 448,553 | 454,041 (+5,488) |

The 21 dressed windows average under 760 goods triangles each; the test enforces that budget. To stay under the ENV_56 cap, the goods use:
- single street-facing quads for spines, stripes, labels and hardware;
- one box per course, alternately turned 45°, for turned ware;
- a single turned box for anything under 6 cm.

Joinery behind the glass drops faces the street never sees. No textures, downloads or draw calls were added.

## Matched captures

`node tasks/evidence/ENV_58/views.mjs <tag> <root> <gpu|gl>`:
- **Front:** 4.2 m out, eye 1.6 m, fov 70.
- **Oblique:** 5.5 m along, 3.6 m out, fov 62.
- **Street:** one view along the street.
- **Phases:** 0 (clear morning) and 4 (rainy night).

Captures:
- "Before" comes from a clean checkout of 901371b. `before-*-x-*` covers the western block-2 north front: the first harness run named both block-2 north fronts `b2n`, which hid that front from the main before set.
- "After" includes that front as `b2n198`.
- No console or page errors in any run.

Per-pose draws, triangles and frame median / p95 (ms):

| Renderer | Pose | Draws | Triangles | Frame |
| --- | --- | --- | --- | --- |
| WebGPU | 0-b1n-front | 143 → 143 | 1,687,526 → 1,688,376 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b1n-oblique | 205 → 205 | 3,111,815 → 3,112,665 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b2n-front | 95 → 95 | 1,058,265 → 1,062,563 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b2n-oblique | 243 → 243 | 3,580,899 → 3,584,105 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGPU | 0-b2n198-front | 109 → 109 | 1,173,653 → 1,176,859 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b2n198-oblique | 225 → 225 | 3,398,002 → 3,401,208 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b2s-front | 39 → 37 | 308,319 → 290,032 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b2s-oblique | 63 → 63 | 576,718 → 560,701 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b3n-front | 94 → 94 | 1,057,365 → 1,061,663 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b3n-oblique | 252 → 252 | 3,692,882 → 3,698,030 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b3s-front | 37 → 37 | 215,071 → 217,013 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b3s-oblique | 54 → 54 | 443,439 → 447,651 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-b4n-front | 52 → 52 | 616,630 → 618,900 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b4n-oblique | 274 → 274 | 4,088,112 → 4,095,530 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b4s-front | 36 → 36 | 274,486 → 278,698 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGPU | 0-b4s-oblique | 55 → 55 | 490,020 → 494,232 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 0-street | 54 → 54 | 443,439 → 447,651 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b1n-front | 268 → 268 | 3,356,548 → 3,356,024 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b1n-oblique | 386 → 386 | 6,338,492 → 6,340,192 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGPU | 4-b2n-front | 173 → 173 | 2,076,337 → 2,084,933 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b2n-oblique | 462 → 462 | 7,303,508 → 7,309,920 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b2n198-front | 110 → 201 | 1,173,653 → 2,313,525 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b2n198-oblique | 230 → 436 | 3,448,913 → 7,014,994 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b2s-front | 61 → 61 | 571,276 → 579,872 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b2s-oblique | 115 → 109 | 1,155,828 → 1,120,578 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b3n-front | 171 → 171 | 2,074,537 → 2,083,133 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGPU | 4-b3n-oblique | 487 → 483 | 7,545,796 → 7,507,094 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b3s-front | 55 → 55 | 382,196 → 386,080 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b3s-oblique | 86 → 80 | 790,064 → 742,294 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGPU | 4-b4n-front | 90 → 90 | 1,207,011 → 1,211,551 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b4n-oblique | 526 → 526 | 8,126,440 → 8,141,276 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-b4s-front | 59 → 59 | 548,780 → 557,204 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGPU | 4-b4s-oblique | 98 → 98 | 980,070 → 988,494 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | 4-street | 81 → 86 | 735,734 → 790,680 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGPU | rain toggle (228 frames) | 51 → 50 | | 16.7 / 16.8 (max 33.3) → 16.7 / 16.8 (max 33.3) |
| WebGL 2 | 0-b1n-front | 143 → 143 | 1,687,526 → 1,688,376 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 0-b1n-oblique | 205 → 205 | 3,111,815 → 3,112,665 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 0-b2n-front | 95 → 95 | 1,058,265 → 1,062,563 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 0-b2n-oblique | 243 → 243 | 3,580,899 → 3,584,105 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 0-b2n198-front | 109 → 109 | 1,173,653 → 1,176,859 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGL 2 | 0-b2n198-oblique | 225 → 225 | 3,398,002 → 3,401,208 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 0-b2s-front | 39 → 37 | 308,319 → 290,032 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 0-b2s-oblique | 63 → 61 | 576,718 → 560,701 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 0-b3n-front | 94 → 94 | 1,057,365 → 1,061,663 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 0-b3n-oblique | 252 → 252 | 3,692,882 → 3,698,030 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 0-b3s-front | 37 → 37 | 215,071 → 217,013 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 0-b3s-oblique | 54 → 54 | 443,439 → 447,651 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 0-b4n-front | 52 → 52 | 616,630 → 618,900 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 0-b4n-oblique | 274 → 274 | 4,088,112 → 4,095,530 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 0-b4s-front | 36 → 36 | 274,486 → 278,698 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGL 2 | 0-b4s-oblique | 55 → 55 | 490,020 → 494,232 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 0-street | 54 → 54 | 443,439 → 447,651 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b1n-front | 145 → 144 | 1,701,511 → 1,700,137 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGL 2 | 4-b1n-oblique | 204 → 204 | 3,108,816 → 3,109,666 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b2n-front | 96 → 96 | 1,058,265 → 1,062,563 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b2n-oblique | 242 → 242 | 3,555,670 → 3,558,876 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 4-b2n198-front | 110 → 110 | 1,173,653 → 1,176,859 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b2n198-oblique | 230 → 230 | 3,448,913 → 3,452,119 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 4-b2s-front | 38 → 38 | 285,734 → 290,032 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b2s-oblique | 62 → 62 | 554,133 → 560,385 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 4-b3n-front | 95 → 95 | 1,057,365 → 1,061,663 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 4-b3n-oblique | 249 → 247 | 3,647,696 → 3,628,345 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b3s-front | 35 → 35 | 191,194 → 193,136 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b3s-oblique | 50 → 47 | 395,017 → 392,517 | 16.7 / 16.8 → 16.7 / 16.8 |
| WebGL 2 | 4-b4n-front | 53 → 53 | 616,630 → 618,900 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b4n-oblique | 277 → 275 | 4,109,969 → 4,092,842 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | 4-b4s-front | 37 → 37 | 274,486 → 278,698 | 16.7 / 16.7 → 16.7 / 16.8 |
| WebGL 2 | 4-b4s-oblique | 56 → 56 | 490,020 → 494,232 | 16.7 / 16.8 → 16.7 / 16.7 |
| WebGL 2 | 4-street | 48 → 50 | 369,256 → 395,325 | 16.7 / 16.7 → 16.7 / 16.7 |
| WebGL 2 | rain toggle (228 frames) | 50 → 50 | | 16.7 / 16.7 (max 33.3) → 16.7 / 16.7 (max 50) |

Reading the table:
- **Day:** draws are equal or one to three fewer, from frustum and order noise.
- **Triangles:** the rendered count rises by a few thousand per pose, which is the goods in view.
- **Frame times:** median and p95 are unchanged at the 16.7 ms cap on both renderers.
- **WebGPU `4-b2n198`:** draws roughly double after the change. That is the wet-paving reflection pass, which every other rainy-night pose already runs in both sets. I checked it is not caused by the goods: capturing only the rainy night gives 110/230 draws for both the branch and the branch with `dressWindow` stubbed to `[]`. Whether the pass is staged at that pose depends on capture order after the day phase.

## Reference critique

Against `references/mercaderes/`:
- **Night (`night.jpg`):** the real street reads as bright, busy glass with goods in silhouette and in colour against warm light.
  - Before: the lit bays were near-identical rows of brown boxes.
  - Now: hung textiles, cakes, coffee shelving and book walls are readable from the pavement, and the trades stay legible from far along the street.
- **Daylight:** each front now differs in riser height, colour and glazing, so adjacent shops no longer read as one repeated unit, which is closer to the mixed shopfronts in the references.
- **Still short of the photos:**
  - no signage or posters inside the glass;
  - no interior depth beyond the 33 cm recess;
  - goods are flat-shaded solids, with no fabric or paper texture.

## Tests

- `node --test tests/mercaderesDisplays.test.mjs` passes 6 of 6:
  - every window is dressed, and all six trades appear;
  - repeatable results;
  - bounds;
  - six trades distinct by skyline, cover or depth, with distinct fronts;
  - neighbouring and same-trade windows differ;
  - 8 meshes, 2 materials, under 340k triangles and under 760 per window.
- Mercaderes front, layout, life and street tests pass 24 of 24.
- Full serial `npm test` passed 542 of 543. The one failure was `riding.integration.test.mjs`, "ride a parked bicycle with the keyboard on the default renderer":
  - a frame-interval comparison once, and a 5 s wait for the riding phase on reruns;
  - it fails 3 of 6 times on clean base 901371b as well, so it is pre-existing headless flakiness in the VEH_04 test, not ENV_58;
  - the bicycle starts in the plaza, away from Mercaderes.

## Limitations

- **Stone-tinted goods don't glow at night.** The `lightY` spill reaches only joinery, metal and raised-panel tints in the shared `coursedStone` shader, so stone-tinted risers, pedestals and white display steps read as silhouettes at night. Changing that needs a shared-shader card.
- **Little headroom.** The ENV_56 triangle cap leaves 810 triangles spare, so new merchandise will need either cuts or a coordinator-approved cap change.
- **No hardware frame times.** Frame costs are headless only; GPU cost on hardware is unmeasured.
