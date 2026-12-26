# QA_36 — Run only the tests a change needs

26 December 2026. Laptop with 16 processor threads, Node 22.19. The game does not change.

## Times

| Command | Time | What ran |
| --- | --- | --- |
| `npm test` | 6.5 min without the build, 4 to 6 on the runs of CORE_54 the same day | 216 files, 1,406 tests |
| `npm run test:changed`, one file (`src/rain.ts`) | 54 s and 4 s for the types | 44 files, 321 tests |
| `npm run test:changed`, the five source files of CORE_54 | 43 s and 4 s for the types | 63 files, 433 tests |
| `npm run test:smoke` | 19 s | Start, walk and ride, on WebGPU and WebGL 2 |

One run each. A file that most of the city uses, such as `src/houseParts.ts`, reaches over 130 files. All 194 quick files together took 89 s, so that is the most to expect.

## How it chooses

`tools/tests.mjs` reads the imports, the modules loaded through Vite and the paths in each file as text, and follows them from the changed files to the tests. Tests that open Chrome and twelve slow files wait for the full suite. A slow one still runs for the paths that it is about. All are printed. [times.mjs](times.mjs) prints the seconds of each file, to renew that list.

## Checks

- **Nothing missed.** Every source file was made to record who loads it, for one run of the 194 quick files. 181 of them loaded 234 source files, 7,616 pairs. The choice contained all of them. It chose 13,191 pairs, so it runs more than it must. The markers were removed again.
- **The browser check fails on a broken game.** With the W key disconnected: "the player did not walk". With the bicycle held still: "the bicycle did not turn". Both on both renderers.
- `tests/qa_36.test.mjs` covers the choice itself.
- Full suite once on the finished files: 1406 passed, 7 skipped, none failed, 256 s.

## Limits

- A path that a test puts together from pieces is not seen, except for the usual `load('name')`. A test that loads names it cannot read follows all of `src`.
- A change in a picture or sound is only followed when a file names it. Otherwise the command says that no quick test covers it, and it fails when nothing else ran.
- A failure of a slow or browser test is seen only with the batch. That is the price of the shorter wait, and the reason to keep batches small.
