# ENG_04 • Recast navigation on one route

25 December 2026. Measured on `bbb1e84`. No game code was changed.

**Verdict: hold.** Recast works well and is very fast, but nothing in the game needs it yet. Whatever it finds, a plain search in TypeScript finds too. The packages are removed again, `package.json` and the lock file are as on main, and there is no `src/engine/navigation`.

- **The game already has a route search:** `src/residents/navigation.ts` (GEN_51), used by the four people who live in the plaza. The other 271 follow authored paths.
- **What is missing today is two constants and not a library.** With them changed, today's search also finds the long walk and climbs the church steps.
- **The part of Recast worth remembering is its crowd:** 271 people who go anywhere and make room for each other in 0.6 ms a frame.

## The trial

The real last block of San Francisco (88 × 180 m): from the left pavement over Zela, through the park and onto a bench. Four ways over the same ground and solids of the game:

1. **Authored:** the paths of the crowd, joined to a graph, with a search for the shortest way along them. The game has the paths but not this search.
2. **Today:** `navigation.ts` as it is.
3. **Plain grid:** the ground baked to squares of 0.25 m, and a short plain search (`grid` in `city.mjs`).
4. **Recast** 0.44.0: the ground baked to 468 polygons, asked through Detour.

One checker walks each answer in steps of 5 cm over the game's own ground.

![The four ways, seen from above](map.jpg)

*The end of the walk, seen from above. Zela is the grey band, the bench is at the top left.*

| Pavement to bench | Length, m | Metres on the road | Turns, degrees | Least room, m | First answer, ms |
|---|---|---|---|---|---|
| Authored | 132.4 | 12.1 | 307 | 0.43 | 3.3 |
| Today | 137.3 | 6.8 | 279 | 0.43 | 45.2 |
| Plain grid | 125.6 | 6.6 | 186 | 0.43 | 10.3 |
| Recast | 124.7 | 8.0 | 90 | 0.43 | 0.8 |

- **Look:** Recast turns least. The free searches cut straight across the park, where the authored path keeps to its paths. The ground has one height there, so no search can tell a path from the rest. Somebody would have to mark it.
- Room is measured from the middle of the body. The least room is at the bench itself.

| Other questions | Authored | Today | Plain grid | Recast |
|---|---|---|---|---|
| Pavement to church door, over steps of 0.15 m | 53 m | **no way** | 48 m | 47 m |
| Church forecourt to bench | 61 m | **no way** | 51 m | 51 m |
| Plaza to the same bench, 0.5 km | **no way** | **no way** | 506 m | 510 m |
| Into a flower bed, or inside a house | refused | refused | refused | refused |

- **Today** refuses steps on purpose (`CLIMB` 0.09 m) and gives up after 20,000 squares (`MOST`). With no limit of squares it finds the long walk (522 m) in about 1 s of work, which it can spread over frames. With `CLIMB` 0.2 it finds the church door. Both were tried in a copy.
- **Authored** has no join between the paths of the plaza and those of the streets.

## Time, size, memory

271 people ask at once, for places anywhere on the paths of this block. Milliseconds in Node:

| | Found | Median | p95 | Worst | All 271 |
|---|---|---|---|---|---|
| Authored | 271 | 0.31 | 0.38 | 0.66 | 86 |
| Today | 222 | 2.9 | 43.5 | 51.4 | 2,511 |
| Plain grid | 271 | 0.42 | 4.7 | 6.6 | 336 |
| Recast | 271 | 0.010 | 0.029 | 0.36 | 3.6 |

**What that means in a frame:** nobody asks all at once. If each of the 271 chose a new goal every 45 s, that is 6 questions a second. The plain grid would need about 0.1 ms of each frame, on average, and Recast nothing worth counting.

First use in a new browser, Chrome, medians of 7, server on the same machine:

| | Plain grid | Recast |
|---|---|---|
| Code to download, gzip | about 3 kB | 187 kB (56 kB script, 132 kB WASM) |
| Baked block, gzip | 11 kB | 31 kB |
| Baked Plaza to park, gzip | 50 kB | 171 kB |
| Load, ms | 1.7 | 14.5 |
| Open the surface, ms | 1.0 | 1.4 |
| First question, ms | 6.4 | 0.7 |
| Memory, MB | 4.9 | 1.5, and a WASM memory of 67 that the browser did not count |
| Bake the block, ms | 244 | 654 to sample and 293 to build |

- Of the 67 MB (67,108,864 bytes) only a part is really used. How much was not measured.
- The grid stores differences between neighbours. Its memory can shrink, nobody tried.
- `@recast-navigation/core` also names the version with the WASM inside the script. Vite then writes that file too (218 kB gzip). The browser does not load it.

## Things in the way

