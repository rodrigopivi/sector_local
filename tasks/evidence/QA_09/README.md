# QA_09 · Capture drift diagnosis · 14 December 2026

Owner iris. Base `69ae0b8`. Measured on one Mac with an Apple GPU (WebGPU adapter `apple / metal-3`) in headless Google Chrome 159.0.8154.58 driven by Playwright. All captures are 1280 × 720 or 800 × 450 at DPR 1. These are headless measurements on one machine, not a hardware survey.

## Summary

The intermittent ART_02 mismatches are single-frame rendering transients in the WebGPU backend. They come from the sun's cascaded shadow path and touch only a few dozen pixels on the bronze fountain. Scene time, camera history, event order, the screenshot readback and the HUD are not involved. The harness now redraws each pose without moving the camera or advancing time until consecutive captures agree. It records every transient with a pixel report and keeps the exact comparison between fresh pages. No runtime code was changed.

## Reproduction

The original harness failed 2 of 7 consecutive full matrices on `69ae0b8`. Both failures were on the second page and on the first pose after navigation.

| Run | Pose | Difference |
| --- | --- | --- |
| ART_02 (historical) | desktop Municipalidad | 59 pixels, 90 channel values, max 7 |
| loop 4 | compact study Portal | 2 pixels, max 1 |
| loop 6 | desktop Apertura | 93 pixels, 164 channel values, max 48 |

[Historical ART_02 difference](images/art02-municipalidad-diff.png) · [Apertura canonical](images/apertura-canonical-fountain.png) · [Apertura transient](images/apertura-transient-fountain.png) · [Apertura difference](images/apertura-transient-diff.png) · [Catedral difference](images/catedral-transient-diff.png). Yellow marks changed pixels over a darkened frame. Every plaza case sits on the bronze column and basin rims. The two images are indistinguishable at normal size.

## Isolation

[experiments.json](experiments.json) holds every count. Unless noted, each line samples Apertura three times on each of 60 fresh pages (180 draws) with the harness's frozen clock and two draws per pose.

| Condition | Draws | Transients | Reading |
| --- | --- | --- | --- |
| Unmodified build | 180 | 9 | Always the same alternate image, `1d5f96a6f5f6` |
| After 5 s idle | 180 | 6 | Not a load-time race |
| Three readbacks per draw | 180 | 6 | Readbacks agree. The alternate is in the presented frame. |
| Forced major GC before the second draw | 60 | 3 | Not garbage-collection timing |
| Spray and foam removed | 180 | 3 | Same pixels flip on the bronze |
| Spray buffers static | 180 | 6 | Not the per-draw buffer upload |
| GTAO removed / bloom removed | 180 / 180 | 3 / 5 | Postprocessing not required |
| Shadow maps redrawn on every draw | 180 | 5 | Not the skipped-update path in `lighting.ts` |
| **Sun shadows disabled** | 180 | **0** | Shadow path required |
| **WebGL 2 on the same GPU** | 120 | **0** | WebGPU only |
| One long-lived page, any predecessor, 0 to 8 frames between draws | 420 | 0 | Mostly affects young pages |

- **Simulation time.** Every scene callback receives 1000 ms, `performance.now()` returns 1000 and `Date.now()` stays at the epoch. Each run report asserts this. Rendering Apertura with the scene clock at 0, 1016 or 1033 ms changes 1378 to 1481 channel values. The transient changes 164 at the same time value. `experiments/timeprobe.mjs` reproduces this.
- **Camera history.** Direct jumps and the full matrix sequence give identical hashes for Municipalidad, Pileta and Vista alta on both presets across 8 pages. Transients also appear when Apertura is redrawn from Apertura.
- **Event order and draw commands.** Logging rAF callbacks and dispatches shows the same order for transient and normal draws. An instrumented variant logged frame ID, draw calls and render calls for each `post.render()`. Each draw in both cases had 296 draw calls and 18 render calls, two frames apart, with the shadow passes included.
- **GPU presentation.** Once a transient is presented, it stays the same through immediate and delayed readbacks. The next stationary draw always returned the canonical frame in these samples.
- **Render history.** The transient matches a known stale frame. A single draw immediately after load produces `2ef1f2fc852f`. That frame and the transient share the same 93 changed pixels with identical values. The current second stationary draw exists to correct this stale frame. A transient is a later draw that occasionally reproduces it on the GPU.

## Cause

The CPU submits the same commands and uniforms for transient and normal draws. Sometimes the WebGPU backend (three r180 WebGPU renderer on Dawn and Metal) still presents a frame whose shadowed bronze matches the stale first draw after load. Disabling sun shadows or using WebGL 2 on the same GPU removes the transient. The exact defect below three's command stream, such as a missing synchronization on the shadow map, is unconfirmed. Fixing it would require renderer or browser work outside this card. A renderer change could not explain the ART_02 variance more fully than this evidence does. No scope change was requested.

## Fix

`tools/capture.mjs` keeps the existing pose sequence and its two draws. It then captures, redraws the same pose by repeating the same change event or study button, and captures again.

