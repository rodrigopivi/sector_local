# DCC_09: the outside of the Cathedral in Blender

**Result.** The gate passed and the whole outside is modelled: front, portals, two towers, side arches, parapets, roof, sides and back. It is packaged in `src/cathedralModel` and nothing in the game uses it yet. DCC_27 places it after the owner has seen the pictures. No phone was used.

| | Today, outside only | New, from 30 m | New, from 130 m |
|---|---:|---:|---:|
| Shapes in memory | 37.3 MB | 6.0 MB | 5.8 MB |
| Points | 847,980 | 133,133 | 130,897 |
| Triangles drawn | 282,660 | 228,546 | 177,186 |
| Meshes | 3 | 8 | 7 |

The card says 2.25 million points and about 81 MB. Those points include the nave: today's Cathedral with its nave has 2,246,928 points and 98.9 MB before the game packs it. The nave stays as it is, so only the outside is compared here. `size.mjs` counts both.

So the new model holds six times less, but it draws only 19 % fewer triangles from near and 37 % fewer from afar. It needs more draws, 8 instead of 3 in each pass.

In the running game, on this Mac at 960 x 720 and high quality, `study.mjs count` gave this for the whole frame, shadows and reflections included. WebGPU and WebGL 2 agree within two draws:

| Camera | Draws today | Draws new | Triangles today | Triangles new |
|---|---:|---:|---:|---:|
| Front | 244 | 264 | 6,055,806 | 5,846,970 |
| Fountain | 343 | 365 | 7,866,557 | 7,500,841 |

The game packs today's outside from 37.3 to 30.5 MB. The new one, which arrives packed, stays at 6.0 MB on WebGPU and takes 6.4 MB on WebGL 2.

## Budgets

| | Set before the gate | Reached |
|---|---:|---:|
| Packaged file | 900 KB | 960 KB (about 220 KB compressed): **missed** |
| Shapes in memory | 6 MB | 6.0 MB |
| Triangles drawn | 200,000 | 228,546 near: **missed**; 177,186 far |
| Draws in each pass | 8 | 8 |

The tests hold the values reached, with a small margin.

## Pictures

| Sheet | Shows |
|---|---|
| [gate.jpg](gate.jpg) | First step only: one entrance bay and one capital, against a photograph and today's version |
| [front.jpg](front.jpg) | Photograph, today, new, from the same matched camera: front, oblique, corner, from the fountain |
| [towers.jpg](towers.jpg) | The same for each tower and the side arch |
| [close.jpg](close.jpg) | Portal, bay and capital near by, and the bay from across the street, WebGPU and WebGL 2 |
| [night.jpg](night.jpg) | Night, WebGPU and WebGL 2 |

**Gate.** The new bay was clearly better than today's from pedestrian distance and from across the street. It has the paired columns, the broken cornices, the deep painted window and carved capitals that the photographs show. It was also on course to hold far less memory. The gain in triangles was overestimated then, because the card's figure includes the nave.

Every picture that contains a photograph keeps the licence of that photograph. Authors and links are in [references/cathedral](../../../references/cathedral/README.md); several are CC BY-SA, so `gate.jpg`, `front.jpg` and `towers.jpg` are CC BY-SA 4.0.

## Where the shapes come from

| Kind | What |
|---|---|
| Measured (map and game) | Length of the front (92.4 m), place of the three doors and their widths, platform, stairs, depth of the building, collision |
| Read from photographs | Heights and sideways places of columns, cornices, windows, towers, arches and pediment. Seven photographs were solved together as cameras with one set of points: median error 1.8, worst 6.0, per 1000 pixels of picture width |
| Read by eye from photographs | Mouldings, capitals, gables, dentils, shells, ironwork, bells, colours |
| Estimated | How far things stand out from the wall, thickness of walls, inside of the belfries, both side walls, the back, slope of the roof |

### Where the model differs from the real building on purpose

- **Heights are 1.2 times the real ones.** The walls of the nave in the game reach 18 m. The real parapet stands at about 16 m and would show them. The towers end at 49.3 m, close to today's skyline; the real ones reach about 41 m.
- **The towers moved.** The real front is not symmetrical: the east side has one more bay between tower and doorway. The towers now stand at x -27.1 and 24.3, not at 26 on both sides.
- **The door arches start lower.** Width, place and floor are today's. The side arches spring at 4.45 m, not 5.26 m, and the main one at 5.36 m, not 6.63 m. Today a closed dark fan fills the arch above that height; now the whole arch is open.
- **The tower blocks and columns stand out about half as far** as in the photographs, because the player's collision stays as it is.

### Left plain or left out, and what would settle it

| Part | State | Photograph needed |
|---|---|---|
| Figures and garlands round the middle window | Plain strips | Straight view of that window, openly licensed, 2000 pixels or more |
| Bronze relief in the two medallions | Plain ovals | Close view of each medallion |
| Carving of the scroll panels on the tower blocks | Simple scrolls | Close view with a long lens |
| Carved door leaves | Sunk panels only | Straight view of the closed main door |
| Big scrolled gates at the ways in and under the arches | Left out or simple bars. The game keeps the ways in open | Straight view of one gate |
| Side walls and back | Plain | Any open view from Calle San Francisco, Santa Catalina or the lane behind |
| Skylights of the roof | Left out | View from above |
| Bells | Simple, fewer than the real ring | View inside the east belfry |

## How to repeat

```
BLENDER_BIN=... node tools/blender/cathedral/build.mjs     # two builds, byte-equal, compared with the packaged file
node tasks/evidence/DCC_09/size.mjs
node tasks/evidence/DCC_09/study.mjs build DIST            # game with the new model added in memory
node tasks/evidence/DCC_09/study.mjs shoot DIST OUT [night] [webgl] [old] [only=a,b]
node tasks/evidence/DCC_09/compare.mjs SHOTS
```

## Tests

The ten tests of `tests/dcc_09.test.mjs` pass. The full unit run gave 1,248 tests: 1,236 passed, 4 failed, 0 cancelled, 8 skipped. The four failures were all in `tests/capture.test.mjs`, which opens a built `dist` that this worktree did not have. After `npm run build` that file passed, 7 of 7. The full run was not repeated.

## What DCC_27 must change

1. Split `buildNave()` out of `cathedral()` in `src/cathedral.ts`; the new model holds no nave.
2. In `src/plaza.ts`, add `cathedralModel(sillar).root` with `cathedralFrame` and call its `updateDetail` with the camera. It needs no `towerSpacing`.
3. Remove the old lamp pools of the towers: the night light is in the material of the model.
4. Tests that call `cathedral()` for the outside (`architecture`, `facades`, `streetJoins`) must look at the new model.
5. Check anything that reads the place of the towers at 26 m from the middle, such as sound of the bells, birds and distant views.

6. Look at the small wall lamps that `src/plaza.ts` puts on the front. They were placed for the old wall and one hangs in front of the new one beside the east doorway.
7. Compare `src/rainVisibility.ts` with the new doorways. The open leaves reach one radius into the nave, as before, but the arches start lower.

## Known weak points

- The curled leaves of the capitals look angular from closer than about 8 m.
- At night the dark plinths of the side arches go black below the level of the platform, because the lamps are taken to stand on the platform.
- From far away the closely set bars of the railing make a pattern, as they do in today's version.
- The stone is paler and more even than in most photographs. Its courses fade from afar.

## Not measured

Phones, frame time, memory on the graphics card, and how the model behaves with the packing of the real game scene.
