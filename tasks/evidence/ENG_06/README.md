# ENG_06 • Collisions in a grid

24 and 25 December 2026. Before: `2a399fc`. Laptop only (Apple M4 Max, on its charger, macOS 15.6.1), Chrome 159 headless, 1440 × 900 at 2, high quality, WebGPU.

**Conclusion: adopt.** The answers are the same in every number compared. A frame takes 1.7 to 2.7 ms less work on the main thread, about a quarter, and about half the memory. The start is 0.37 s shorter.

## What changed

- `src/engine/spatial/grid.ts`: a grid of 4 m squares over boxes at any angle. It gives the blocks within 50 cm of a point, in the order of the list. It takes no memory per question. It knows nothing of Three.js, the page or Arequipa.
- `src/engine/spatial/nearest.ts`: for the start. Each square of 8 m keeps the few pieces of a broken line that can be nearest.
- People, the player and the bicycle measure these few blocks with the same formulas as before.
- `near` in `src/chili/layout.ts` and `on` in `src/bolivar/net.ts` look at the few pieces only.
- The old searches are gone. There is no switch.

**Blocks do change while the game runs:** doors, the parked and the ridden bicycle, vehicles, missions, floors of the galleries and the two levels at the bridges. They are added to and taken from the same array, and door leaves move in place. So the grid compares the list with what it saw, once per frame for each user and after each change of floor. Only blocks that changed are sorted in again.

**Two limits**

- A person who is more than 50 cm from every block gets "far enough" instead of the exact distance. Nobody asks for more than 40 cm.
- `clearance` in `src/debug/placement.ts` still looks at the whole list. It runs once per check of a place.

## Same answers

`same.mjs` runs both versions side by side with the same input and compares every number exactly. No tolerance.

| | Compared | Numbers |
|---|---|---|
| Player | 517,632 steps, 50 km. The lap of CORE_39 in both directions, 2524 starting places with walls, corners, jumps, slow frames, moving doors and blocks that come, go, move and turn, and the stairs of the three galleries | 3.1 million |
| Bicycle | 388,259 steps, 18 km. The same lap in both directions and the same places, 69,652 steps stopped at a wall, 11,450 times getting off and 1,584 times without room | 7.1 million |
| People | 271 people, 200 s, with a player who walks close to them, changing blocks and everybody sent away | 3.3 million |
| Streets | 200,000 points for `near`, `fromRoad`, `behind`, `inside`, `clearance` and every tenth for `land`: on knots, on lines, far outside. All plain data of the two layouts | 4.0 million |

`tests/eng_06.test.mjs` asks 232,000 more questions without the old version: 120,000 about the city and 12,000 about random boxes (by identity: tiny, turned, 2 km long, on edges and corners, inside, 50 km away), and 100,000 about lines.

**Houses and streets.** `shapes.mjs` compares the bytes of every shape and the place of every object in the two builds: 514 objects, 222.33 MB in both. The shapes of 513 objects are the same in every byte. The other one is the moving spray of the fountain. 28 objects stand elsewhere: people, the player and what they wear or carry. The spray and the same 28 also differ between two starts of the *old* build.

## Before and now

Everything here ran on the charger with nobody playing. A script checked both every two seconds and would have thrown a run away; it had to throw away none. The first pair is older: its files say charger, but nothing watched it.

### Frames

Six pairs in changing order, 6 s per scene. Milliseconds of the main thread per frame. Except for the first column, the numbers are without pair 2: the median of the five runs, and the worst frame of all.

