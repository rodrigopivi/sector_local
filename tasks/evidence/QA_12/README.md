# QA_12 · WebGL 2 capture drift · 14 December 2026

Owner iris. Base `14752b7`, the same production build FX_05 recorded as its revised build (`index-CIEmxftz.js`). Diagnostic tool committed in `30b1e5c`; every run under `runs/` used that commit. Measured on one Mac (Apple M4 Max, ANGLE Metal for WebGL 2, WebGPU adapter `apple / metal-3`) in headless Google Chrome 159.0.8154.59 driven by Playwright. These are headless results on one machine, not a hardware survey. No runtime, art, capture tool, baseline or board file was changed.

[Coordinator replay and separate WebGPU transient](integration/README.md)

## Summary

The FX_05 WebGL 2 drift comes from the procedural **leaf texture**, not from the scene, the camera, the seed or the rain change. `src/gardens.ts` draws the tree foliage into a 256 × 256 Canvas 2D canvas with 2,250 antialiased ellipses. On WebGL 2 pages, Chrome produces one of two different rasterizations of that canvas from launch to launch. They differ at 295 of 65,536 texels on ellipse edges. RGB differs at 263 and only alpha differs at another 32. Every changed frame pixel lies in tree foliage, which is why the Nave and Órgano views, which show no trees, never changed.

- The leaf canvas hash predicts the WebGL 2 frame exactly in every page where it was recorded (140 WebGL 2 pages in 22 runs; the first 3 pages predate canvas hashing).
- The two variants reproduce the FX_05 differences pixel for pixel: dry Catedral 1,789 px / max 103, wet Catedral 1,785 / 103, wet Pileta 494 / 23, central doorway 267 / 1, wet Nave unchanged.
- Across the 46 original WebGPU pages there was no within-run drift. The software canvas experiment produced a different texture from the hardware path.
- Repeated captures within a page never differed. No transient frames were seen in any run.
- Forcing the canvas to rasterize right after it is drawn removed the variation (0 of 14 pages, against 26 of 60 without it).

The exact mechanism inside Chrome is not proven. The evidence supports this reading: when Chrome rasterizes the recorded canvas drawing late, at the moment WebGL copies the canvas into a texture, it uses a different antialiasing path than its normal rasterization. Whether it does so depends on timing.

## The FX_05 archive

`node tools/webgl-drift.mjs archive` rechecks the archive without a browser. Output: [archive.json](archive.json).

| Check | WebGPU | WebGL 2 |
| --- | --- | --- |
| PNG SHA-256 matches `comparison.json`, both sides | 33 / 33 | 33 / 33 |
| Decoded difference equals the recorded pixels, channels, max and box | 33 / 33 | 33 / 33 |
| Byte-identical pairs | 33 | 6 |
| Pixel-identical pairs | 33 | 6 |
| Bytes differ but pixels equal | 0 | 0 |
| Seeded before = unseeded after (by hash) | 33 | 33 |
| Seeded after = unseeded before (by hash) | 33 | 32 |

Byte and pixel equality agree in every pair, so PNG encoding plays no part. The four FX_05 WebGL 2 runs fall into two whole-run patterns: **A** (seeded after, unseeded before) and **B** (seeded before, unseeded after). The leaf canvas explains A and B. The one exception, unseeded-before wet Pileta (2 px, max 2/255 from A), was captured on the earlier build `053fd87`. Its PNG is not archived and it was not replayed, so that residual is unexplained. On the current build, the seed changes no pixels: with the same leaf canvas, seeded and unseeded pages give identical frames (`runs/default-noseed.json`).

The original tool reproduces the drift unchanged. Rerunning `tools/check-rain.mjs` four times gave all-A in runs 1–3 and all-B in run 4, every file switching together ([runs/check-rain-reruns.txt](runs/check-rain-reruns.txt)).

## Command

```sh
npm run build
node tools/webgl-drift.mjs                      # 3 launches, WebGL 2 and WebGPU, 5 poses, 3 captures each
DRIFT_CLOCK=raf node tools/webgl-drift.mjs      # FX_05 timing: shows the variation
node tools/webgl-drift.mjs archive              # recheck the FX_05 archive
```

The output goes to `qa-output/QA_12/replay` (or `DRIFT_DIR`). It holds `report.json`, one PNG per distinct frame and every distinct 2D canvas under `canvases/`. The process exits 1 when any pose produces more than one image for a renderer, or on any page error, console error, WebGL/WebGPU validation message or failed request. Images are compared exactly by SHA-256 of the decoded RGBA pixels. There is no tolerance.