| | Authored | Today | Plain grid | Recast, polygons closed | Recast, built again |
|---|---|---|---|---|---|
| A person on the pavement | 226 m | 138 m | 127 m | 128 m | 126 m |
| Works that close the pavement | 226 m | 138 m | 128 m | 128 m | 128 m |
| Church gate closed, a second way is open | no way | no way | **61 m** | **no way** | **60 m** |
| Both ways to the church closed | no way | no way | no way | no way | no way |
| Everything round the bench closed | no way | no way | no way | no way | no way |
| Milliseconds | 1 | up to 45 | 9 to 12 | 0.1 to 0.3 | 202 to 233 |

- **Replanning:** the grid takes a list of closed places with the question. A single Recast mesh cannot. Closing whole polygons is fast but too coarse: it shut the second way to the church as well. Building the mesh again is right but takes 0.2 s. Recast has a tile cache for this. It was not tried.
- **Slopes and kerbs**, limit 0.2 m for a step: both the grid and Recast took slopes of 20 and 30 degrees and kerbs of 0.10, 0.15 and 0.18 m. Both refused 40 degrees and more, and kerbs of 0.22 and 0.30 m. Recast was allowed 45 degrees. It refuses earlier because the step limit counts between neighbouring squares. Today's search refused all of them.

## The last step onto the bench

The search only leads to the authored spot in front of the bench. From there the crowd's own routine turns, sits and slides, as now. That routine was run from the end of every path, for four seats and all four ways: place, direction and height of the seat differ by **0**.

Recast by itself ends 0.20 to 0.25 m beside the authored spot, because its polygons stop short of it. The exact spot has to be added as the last point, and was.

## The crowd of Detour

271 people walked for two minutes on this block, each to a new place after the last. All avoided each other.

| | |
|---|---|
| Time per frame | median 0.58 ms, p99 0.72, worst 0.80 |
| Goals reached | 659 |
| Stood still for ten seconds | 0 |
| Closest two people came | 0.57 m |
| Closest to a wall | 0.38 m |

The whole behaviour of our crowd takes 3.6 ms in the same place (271 people in the whole city, median). **The two are not the same work:** ours also waits at kerbs, talks, sits, pushes prams and makes room for the player. Detour does none of that.

## What it could do that the game cannot

| | Needed today? |
|---|---|
| People who leave their path to go round works, and do not turn back | No card asks for it before ENG_13 |
| People who choose any goal in the city | Same |
| Somebody who follows or flees from the player freely | No. The pursuit of SL_17 runs on a fixed route on purpose, and SL_07 asks for fixed points |
| The rainy escort of SL_06 | Perhaps. It is not designed yet. The plain search would do for one person |

## If the need comes

**First step, without a library.** Give `createNavigation` in `src/residents/navigation.ts` two options, the highest step and the number of squares, with today's values as defaults. For the streets, mark the road as dearer and the garden paths as cheaper. That needs a card for `src/residents`.

**Take Recast up again** when ENG_13 shows that many people must move freely and avoid each other. Then:

- Use `Crowd` and not only the paths. Load the version with the separate `.wasm` file, after the first walk.
- Try the tile cache for closed places, and measure the memory on a phone.
- `src/pedestrians.ts` would have to hand over who moves whom, and keep kerbs, seats, talks and mission actors. That is most of the work.

Licence: both packages are MIT, as is the original Recast code by Mikko Mononen (zlib licence).

## Limits

- One laptop, Apple M4 Max, on its charger, Chrome 159 headless. **No phone.** Routes and crowd ran in Node.
- Nothing was drawn or walked in the game. Feet, animation and camera were not looked at.
- Crossing traffic was not tried. The road was only made three times as dear.
- One floor only: no galleries and no stairs between floors. A grid of one height cannot hold them, Recast can.
- The long walk was asked for but not checked by eye.

## Tests

`npm test` with the packages removed: 1388 of 1396 pass, 7 are skipped and **1 failed**, `touch joystick and reduced motion keep working, and the open menu blocks touch input`. Chrome did not finish starting within 180 s, before any code of the game ran. The reason is not known. Alone, the test then passed 4 of 4 times.

There is no `tests/eng_04.test.mjs`, because nothing was adopted that a test could protect.

## Repeat it

    npm install -D -E @recast-navigation/core@0.44.0 @recast-navigation/wasm@0.44.0
    node tasks/evidence/ENG_04/routes.mjs DIR             # routes, sizes, both baked files
    node tasks/evidence/ENG_04/start.mjs DIR OUT          # first use in a browser, and the map
    node tasks/evidence/ENG_04/load.mjs OUT.json          # 271 questions, closed places, slopes, bench, crowd. About 50 s
    node tasks/evidence/ENG_04/long.mjs OUT.json          # from the Plaza. About 25 s

In Node the version with the separate file does not load its WASM by itself. The scripts give it the compiled module. Do not commit the packages. Numbers: [routes.json](routes.json), [load.json](load.json), [long.json](long.json), [start.json](start.json).
