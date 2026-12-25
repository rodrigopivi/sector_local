# ENG_07 • Simplify meshes offline

25 December 2026. Measured the game code of `016168a`. No game code was changed.

**Verdict: reject.** meshoptimizer works, but it saves too little here to earn a place in the project.

- **Cathedral:** 4.9 % fewer triangles, 2.3 % fewer bytes on the graphics chip, 1.3 % less to download. The number of draws and the time to first control stay the same. Without an extra check it also removes a bar from a thin rail.
- **Window grille, seen from far:** its shape is closer to the full one than the shape made by hand, but it needs 3 times the triangles. At 30 m about 100 of 921,600 picture points differ. At 50 m the result is mixed.
- **Its packed file format:** a simpler way of writing the same numbers, with no library, makes a smaller download.

Nothing of the trial is left in the game: no code, no switch, no package. Only this folder stays.

## Why there is so little to win

Nearly all shapes of the game are built by code when it starts. They are not downloaded, so a tool that works before the build cannot reach them. Two stored files remain, and both were tried:

| File | What it holds | Raw bytes | Detail levels today |
|---|---|---|---|
| `src/cathedralModel/cathedral.json` | The Cathedral | 959,783 | One |
| `src/houseKit/parts.json` | Repeated parts of houses | 304,287 | Full, and a far one made by hand |

## 1. One building: the Cathedral

The limit is how far meshoptimizer may move the surface. "Checked" keeps the original of any part that really moved more than twice the limit. Copies of repeated parts are counted. Build time and bytes come from Node.

| | Triangles | Bytes for the chip | Build, ms | File, raw | File, gzip | Largest move |
|---|---|---|---|---|---|---|
| **Ships today** | 228,546 | 5,982,296 | 482 | 957,057 | 217,229 | |
| 2 mm | 221,036 | 5,967,920 | 482 | 950,486 | 216,158 | 66 mm |
| 5 mm | 218,640 | 5,932,580 | 501 | 943,207 | 215,783 | 66 mm |
| 10 mm | 206,648 | 5,750,804 | 436 | 906,698 | 208,367 | 66 mm |
| 10 mm, borders kept | 212,708 | 5,838,032 | 441 | 927,045 | 211,479 | 66 mm |
| **10 mm, checked** (tried in the game) | 217,411 | 5,843,420 | 437 | 939,990 | 214,444 | 20 mm |
| 20 mm | 193,145 | 5,173,808 | 382 | 817,428 | 187,489 | 65 mm |
| 20 mm, checked | 214,349 | 5,417,060 | 444 | 917,798 | 211,163 | 40 mm |

- **Thin parts:** the limit of meshoptimizer is an average. Even at "2 mm" the part `rail` lost a bar (48 triangles to 20) and its surface moved 66 mm.
- **Seams:** no part gained an open edge in any variant.
- **Draws:** 8 for the Cathedral in every variant.
- The raw bytes above are of the file as this script writes it, a little smaller than the one that ships.

In the game, whole scene, today against "10 mm, checked" together with the grille of part 2:

| | WebGPU, today | WebGPU, trial | WebGL 2, today | WebGL 2, trial |
|---|---|---|---|---|
| Bytes of shapes | 256,637,784 | 255,742,574 | 261,417,530 | 261,278,654 |
| Draws, view from the steps | 427 | 427 | 427 | 427 |
| Triangles, same view | 9,004,530 | 8,961,538 | 9,004,530 | 8,961,538 |
| First control, median of 6, ms | 5458 | 5428 | not measured | not measured |

- The starts ran in turns, two of each at a time. They spread over 5411 to 5530 ms today and 5414 to 5445 ms in the trial, so 30 ms is not a gain.
- **Outline and surface:** from the steps 0.136 % of the points change by more than 16 of 255 on both renderers. Two pictures of today's game do not differ there at all. In the other three views palms and shade move between pictures, so their numbers say little. By eye I saw no difference in the front view.
- A separate far Cathedral, which does not exist today, would have about 112,000 triangles instead of 229,000 at a limit of 40 mm. This is an estimate, it was not built. It would need extra memory and a rule for when to change. ENG_01 found that the main thread limits the game and not the chip, so the gain would hardly show.
- The great capitals already become small ones beyond 80 m, at no cost in memory (412 triangles). meshoptimizer reached the same likeness (5.4 % change) with 407 triangles, but as an extra shape in memory.

## 2. One repeated street part: the window grille

85 of them stand on 59 generated houses. Far shapes measured offline from 30 m. "Change" is how much of its look differs from the full shape, on average over directions and for somebody looking along the street. "Outline" is its visible area along the street, against the full shape.