| Variable | Default | Effect |
| --- | --- | --- |
| `DRIFT_LAUNCHES` | 3 | Fresh Chrome processes |
| `DRIFT_REPEATS` | 3 | Captures per pose within a page (each a fresh render), minimum 2 |
| `DRIFT_RENDERERS` | `WebGL 2,WebGPU` | Order of fresh pages within each launch. WebGL 2 is forced by removing `navigator.gpu` |
| `DRIFT_POSES` | all | `dry-Catedral`, `wet-Catedral`, `wet-Pileta`, `door-out` (central door, 3 m inside, rain on), `wet-Nave` (indoor control) |
| `DRIFT_CLOCK` | `all` | `all`: frozen scene time, `performance.now` = 1000 and Playwright's fixed `Date`. `raf`: frozen scene time only, as in FX_05. `perf` and `date`: one of the two |
| `DRIFT_SEED` | 419 | `Math.random` seed, or `none` |
| `DRIFT_LIGHT` | `Noche` | Lighting preset |
| `DRIFT_DPR` | 1 | Device pixel ratio. The viewport is fixed at 1280 × 720 |
| `DRIFT_ISOLATE` | off | `1` launches a separate Chrome for each page |
| `DRIFT_ORDER` | `forward` | `reverse` replays the poses backwards |
| `DRIFT_DELAY` | none | `pattern:ms` delays matching requests |
| `DRIFT_ARGS` | none | Extra Chrome flags |
| `DRIFT_PROBE` | none | `flush` reads one pixel of each 2D canvas as soon as the drawing script finishes |
| `DRIFT_DIST` | `dist` | Build to serve |

Each report records the commit, the build file hashes, the Chrome version, the WebGL renderer string, the WebGPU adapter, the viewport, DPR, seed, time settings, page order, every frame hash and the 2D canvas hashes. `npm test` runs only `tests/webgl-drift.test.mjs`, which needs no browser and takes about 4 s.

## Experiments

One factor changed per row, relative to the row it is listed against. Counts are WebGL 2 pages with the B leaf canvas (and therefore B frames). Full data: [experiments.json](experiments.json). The `final/` rows ran on `30b1e5c`. The other rows ran on drafts of the same tool on `14752b7` during the investigation.

| Condition | WebGL 2 pages with B | WebGPU pages varying |
| --- | --- | --- |
| Default (`DRIFT_CLOCK=all`, seed 419), including one 20-launch run | 0 / 26 final, 0 / 6 exploratory | 0 / 12 |
| Default without the seed | 1 / 15 | — |
| `DRIFT_CLOCK=raf` (FX_05 timing) | 2 / 6 final, 7 / 14 exploratory | 0 / 14 |
| `DRIFT_CLOCK=perf` (`performance.now` frozen, real `Date`) | 2 / 8 final, 5 / 8 exploratory | — |
| `DRIFT_CLOCK=date` (Playwright clock only) | 0 / 8 final, 0 / 8 exploratory | — |
| `raf`, no seed | 5 / 8 | — |
| `raf`, WebGPU page first in the same browser (FX_05 order) | 4 / 8 | 0 / 8 |
| `raf`, DPR 2 | 1 / 8 (6,817 px, max 111 at 2560 × 1440) | — |
| `raf`, **flush probe** | **0 / 6 final, 0 / 8 exploratory** | 0 / 6 |
| `raf`, `--disable-accelerated-2d-canvas` | 0 / 4. A third leaf canvas (`d62eedd351ce`), stable | 0 / 4, same third canvas |
| `tools/check-rain.mjs` unchanged | 1 / 4 runs | 0 / 4 runs |

The accelerated WebGL 2 experiments with leaf hashes recorded gave B on 19/44 pages with only animation time frozen, 7/16 with performance time also frozen, 0/16 with the date clock only and 1/44 with both clocks frozen. The one B page in that last group came from a run without the seed. Three early pages had no leaf hash. The flush probe gave B on 0/14 pages. These pooled experiments used different settings and do not establish the probability of a failure on a new machine.

### Observations

