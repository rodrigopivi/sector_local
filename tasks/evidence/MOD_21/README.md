# MOD_21 — Leftovers of the clean-up removed

25 December 2026, on base `a155cd4`. Tested commit: `b767857`. The commit after it adds only this folder.

## What went, and how it was proven unused

Each name was searched in code, tests, tools, content, packages and documents, including names put together while running.

| What | Proof |
|---|---|
| `fluted`, `capA` and `capB` in `src/northPilot/doorway.json`, with their recipe in `doorway.py`. The file goes from 70,153 to 55,051 bytes | Only `src/northPilot/houses.ts` loads the file in the game. It uses `leafA`, `leafB`, `guardL` and `guardR` by name. `dcc_15` measured the three parts by name; those lines went too. `core_40` goes through whatever parts the file has, and passes |
| `assets-source/blender/architecture/sanFrancisco/portal.py` | It made only `portal.glb`, which MOD_20 removed. `tools/blender/sanFrancisco/build.mjs` builds only `church.py`. No other tool or recipe names it |
| The study step of `tools/startup-budget.mjs`, its option `study` and the report field `study` | It looked for `a.switch`. Nothing in `src` makes such a link. No code reads the field except one test line, also removed |
| Three style rules for buttons in `nav` in `src/style.css` | The game makes one `nav`, in `src/tour.ts`, with a list, a slider and a text. No code adds to it. On the running start page it holds 0 buttons. `tools/residents/studio.html` has such buttons, but uses its own styles |

The build is 11,708 bytes smaller.

## Checks

| Check | Result |
|---|---|
| Blender check of the kit, pinned 4.5.18, each recipe built twice | Passes. `balcony`, `doorway` and `house` are byte for byte what the recipes build |
| Start page before and after, WebGPU, 1280 × 720, 800 × 450 and 390 × 844 | Same place, size and style of every visible element. With the canvas hidden, 0 pixels differ |
| `npx tsc --noEmit` | Passes |
| `tools/startup-budget.mjs` on the new build | Passes in all four cold starts, 22.08 MB each, limit 30 MB |
| `npm test`, one full run | **1,388 of 1,396 pass, 7 skipped, 1 failed: `plaza`** |
| `plaza` alone, base and new in turns | 4 of 4 on the base, 4 of 4 on the new build |

With the canvas shown, 0.10 to 0.39% of the pixels differ by more than 6 of 255. The base differs from itself by 0.03 to 0.39%. At 1280 × 720 and 800 × 450 the pixels lie at the fountain, whose water moves.

| Before | After |
|---|---|
| ![](start-before.jpg) | ![](start-after.jpg) |

**The failure.** In the full run, `plaza` waited 10 seconds for the first picture and gave up, before it compared anything. Alone, a cold start took 5.5 to 6.2 seconds in the startup tool. The full run starts many tests at once, so a slow start under load is likely, but this is not proven. The full run was not repeated, and it was not made on the base.

## Not verified

- The start page pictures were not taken with WebGL 2.
- The five skipped Blender tests of `npm test` were not run here. The other two skipped tests need local models.
- One Mac, headless Chrome. No phone.

## Left over, outside this card

- The comment on line 37 of `src/northPilot/houses.ts` still says that the file holds a fluted shaft and two capitals.
- The link to `portal.py` in `tasks/evidence/DCC_08/README.md` no longer works, and its command to rebuild the portal needs the old file.
- QA_32 proposed a corrected portal made by changing `portal.py`. Whoever takes that up finds the recipe in the history: `git show a155cd4:assets-source/blender/architecture/sanFrancisco/portal.py`.
