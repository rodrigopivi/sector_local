# First movement and the view back from Colón

19 December 2026 • Changes against 7023095. The game prepares one silent audio context while loading and submits the Municipal flag and Cathedral fine detail to the existing street preparation queue, one draw per frame. Normal visibility, game input and scene assets stay unchanged.

## First input

Creating a context in a fresh visible Chrome process took 108 ms in isolation and 119 ms with an explicit 48 kHz sample rate. A second context in the same browser was cheap. This explains why successive runs in one process can miss the hitch. The device setup cost now occurs before control becomes available. Its effect on total startup time was not measured. Browsers that reject early creation retry on a trusted gesture and may still incur that cost.

The [original desktop trace](../QA_22/views/desktop-settled.json) and [repeat](views/desktop-settled.json) use the same visible Chrome WebGPU route on Apple Metal 3, DPR 1, 960 × 540, low textures, dawn. Both start from X 63, wait 2.5 seconds, then sprint without an earlier keypress. Two more legs approach and turn at Colón.

| Worst frame interval in ms | Before | After | After median | After p95 |
| --- | ---: | ---: | ---: | ---: |
| Entry | 116.6 | 16.7 | 8.3 | 8.7 |
| Approach | 9.3 | 9.4 | 8.3 | 9.2 |
| Reverse | 58.4 | 50 | 8.3 | 8.8 |

The [before](../QA_22/views/desktop-settled-turn.jpg) and [after](views/desktop-settled-turn.jpg) views retain the same lamp silhouette, façade shadows and paving lines. The street remains quieter than the photographs. This is a single desktop comparison. To repeat from the project root, copy the QA_22 runner with its output paths redirected.

```sh
mkdir -p qa-output/CORE_14
sed 's/QA_22/CORE_14/g' tasks/evidence/QA_22/walk.mjs >qa-output/CORE_14/walk.mjs
node qa-output/CORE_14/walk.mjs desktop-settled . gpu
node tasks/evidence/CORE_14/audio.mjs
```

Run in a separate checkout to preserve recorded files. The audio check uses the production build and updates the original ART_12 harness to require a suspended context and no audio graph before the gesture. Both emulated touch and desktop Chrome passed playback, pause, silence, saved mute and reload. Both saw 21 unique local URLs with no external requests. No physical phone measurement.

## Headless WebGL 2

Run `node tasks/evidence/CORE_14/reverse.mjs review . gl`. The Vite probe records Three.js render pipeline creation without adding instrumentation to the shipped game. Each fresh page waits 5.5 seconds at spawn then jumps through the six QA_22 views at 960 × 600 and repeats them warm. The two programs first created on reversal were the 1,281-vertex flag and 43,140-vertex Cathedral mesh. None was created on reversal after the change. Median draws remained 305 on reversal and 89 on entry.

| Trace | Cold entry peak ms | Cold reversal peak ms | Warm maximum ms |
| --- | ---: | ---: | ---: |
| [Before 1](views/before-0.json) | 116.7 | 250 | 16.8 |
| [Before 2](views/before-1.json) | 116.7 | 100 | 16.8 |
| [Before 3](views/before-2.json) | 116.7 | 100 | 16.8 |
| [After 1](views/after-0.json) | 116.7 | 66.7 | 16.8 |
| [After 2](views/after-1.json) | 116.6 | 50.1 | 16.8 |
| [After 3](views/after-2.json) | 116.8 | 50 | 16.8 |

The hard jump to X 76 still exceeds 100 ms with zero new render pipelines recorded. It skips the eastern approach. Investigate scene updates and uploads during this jump separately. Even the improved reversal misses a 60 fps frame budget. The tests do not establish sustained phone performance.

The production build has 31 files and 27,329,796 bytes, up 478 bytes. JS compressed at gzip level 6 totals 449,156 bytes, up 140 bytes. Vite retains its large chunk warning.