| Far shape | Triangles | Pieces | Change, average | Change, along | Outline, along |
|---|---|---|---|---|---|
| Full | 1956 | 171 | | | |
| **By hand, ships today** | 212 | 18 | 73 % | 69 % | 37 % |
| meshoptimizer, same triangles | 212 | 19 | 56 % | 33 % | 77 % |
| meshoptimizer × 2 | 424 | 38 | 43 % | 23 % | 87 % |
| **meshoptimizer × 3** (tried in the game) | 636 | 61 | 32 % | 18 % | 91 % |
| meshoptimizer × 4 | 848 | 80 | 18 % | 10 % | 96 % |

With × 3 `parts.json` grows from 304,287 to 316,627 bytes, or 93,400 to 95,461 with gzip. Memory of a street does not change, because it is sized by the full shape.

The change from full to far, in the game. Four houses, looking along the wall from both sides. Sums of picture points on the grilles that change by more than 16 of 255:

| | WebGPU, by hand | WebGPU, trial | WebGL 2, by hand | WebGL 2, trial |
|---|---|---|---|---|
| From 30 m, 7 views | 337 | 88 | 344 | 101 |
| From 50 m, 7 views | 20 | 55 | 19 | 54 |

One picture is 921,600 points. A person walked through one view of the fourth house on WebGPU, so that side is left out of all four columns. At 50 m a grille covers at most some 25 points, and the winner changes from house to house.

The change happens at 30 m on phones and low quality, 50 m on medium, 120 m on high.

![Full, by hand, meshoptimizer, from 30 m, enlarged](grille-30.jpg)

*Full, by hand, meshoptimizer, from 30 m, enlarged 5 times. WebGPU.*

**Other parts.** Of 36 parts with a far shape, meshoptimizer was closer to the full one than the hand-made shape at about the same cost in only 5. All matter little or are thin iron. For wood and stone the hand-made shapes clearly win. Two iron cages could not be brought below 246 and 276 triangles, where the shape by hand has 54.

## 3. Its packed format

The Cathedral parts as they are, stored in three ways:

| | Raw | gzip | brotli | Unpack in Node, ms |
|---|---|---|---|---|
| JSON, ships today | 848,995 | 206,952 | 130,885 | 1.24 |
| meshoptimizer | 199,461 | 63,934 | 56,944 | 0.32 |
| its decoder, extra | 24,848 | 6,499 | 5,754 | |
| Plain differences in 16 bits, no library | 436,771 | **58,860** | **42,083** | 0.41 |

The unpacked triangles were identical. The control wins on the network and needs no library. Unpacking takes about a millisecond at most, so its speed does not matter.

## Collision

It cannot change. Walking, riding and the camera use `src/traversal.ts`. That file and the 55 modules it loads contain neither stored file. The trial changed only those two files.

## If somebody wants a part of this later

- **Smaller download:** write `cathedral.json` as plain differences. It saves about 148 kB with gzip or 89 kB with brotli, with no change to the picture. It needs its own card for `src/cathedralModel`. This is the only result here worth following.
- **Better grilles from far:** replace `grille/far` in `src/houseKit/parts.json`. No code changes, it fits the room in `src/houseParts.ts`. Doing all four iron parts needs 90 more pieces, so `height` there must go up, about 65 kB for each 4 rows. A shape made by hand with real depth in its bars may be better still.

## Limits

- One laptop, Apple M4 Max, on its charger, Chrome headless. **No phone was measured.**
- Frame time and time of the graphics chip were not measured. The saving is 0.5 % of the triangles of a frame.
- First control on WebGL 2 was not measured.
- Pictures are still ones. Nobody watched the change of a grille while walking.
- The grille pictures use high quality with the detail forced (`?detail=full` and `simple`), not the settings of a phone.

## Tests

`npm test` on `016168a` with this folder added: 1376 of 1384 pass, 7 are skipped and **1 fails**, `production bundle and runtime contain no debug toolkit`, at "player moves". MOD_20 and ENG_11 recorded the same failure from time to time. This card changes no game code, so it cannot be the reason. The test was not repeated alone here.

There is no `tests/eng_07.test.mjs`, because nothing was adopted that a test could protect.

## Repeat it

`meshoptimizer` 0.22.0 (MIT) is in `node_modules` only because `@types/three` brings it. three brings the decoder but not the simplifier. If that changes, the scripts here need it installed again.

    node tasks/evidence/ENG_07/trial.mjs OUT                    # tables 1 to 3, and both trial files, about 20 s
    node tasks/evidence/ENG_07/game.mjs OLD NEW OUT [webgl]     # the Cathedral in the game
    node tasks/evidence/ENG_07/grille.mjs OLD NEW OUT [webgl]   # the grilles in the game

OLD and NEW are builds without and with the trial files, made with `tools/engine/profile/build.mjs`. Numbers: `results.json`, `game-*.json` and `grille-*.json`.
