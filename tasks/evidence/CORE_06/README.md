# CORE_06 · Frame pacing in the plaza

14 December 2026 · [Inspect the matched frames and timing table](index.html)

## Reproduction

Run `npm run build` then `FRAME_DIR=qa-output/CORE_06/replay node tools/frame-route.mjs` with Chrome installed. The earlier runtime is eb0851a with only tools/frame-route.mjs added. Each route.json identifies the main bundle by SHA-256 and includes the raw timings, viewport, renderer and screenshot hashes. Use a fresh output directory for each run.

The test uses local production files, headless Chrome 159 and DPR 1. Desktop runs at 1280 × 720 on WebGPU and forced WebGL 2. Touch emulation uses 390 × 844 on WebGL 2. Reduced motion selects each lighting endpoint immediately. The clock runs at native speed during measurement. The harness discards 12 submitted frames, samples the next 60 intervals between callback starts and freezes time only for each still. The organ, fountain and two night views use the same camera controls on both builds.

The rate counts animation callbacks that issue draws. CPU time measures the instrumented callback, including any submission stalls. GPU completion and physical presentation are unmeasured. Short stationary runs cannot establish sustained performance, thermal behavior, input latency or the quality of motion while walking. ART_03 still needs real laptop and phone measurements. The 30 fps choice follows the primary coarse pointer as a proxy for touch-first devices. CORE_05 retains adaptive quality.

## Diagnosis

The original loop waited at least 33.333 ms since the previous draw. Two rounded 60 Hz timestamps can differ by 33.3 ms, making the loop wait an extra refresh. The revision keeps a deadline, accepts half a millisecond of rounding and skips missed slots. Returning to a visible tab resets the lighting delta. The fountain and rain retain absolute time. The frozen clock submits once and camera changes still draw directly.

An intermediate version averaged 30 fps under touch emulation but alternated 50 and 17 ms intervals in rain. A test reproduced phase drift at 59.94 Hz. Anchoring near-matching deadlines to the latest refresh fixed the simulated case. Tests also cover 60.06 Hz, 30–240 Hz displays, long stalls, reset and duplicate timestamps.

## Results

| Browser configuration | Submissions/s before → after | Worst p95 interval before → after |
| --- | --- | --- |
| WebGPU desktop | 21.8–22.8 → 60.0–60.1 | 50.3 → 17.4 ms |
| WebGL 2 desktop | 22.1–22.5 → 60.0 | 50.9 → 16.9 ms |
| WebGL 2 touch emulation | 21.3–22.2 → 30.0 | 50.7 → 34.2 ms |

The final rainy touch p95 was 33.6 ms. The slight desktop overshoot reflects the short sample and native callback timing. All 12 PNG pairs matched exactly, and median draws per submitted frame were unchanged. Rain on WebGPU remained the heaviest view by draw count at 233. Higher submission rates increase total work per second, so measure battery and GPU load during sustained play.

The minified main bundle grew from 918,317 to 918,715 bytes (+398). That is the uncompressed entry script alone. QA_10 should measure actual transfer through first control again on the integrated build.