- Two consecutive identical captures settle a pose. After any differing capture, three are required. Redraws stop at 8 and fail as `Unstable`.
- Each differing capture is saved as `<pose>-run<N>-transient-<hash>.png` and listed in the run JSON with its draw index, count and pixel report.
- The settled frame is compared exactly with page 1 on every later page. A mismatch still fails and now records pixels, channel values, maximum difference and bounding box.
- Each run JSON adds the user agent, WebGPU adapter, frozen clock check, scene callback count, presentations per pose, predecessor pose, draw count and capture sequence. `summary.json` tallies every captured hash per pose.
- `QA_RUNS` sets the number of fresh pages, and `QA_SAMPLES` forces extra redraws to measure transient rates. `QA_POSES` limits the matrix to named poses in their original order. Use `QA_INJECT=flicker` to add one transient and `QA_INJECT=drift` to cause a persistent difference on the last page. These perturbations only change the canvas CSS on the test page. `QA_INJECT=1` is unchanged.

The settled frames are byte-identical to the original harness's first captures for all 144 images in a passing original run. The full matrix takes about 1 min 55 s instead of 1 min 12 s because of the extra capture per pose.

## Acceptance results

| Check | Result |
| --- | --- |
| `QA_DIR=qa-output/QA_09/accept/matrix-a npm run qa` | exit 0, 144 matching pairs, 0 transients ([reports](runs/matrix-a)) |
| `QA_DIR=qa-output/QA_09/accept/matrix-b npm run qa`, immediately after | exit 0, 144 matching pairs, 0 transients ([reports](runs/matrix-b)) |
| `QA_INJECT=1 QA_DIR=qa-output/QA_09/accept/inject npm run qa` | exit 1, `QA sentinel` reported |
| Five further full matrices | all exit 0. Five transients were redrawn and recorded, including one on the first Catedral capture that would have failed the old harness ([extra.json](runs/extra.json)). |
| Replay, `QA_RUNS=10 QA_SAMPLES=4`, Apertura to Vista alta | exit 0, 252 matching pairs, 1,128 captures, 5 transients (all desktop Apertura) ([summary](runs/replay/summary.json)) |
| `node --test tests/capture.test.mjs` | 6 of 6 pass |
| Local merge with main `5da94a1` (ENV_14 to ENV_18, not pushed): `npm test`, then the matrix twice, then `QA_INJECT=1` | 29 of 29 tests pass. Both matrices exit 0 with 144 matching pairs. One Apertura transient (90 pixels, max 48) was redrawn and recorded. The sentinel run exits 1 with `QA sentinel`. |

## Regression test

`tests/capture.test.mjs` runs with `npm test`. It checks the PNG decoder and comparison against the recorded ART_02 pair (59 pixels, 90 values, max 7). It also checks the settle rule. It replays Flores, Municipalidad, Pileta, Pórtico and Vista alta on two fresh pages per preset and checks clock, backend, predecessors and capture sequences. It proves that `QA_INJECT=1` fails with the sentinel, that persistent drift fails with a pixel report, and that an injected transient is redrawn and excluded. During development, a real WebGPU transient was also redrawn and excluded.

## Reproduce the diagnosis

```sh
npm run build
node tasks/evidence/QA_09/experiments/stress.mjs qa-output/QA_09/stress 60
node tasks/evidence/QA_09/experiments/variant.mjs noshadow src/lighting.ts "sun.castShadow=true" "sun.castShadow=false"
DIST=qa-output/QA_09/variants/noshadow node tasks/evidence/QA_09/experiments/stress.mjs qa-output/QA_09/noshadow 60
NOGPU=1 node tasks/evidence/QA_09/experiments/stress.mjs qa-output/QA_09/webgl 40
node tasks/evidence/QA_09/experiments/timeprobe.mjs <canonical Apertura PNG> 0 1000 1016 1033
```

The variant builder patches source text during a Vite build into `qa-output/QA_09/variants/<name>`. `src` remains unchanged. The patches used for the table are listed in [experiments.json](experiments.json). To log draws, patch `post.render()` in `src/lighting.ts` to append `[renderer.info.frame, drawCalls, calls, cameraChanged]` to `window.qaDraws`.

## Limits and handoff

- The tests cover one Apple GPU and one Chrome build. The transient rate depends on page age and machine load. On young pages, 3 to 5% of Apertura draws were affected. It was lower for poses later in the tour. The probability that two consecutive transients give a false settle is negligible in these measurements. If it occurs, the exact cross-page check still reports a mismatch.
- The WebGL 2 lighting review route (`LIGHT_REVIEW`, compact) was not rerun. It uses the same settle loop.
- SwiftShader WebGL timed out at 1280 × 720 and no software WebGPU adapter is available on macOS Chrome. A GPU-independent control is still missing.
- This harness does not remove the renderer transient. Live gameplay on WebGPU may still show it as a one-frame shimmer on shadowed bronze. That visual effect is for the lead to assess.
- For ART_03, use the settled frames and the per-pose `transients` list. Pass `QA_SAMPLES` to measure whether art changes alter the transient rate. Changing any shadow parameter changes the baseline hashes, so record the old and new revisions with both images.
- Proposed follow-up idea: a renderer card to reduce this case to a minimal three r180 WebGPU shadow scene, test a current three and Chrome, and report upstream if it persists.
