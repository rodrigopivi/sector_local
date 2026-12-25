# ENG_06 • Collisions in a grid

24 December 2026. Before: `2a399fc`. Laptop only (Apple M4 Max, on its charger, macOS 15.6.1), Chrome 159 headless, 1440 × 900 at 2, high quality, WebGPU.

**Conclusion: adopt**, with timings still to be repeated. The answers are the same in every number compared. The work of a frame falls by 2.0 to 2.9 ms in the one pair that counts, memory taken per frame by about half.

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

**Houses and streets.** `shapes.mjs` compares the bytes of every shape and the place of every object in the two builds: 222.33 MB in both. 485 of 514 objects are the same in every byte. 29 differ, and 29 differ as well between two starts of the *old* build. Those named are the player, clothes and glasses among them, which stand elsewhere at each start. The first run did not say whether a shape or only a place differs. The script says it now, but has not run again yet.

## Before and now

**One pair counts so far.** 6 s per scene, on the charger. Milliseconds of the main thread per frame.

| | | Median | p95 | p99 | Worst | People, median | Player, median | Memory taken per frame | Frames over 20 ms |
|---|---|---|---|---|---|---|---|---|---|
| Standing, plaza | before | 7.7 | 9.8 | 10.2 | 10.6 | 5.2 | 0.1 | 10.5 MB | 0 |
|  | now | 5.7 | 7.6 | 8 | 8.8 | 3.3 | 0.1 | 5.8 MB | 0 |
| Walking, plaza | before | 10.5 | 11.2 | 14.1 | 14.8 | 5.2 | 0.2 | 10.3 MB | 0 |
|  | now | 7.8 | 8.3 | 11.6 | 12 | 2.9 | 0.1 | 5.6 MB | 0 |
| Standing, Jerusalén | before | 7.5 | 8.5 | 8.9 | 9.5 | 5.3 | 0.1 | 10.2 MB | 0 |
|  | now | 5.3 | 6.2 | 6.7 | 8 | 3.1 | 0.1 | 5.4 MB | 0 |
| Walking, Jerusalén | before | 8.3 | 8.7 | 9.4 | 12.2 | 5.2 | 0.1 | 10.4 MB | 0 |
|  | now | 6.3 | 6.7 | 7.8 | 10.8 | 3.3 | 0.1 | 5.7 MB | 0 |
| Riding, plaza | before | 10.3 | 11.1 | 15.9 | 25.6 | 5.1 | 0.7 | 11.5 MB | 1 |
|  | now | 7.4 | 8 | 12.1 | 22 | 3 | 0.2 | 5.4 MB | 0 |

- The median falls by 2.0 to 2.9 ms.
- `clearance` took 2.1 to 2.3 ms per frame and takes 0.04 to 0.06 now. Its 4.2 to 4.6 MB per frame are gone. What remains is the walking itself.
- The bicycle's part falls from 0.7 to 0.2 ms.
- One frame of 150 ms came while riding, in the version before. It was not looked into.
- Chip time is not compared: with less work the chip lowers its clock, and its readings vary by 1 to 3 ms.
- **A second pair does not count.** The laptop went onto its battery at 23:13, unnoticed until later. That pair ran from 23:25 to 23:31 at 72 and 69 %. It shows 1.7 to 2.6 ms less, and one frame of 183 ms while riding in the version now. `frames.json` keeps it, marked `battery`.
- The protocol asks for five pairs. The rest waits for the charger.

**Start-up: not measured yet.** The laptop went onto its battery before these runs began. ENG_01 gives the upper limit: 0.77 s for the two searches together.

## Not verified

- Four more pairs of frame times. Start-up time, and the second run of `shapes.mjs`.
- Phones, real screens and WebGL 2. The search does not depend on the renderer.
- Riding and walking by hand.
- Missions in the browser. Their tests are part of the full `npm test`, which has not run yet.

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
