# CORE_53 — First walk into Mercaderes

26 December 2026. Baseline 85a4dd75. The change is in the Arequipa startup callback. The game still prepares one hidden item at a time. No changes to the graphics settings, shaders, street rules, movement or assets. The built scripts grew by 283 bytes uncompressed.

## What stopped the walk

The plaza temporarily exposes a hidden object while asking Three to collect its materials, then restores the original visibility immediately. The callback awaited the pacing delay before asking Three. Even on desktop, where that delay was already resolved, awaiting it yielded to the caller. The block was hidden again before the request. Its first real appearance therefore paid the whole bill.

The [profiles](long.jsonl) show what happened. On WebGL 2, at (48, −45), four program queries took 504 ms in a 618 ms frame. On WebGPU the gap was 608 ms and callbacks took only 3 ms. A second instrumented build timed first draws by scene path (the names rows). At that corner, Calle San Francisco becomes visible. On WebGPU a standard pipeline for the church and a shadow pipeline were submitted just before a 610 ms gap. The WebGPU trace locates the wait outside JS, without directly timing individual driver operations. The shop and monastery also came in late farther along. Preparing the same objects while exposed removed the large gaps on both backends.

The first candidate queued every mesh even at rest. The “after” profiles in long.jsonl refer to that experiment. The full suite caught 65 and 59 extra shapes during the ENG_10 cleanup check. The final version primes the first item, waits for actual displacement, then submits the rest with a pause after each. This avoids registering the distant streets during an idle launch. ENG_10 then passed 7/7. The temporary visibility ends synchronously, even while compilation is outstanding. Both focused tests pass. The original scheduling failed the visibility assertion before the loop was factored out.

## Five rounds

Median of each walk's longest frame in ms, then median time to first controllable frame in ms. [All 40 observations](measure.jsonl) include the five longest gaps, JS work and approximate positions per walk.

| Renderer | Visit | Worst frame before → after | Start before → after |
|---|---|---:|---:|
| WebGPU | Simulated first | 611 → 85 | 9898 → 10006 |
| WebGPU | Return | 111 → 23 | 4145 → 4106 |
| WebGL 2 | Simulated first | 621 → 65 | 10205 → 10145 |
| WebGL 2 | Return | 205 → 24 | 4265 → 4269 |

No consistent startup penalty. WebGPU first starts rose 108 ms at the median, with ranges 9802–10035 and 9832–10065. Three of five matched pairs started faster. A small slowdown cannot be ruled out. WebGPU now has an 84–86 ms first step on simulated first visits. Check this with CORE_54. WebGL 2 still had a smaller pause near (71, −63), 64–69 ms. The return used the same browser profile and shader salt as the immediately preceding first walk. QA_35 measured a larger return stall with its own warmed profile on an earlier revision. Do not mix those baselines.

## Reproduce

Use an isolated checkout and a fresh qa-output/CORE_53 directory. Build each revision into its own before or after subdirectory with npx vite build --outDir. Run rounds.sh through the serial queue on AC power with both preview ports idle. Run summary.py with Python 3. For driver calls run run.mjs with Node and arguments long webgl before 0, then repeat for webgpu. The optional names diagnostic wrapped the first direct draw in gradualDraws.show, logging draws over 10 ms with their parent names to window.__made. It was removed before measuring.

The probe reuses QA_35's headless Chrome setup, 1440 × 900 at 2×, High, local files, a fresh profile and a negligible shader perturbation to imitate a first visit. It waits for residents and 3 s, follows the same outward route to (110, −66) with keys, and records another 200 ms. The original comparison alternated order, then the final version repeated all 20 candidate walks against the retained controls. These are laptop results. No phone or network download measurement. This route does not test the known first-turn hitch, which can still take around 0.2 s. La Marina remains dark at night and the road stays dry in rain.

## Picture and regression review

All [12 final pairs](final.json) match pixel for pixel at 960 × 540, High, reduced motion, six poses per renderer. The corner shows continuous arches, paving and trim. The [initial comparison](initial.json) retained two WebGL differences from the loading loop advancing the crowd. For repeatability pictures.mjs freezes loading and play time and releases preparation for the scripted poses. Timing runs use the normal game.

The first attempt prepared everything at rest and registered 65 and 59 extra shapes in the two idle checks. The final version waits for a step after the first item. Both new tests and all seven focused ENG_10 checks passed.

Final npm test passed 1,396 with 7 skipped and no failures.