| | | Median, all 6 | Median, without pair 2 | p95 | p99 | Worst | People | Player | Memory taken per frame |
|---|---|---|---|---|---|---|---|---|---|
| Standing, plaza | before | 7.6 | 7.6 | 9.4 | 9.8 | 10.6 | 5.2 | 0.1 | 10.6 MB |
|  | now | 5.7 | 5.7 | 7.7 | 8 | 9.3 | 3.4 | 0.1 | 5.8 MB |
| Walking, plaza | before | 9.9 | 9.9 | 10.6 | 13.6 | 14.8 | 5 | 0.2 | 10.4 MB |
|  | now | 7.8 | 7.7 | 8.3 | 11.6 | 12.6 | 2.9 | 0.2 | 5.5 MB |
| Standing, Jerusalén | before | 7.2 | 7.3 | 8.2 | 8.6 | 9.5 | 5.3 | 0.1 | 10.2 MB |
|  | now | 5.4 | 5.4 | 6.4 | 6.8 | 8 | 3.4 | 0.1 | 5.4 MB |
| Walking, Jerusalén | before | 8.0 | 8 | 8.6 | 9.3 | 14.7 | 5.2 | 0.1 | 10.4 MB |
|  | now | 6.3 | 6.3 | 6.7 | 7.5 | 11.1 | 3.3 | 0.1 | 5.7 MB |
| Riding, plaza | before | 10.0 | 10.1 | 10.7 | 14.7 | 25.6 | 5.1 | 0.7 | 11.4 MB |
|  | now | 7.5 | 7.4 | 8 | 12.2 | 22.7 | 3 | 0.2 | 5.6 MB |

- **Pair 2 does not agree.** Its run of the new version was 2 to 6 ms slower than the old one in the last four scenes (15.7 ms walking in the plaza). Another worker ran a build and tests at that time, 23:55 to 23:59, which probably caused it. Drawing, which this card does not touch, was slower as well, and the profile taken in the same run minutes later was normal. The numbers stay in `frames.json`. With or without the pair the medians differ by 0.2 ms at most.
- The other five pairs all agree in all five scenes: 1.6 to 2.9 ms less.
- `clearance` took 2.1 to 2.3 ms per frame and takes 0.04 to 0.06 now. What remains of the people is the walking itself.
- The bicycle's part falls from 0.7 to 0.2 ms.
- Two frames were longer than 20 ms, both while riding: 150 ms in the version before (pair 1) and 167 ms now (pair 6). They were not looked into.
- Chip time is not compared: with less work the chip lowers its clock, and its readings vary by 1 to 3 ms.
- One more pair ran on the battery and does not count.

### Start

Five pairs in changing order, two starts each, local server, warm store of shaders.

| 5 pairs of 2 starts, ms | Before, median | worst | Now, median | worst | Less |
|---|---|---|---|---|---|
| First control | 6243 | 6360 | 5872 | 6022 | 371 |
| Residents ready | 7435 | 7521 | 6904 | 7076 | 530 |
| Building the streets | 3007 | 3132 | 2648 | 2777 | 360 |

- Every pair agrees: first control comes 352 to 380 ms earlier. `start.json` has the single starts.
- Nearly all of it comes from `near`: 520 ms before, 160 to 190 now (two profiles each).
- **`on` gained little**, about 250 ms before and 200 now. It already left out far pieces, and most of its time is not the search. ENG_01 gave 0.77 s as the upper limit for both; about half of that was won.

## Not verified

- Phones, real screens and WebGL 2. The search does not depend on the renderer.
- Riding and walking by hand.
- Missions in the browser. Their tests are part of the full `npm test`, which the coordinator runs.

Tests run so far: `eng_06`, `traversal`, `bicycle`, `mercaderesLife`, `pedestrians` and `follow`, 78 of 79 pass. The other one opens the built game and found no `dist` folder. `npm test` builds it first.

## Repeat it

```sh
O=qa-output/ENG_06/old  # an empty folder
git archive 2a399fc src package.json tsconfig.json index.html vite.config.js tools/generative tasks/evidence/REF_01 tasks/evidence/REF_06/layout.json | tar x -C $O
# Link node_modules, public, assets, content and references into it.
node tasks/evidence/ENG_06/same.mjs $O             # 8 minutes, or part=player, bicycle, people, streets
node tools/engine/profile/build.mjs qa-output/ENG_06/before $O
node tools/engine/profile/build.mjs qa-output/ENG_06/now
node tasks/evidence/ENG_06/shapes.mjs qa-output/ENG_06/before qa-output/ENG_06/now
node tools/engine/profile/frames.mjs qa-output/ENG_06/now rounds=1 seconds=6
node tools/engine/profile/start.mjs qa-output/ENG_06/now times=3 profiles=1
```
