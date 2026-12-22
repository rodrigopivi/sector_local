# DCC_13 · Matched asset review

The [raw report](report.json) pairs the original DCC_03 door with the
lossless Meshopt version. The inputs came from the [pinned export](../DCC_03/README.md).
Both belong to the project. No additional art or runtime dependencies.
Keep the plain GLB for this tiny fixture. Its gzip payload is 910 bytes.
The compressed GLB takes 1,156 bytes plus 6,499 for Three's local decoder.
The decoder is loaded only by the candidate.

## Repeat

Run the DCC_03 recipe first. Use the first export directory from the
specific study you want, containing both GLBs. The runner checks both
digests and writes only under a new, unique scratch directory. Use the
printed pair directory for the second command.

```sh
node tools/blender/review/capture.mjs qa-output/DCC_03/study-XXXXXX/first
node tools/blender/review/check.mjs qa-output/DCC_13/pair-XXXXXX
node --test tests/dcc_13.test.mjs
```

The runner never promotes a capture to an accepted baseline. Inspect the
images, fill in manualCritique on the new report and run the checker again.
Archive each accepted pair separately. A recorded result establishes data
completeness only. Physical measurements and visual judgment remain required.

## Scope of the measurements

Capture revision 5ff4848. Vite builds the probe in memory with the game's
createRenderer and drawFrame including CORE_26. Playwright intercepts
all requests locally. No listening port, external asset, or production
deployment. Transfer figures use gzip level 9 on actual inputs, excluding
HTTP overhead. This measures an isolated asset after renderer startup.
It does not measure whole-city startup, network throughput or gameplay.

One headless Chrome process, three fresh browser contexts per backend
per variant. Alternate which variant starts first. Request WebGL 2 by
hiding navigator.gpu and check the resulting backend for every start.
Each context renders two poses at both desktop and touch landscape sizes,
two scales and two light presets. Touch here measures viewport only.
High uses native pixels and Low uses 75% per axis. Seed 33 is reserved
for repeatability. This fixture has no random choices. Rain is represented
by reduced surface roughness under night light. No city rain simulation.

Each start contributes 30 frame intervals per pose after settling.
The first pair records screenshots. Compare all PNG digests within
each backend. Never compare files across different backends as a gate.
Measure first submit from asset activation through local fetch, optional
decoder initialization, parse, material binding and first render call.
The following animation frame is a scheduling observation, not a GPU fence.
Report median of three per-start p95 values plus maximum observed gap.
Check paired regressions per pose as well as across the matrix. Ten
mount/dispose cycles per start compare renderer geometry and texture
counts to an empty lit scene. The decoder and input buffer remain resident
until page close. Counters do not prove absence of driver or heap leaks.

## DCC_08 handoff

Use schedule(views) from [plan.mjs](../../../tools/blender/review/plan.mjs)
with the portal's actual camera coordinates and feed the same independent
plan to review(report, read, plan). Each pose supplies the eye position.
Replace fixture targets, FOV and distance labels with the agreed game poses
in that plan. The read callback returns bytes for each relative image path.
Use a separate integration adapter for the live procedural and GLB surfaces.
The door runner deliberately accepts only the two pinned fixtures.
Capture the full street, wet weather, walking, cancellation, rollback,
frame stalls and physical devices before a production decision.

## Observed costs and critique

The shared harness bundle was 745,415 bytes or 204,701 gzipped. The 32
matched pairs are byte-identical within each renderer. Compare the
[oblique control](control/gl/oblique-High-desktop-sunrise.png) and
[candidate](candidate/gl/oblique-High-desktop-sunrise.png). The handle
remains on the left and the narrow exposed edge is intact. In the
[night view](candidate/gpu/oblique-Low-touch-night.png) contrast and edge
definition fall off. Both variants have the same limitation. This simple
fixture cannot establish the visual benefit of a carved surround.

| Headless backend | Input | Decoder ms | First submit ms | Frame p95 ms | Worst ms | CPU bytes | Geometry bytes |
|---|---|---:|---:|---:|---:|---:|---:|
| WebGPU | Plain | 0 | 11.1 | 17.4 | 17.9 | 4,384 | 1,296 |
| WebGPU | Meshopt | 3.0 | 14.2 | 17.5 | 18.3 | 4,704 | 1,296 |
| WebGL 2 | Plain | 0 | 12.7 | 17.2 | 18.0 | 4,312 | 1,224 |
| WebGL 2 | Meshopt | 2.8 | 15.2 | 17.4 | 18.7 | 4,632 | 1,224 |

Three draws and 25 triangles include the output pass. Two draws and 24
triangles belong to the door. Both textures belong to the renderer.
All 120 teardown checks returned to baseline. Geometry bytes sum the
typed arrays as a GPU upload estimate, excluding driver overhead.
CPU figures add the source file length and can double-count shared
buffers. Decoder working memory and JavaScript objects are excluded.
The initial experiment sampled counters after frame reset and saw zero
draws. The archived rerun records counters immediately after submission.
