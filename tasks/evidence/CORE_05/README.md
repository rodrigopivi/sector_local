# CORE_05 · First control, recovery and graphics

Headless Chrome, base 57af55b. No handset or sustained hardware benchmark. Production files total 27,444,302 bytes, up 5,960. Browser transfer figures below include the navigation and completed resource entries. The complete build itself fits the 30 MB budget. No observed cross-origin runtime requests.

## Walking and first visits

[Base](base.jsonl) and [staged launch](walk.jsonl) use the same 960 × 600 Low view. Each row pairs a new browser context with repeat navigation. The browser process can reuse GPU caches. Times through the first observed keyboard displacement include Playwright polling. Hold W in the plaza or D from the Mercaderes encounter for another 3.2 s, about 12 m. These are short spawn walks. They do not measure continuous travel across the city.

| Backend and spawn | Base cold / warm ms | Staged cold / warm ms | Staged cold MB | Cold p50 / p95 / max frame ms | Warm max ms |
|---|---:|---:|---:|---:|---:|
| WebGL 2 plaza | 3760 / 3273 | 3757 / 3336 | 20.57 | 16.7 / 33.4 / 133.3 | 49.9 |
| WebGL 2 pilot | 7577 / 4053 | 4325 / 4028 | 20.59 | 16.7 / 16.8 / 50 | 33.4 |
| WebGPU plaza | 3255 / 2964 | 3034 / 2890 | 20.57 | 16.7 / 33.3 / 33.4 | 33.4 |
| WebGPU pilot | 3804 / 3441 | 3662 / 3454 | 20.59 | 16.7 / 16.8 / 33.3 | 33.3 |

One sample per cell cannot establish a speedup. Cold GL plaza peaked above the original 83.3 ms. The cold GL regression checks both spawns, displacement over 8 m and no recorded gap of half a second or more. Run it separately from concurrent browser suites.

[Debug jumps](jumps.jsonl) use development builds. Each of 24 pairs visits a named point then the keeper in the same task, 120 ms between pairs. The second camera wins. No synchronous draw in any of eight 48-placement runs. All medians were 16.7 ms. Without a pilot the first visit peaked at 300 ms on GL and 350 ms on GPU, then at most 16.8 ms warm. With a pilot the peaks were at most 16.8 ms. First use still costs time. We kept existing street preparation and avoided adding more work before control. Street geometry remains eager because the tour, lighting, ground and collisions share those builders.

## Failure checks and visual review

[Landscape before](gl-before.jpg) and [after](gl-settings.jpg) show the same plaza spawn at dawn on touch WebGL 2, 844 × 390. The new graphics selector stays distinct from resolution. Vertical spacing tightens but the bottom controls remain visible. [Desktop before](gpu-before.jpg) and [after](gpu-settings.jpg) use WebGPU at 960 × 600. The [progress bar](gl-loading.jpg) counts stages. It can pause while a single builder runs. [Retry](gl-retry.jpg) follows a delayed then aborted preview JPEG. A successful reload records stages 0–7 and ready. The [local sky](gl-fallback.jpg) preserves readable paving and character contrast at the cost of reflection detail. Its dismissible message obscures part of the horizon on a phone. [Night rain on Low](gpu-low-rain.jpg) retains visible streaks, wet reflections and illuminated towers. Touch and desktop both used reduced motion.

On each backend recovery.mjs also aborts an ARM KTX2 map, retries in place, checks six tier changes, then interrupts HDR and verifies movement and successful reload. A full reload clears partial scene state but loses unsaved position. A request that never resolves can still delay startup. Preview and one set of detailed maps stay resident after upgrading to prevent repeat downloads. Manual settings are fixed. Auto has a one-way step down. Low and Medium coincide on a 1× display.

## Reproduction

Run npm run build and create qa-output/CORE_05. Set BASE to the absolute production directory of 57af55b for before captures and baseline runs. Leave it unset for current runs. Use Chrome with WebGPU available.

```sh
node --test tests/core_05.test.mjs
node tasks/evidence/CORE_05/walk.mjs
node tasks/evidence/CORE_05/jumps.mjs
node tasks/evidence/CORE_05/recovery.mjs
node tasks/evidence/CORE_05/stream.mjs
```

## Throttled High

At 8 MB/s down, 1 MB/s up and 60 ms latency, hold both resident geometry and a detailed paving map until the player advances a metre. Verify visible progress, release both requests, then reverse a metre once both have arrived. Reversing avoids running into the fountain on slow loads. [Base](base-stream.jsonl), [current](stream.jsonl) and [repeat](repeat.jsonl) reached about 24.98 MB after both assets. The initial staged run transferred 19.18 MB on GL and 16.56 MB on GPU through first movement. Median and p95 stayed near 16.7 and 33.3 ms. Worst GL intervals were 567, 583 and 417 ms, respectively. GPU peaked near 150 ms each time. Input works on either side of the transfer, but a cold hitch is still visible under this stress case. These figures include the walk toward the fountain and background warmup, so they cannot assign the stall to a specific asset.

The [short route](short.jsonl) with SHORT=1 keeps the player near spawn. Worst intervals of 550 and 150 ms show that the fountain approach is unnecessary to reproduce this.

The original debug run exposed no synchronous draws, but the broader menu test later exposed a WebGPU pipeline race. A camera jump could reveal a mesh during asynchronous compilation. Debug jumps now coalesce until outstanding preparation finishes. [Retest](final-jumps.jsonl) shows zero synchronous draws, cold peaks of 350 and 367 ms and warm peaks of 16.8 ms. The menu tests passed on both renderers. Before the GL warmup the full suite passed 742 with two skips and two failures in the riding frame-time assertions. Both passed in isolation without changing the thresholds.

## Resident warmup

In a diagnostic GL run, timing calls on the WebGL2RenderingContext prototype showed a texture upload taking 73 ms and a program status query taking 175 ms within a 450 ms frame. Paving was already high and residents still loading. The diagnostic wrapper perturbs timing and is excluded from comparisons.

Ordinary GL loads now submit the first resident's face and clothing materials to compileAsync. The resident group stays out of live draws until that work settles. Simulation continues, and a rejected compile restores visibility. Pilot mounts retain their shared data handoff and WebGPU retains its existing pipeline path. [Matched short route after warmup](warm.jsonl) recorded 217 ms worst on GL versus 550 ms before, with the longest measured render callback down from 536 to 102 ms. GPU stayed near 150 ms. The change reduces the spike in this sample. Texture uploads and other cold draws can still hitch. No physical GPU or phone conclusions follow from these headless timings.

[Final Low walks](checked.jsonl) passed both GL regression cases. Cold GL plaza movement took 3.94 s with a 67 ms peak. GL pilot took 8.23 s with a 233 ms peak, showing the spread on the unchanged pilot warmup path. GPU plaza and pilot took 2.86 and 3.79 s with 167 and 33 ms peaks. [Final throttled High route](long.jsonl) peaked at 233 ms GL and 133 ms GPU with 24.98 MB through asset completion. The final full run again passed 742, skipped two and failed only the two concurrent keyboard riding interval checks.