- Two leaf canvases occur on WebGL 2: `6a8aae00fb41` (A) and `d23de7cd1f36` (B). Their RGB difference is 263 texels, max 33 per colour channel and 64 in alpha. The steps fall mostly on 16 or 32 out of 255, the kind of quantised coverage a multisampled rasterizer produces. See [leaf A](images/leaf-A-6a8aae00fb41.png), [leaf B](images/leaf-B-d23de7cd1f36.png) and the [side by side with changed texels](images/leaf-A-B-diff.png).
- In the frame, the changed pixels sit in tree crowns. See the [dry Catedral mask](images/dry-catedral-B-A-mask.png) and the [zoomed tree](images/dry-catedral-B-A-tree.png) (B, A, changed pixels).
- WebGPU pages with recorded hardware canvas hashes produced leaf A every time, including in browsers whose WebGL 2 page produced B.
- The software canvas path produces a third image, changing about 62,000 frame pixels on both renderers. It is stable, but it is not A.
- The 768 × 512 municipal flag canvas never varied on the GPU path.
- Neither the seed, the renderer order, DPR nor the pose sequence decides the pattern. Each varied while B kept occurring.

### Hypotheses (not proven)

- Chrome records Canvas 2D drawing and rasterizes it later. Usually that happens at the normal flush (A). Sometimes WebGL's copy of the canvas triggers rasterization first, through a different antialiasing path (B). The flush probe, which forces rasterization before the copy, removed B.
- Playwright's clock install changes page timing and makes the late path rarer. It changes nothing the app reads: `src` never reads `performance.now`, `Date` or `Math.random`, and no shader uses the TSL `time` node.
- The A/B split is in Chrome, Skia or ANGLE, below the app. It was not traced inside the browser.

## Acceptance

| Criterion | Result |
| --- | --- |
| Archived WebGL 2 comparisons verified against PNGs and JSON; bytes vs pixels | `archive.json`. All hashes and differences match. Byte and pixel equality agree. The FX_05 files are untouched |
| Dry and rainy Catedral, wet Pileta, doorway looking out, indoor control on forced WebGL 2 | All five poses in every default run |
| At least three fresh launches on one build, repeats within a page | Default 3 launches × 3 captures. Up to 20 launches in other runs |
| Renderer, browser, build hash, viewport, DPR, seed, time, order and per-frame hashes recorded | In every `runs/*.json` |
| WebGPU control | 46 WebGPU pages, no variation |
| One plausible cause tested one factor at a time | Clock parts, seed, order, DPR, canvas raster path and the flush probe |
| Exact mismatch counts, maximum channel change, bounds, transient frames | Per variant in the reports and `experiments.json`. No transients |
| Rerunnable command, output folder, small checks for equal and changed pixels | `tools/webgl-drift.mjs`, `DRIFT_DIR`, `tests/webgl-drift.test.mjs` (8 tests) |
| Strict equality, page errors surfaced, heavy GPU work out of `npm test` | Yes |

## Recommendation for QA_03

1. Run `node tools/webgl-drift.mjs` on the build under review. A pass means each pose gave one image across 3 launches on both renderers. A clean default run cannot rule out intermittent drift. Also replay with DRIFT_CLOCK=raf.
2. When a WebGL 2 exact comparison fails, first compare the 256 × 256 canvas hash in the two reports. If the hashes differ (`6a8aae00fb41` vs `d23de7cd1f36` on this build), check whether the changed pixels reproduce the recorded foliage pattern. A different leaf hash alone cannot exclude another regression. Keep the exact comparison. If the hashes are equal, investigate the difference as a real change.
3. Keep FX_05's 6/33 result as recorded. With matching leaf canvases, the FX_05 change produced no WebGL 2 difference in these replays.
4. A permanent fix needs a runtime card. Options: generate the leaf texture deterministically (for example, write the pixels into a data texture), ship it as a static image, or rasterize it eagerly. Any of these changes the WebGL 2 and WebGPU baselines once, by an amount that depends on the option. The appearance is the lead's decision.
5. `tools/check-rain.mjs` could record the leaf canvas hash, or freeze its clock like `tools/capture.mjs`, so future WebGL 2 comparisons explain themselves. That tool belongs to another card.

## Files

- `archive.json`: the FX_05 recheck.
- `experiments.json`: per-run settings, leaf tallies, per-pose variants with differences.
- `runs/*.json`: full reports for the final runs on `30b1e5c`. `runs/check-rain-reruns.txt`: the four unchanged FX_05 tool runs.
- `images/`: the three leaf canvases, their difference, and the dry Catedral A/B difference.

## Limits

- One machine, one GPU, one Chrome build, headless only. Rates will differ elsewhere.
- The mechanism inside Chrome is inferred from a harness-level probe and was not traced.
- The 2-pixel wet Pileta residual from the unseeded run on `053fd87` was not replayed.
- The doorway pose covers the central door only.
- Exploratory runs used drafts of the tool. Their settings are recorded, but they were not rerun on the final commit.
