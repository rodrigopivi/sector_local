# QA_14 · Isolate water layers

15 December 2026 · Iris · branch `agent/qa_14-iris` from `54866ec`. Headless Chrome 159.0.8154.59 on an Apple M4 Max: WebGL 2 through ANGLE Metal, WebGPU through apple / metal-3. These are engineering diagnostics only. No shipping fix and no photographic judgment are offered; Codex owns ART_03, runtime changes and integration.

## Summary

The QA_13 water event needs the **falling-water veil** (`fallingWater` in `src/fountainSpray.ts`). It does not need a draw order between separate transparent layers.

- **Veil removed:** the event never occurred.
  - Interleaved long comparison: 0 / 864 captures in 18 launches, against the unchanged control's 10 / 864 in 10 of 18 launches. Fisher p = 0.0019 per capture and 0.00034 per launch.
  - Pooled across all phases: 0 / 1,344 against 14 / 1,536.
- **Mist removed:** the event persisted at 3 / 864. Its alternative image changes all 64 control pixels by the same amounts, plus 6 veil pixels the mist normally covers.
- **Ripples removed:** the event persisted at 2 / 192, with the **identical 64-pixel pattern** (same positions, same deltas).
- **Ripples moved to order 3** (veil 1, mist 2, rain 4 unchanged): the control's reference and alternative images were reproduced **bit for bit** (2 / 192, `32b5ed3886a5`). In this view the separate ripple order does not change a single pixel, so this test cannot confirm or reject order effects between layers.
- **Where the pixels are:** all 64 changed pixels lie where removing the veil changes the image. Only 2 change without the mist and none without the ripples.

What this does **not** establish:
- **A fix.** The veil is a single draw, so these results point inside that draw (its overlapping double-sided strips, its mipmapped data texture, or its blending with what lies behind). Zero events without the veil show that the veil is necessary in this sample, not that removing or changing it is a fix.
- **The WebGPU check.** One WebGPU capture without the veil still changed: 7 px, max 11, on the **bronze column and basin rim**, not on water. That is the separate rare WebGPU bronze class seen in QA_09 and QA_13, which the veil does not explain.

## Diagnostic builds · [builds.json](builds.json)

`node tools/fountain-layers.mjs build` runs `vite build` with an in-memory transform of `src/fountainSpray.ts` only. The output goes to `qa-output/QA_14/builds/<variant>`.

| Variant | Literal substitution (exactly one match required) | Entry chunk |
| --- | --- | --- |
| control | none | `index-hpJLCthi.js`, byte-identical to `npm run build` `dist/` (all files) |
| ripple3 | `ripples.renderOrder=1` → `ripples.renderOrder=3` | `index-DK-1xInZ.js` |
| no-veil | `root.add(mist,ripples,veil)` → `root.add(mist,ripples)` | `index-BhdK7Sdf.js` |
| no-mist | `root.add(mist,ripples,veil)` → `root.add(ripples,veil)` | `index-DrlE7OWj.js` |
| no-ripples | `root.add(mist,ripples,veil)` → `root.add(mist,veil)` | `index-CygMHHEm.js` |

Safeguards:
- **Strict source checks:** the build fails if a substitution matches zero or several times, if the transform sees the module other than exactly once, or if the module on disk differs from what was transformed.
- **Control check:** the control must equal `dist/` file for file.
- **No unexpected changes:** each variant may differ from the control only in JS chunks and `index.html` (renamed chunks cascade).
- **Same build every run:** every report of a variant carries the same entry chunk hash.
- **Draw counts confirm removals:** no-ripples drew 111 calls per capture, against the control's 112.
- **Nothing else edited:** tracked sources, configuration, existing tools and baselines were not edited, and no built file was patched.

## Replays

All replays used `tools/fountain-drift.mjs` from QA_13, unchanged, through `node tools/fountain-layers.mjs run <variant>`.
- **Fixed settings:** rainy Catedral, WebGL 2, clock `all`, seed 419, 1280 × 720 at DPR 1, Noche, 2 paints after each sample render. Paving reached `high` before the first capture on every page.
- **Fresh launches:** each launch was a new browser and page.
- **Interleaving:** variants were run in alternating batches (`LAYERS_TAG`), because QA_13 and the control here both show events clustering in time.
- **Comparisons within each variant:** a variant's reference is the hash seen in the most launches, and an event is any capture that differs from it.

| Phase | Design | Captures per launch | Summary |
| --- | --- | --- | --- |
| Order and layers | 4 ABBA batches control/ripple3, then 4 Latin-square batches no-veil/no-mist/no-ripples/control; 3 launches per batch | 16 | [summary-order-layers.json](summary-order-layers.json), [runs](runs/order-layers/) |
| Long | 6 rotated batches control/no-veil/no-mist; 3 launches per batch | 48 | [summary-long.json](summary-long.json), [runs](runs/long/) |
| Controls | 4 ABBA batches control/no-veil on rainy Catedral and dry Pileta, WebGL 2 and WebGPU; 3 launches per batch | 24 | [summary-controls.json](summary-controls.json), [runs](runs/controls/) |

Results, as changed captures and launches with any event (per-launch counts in the summaries):

| Renderer and pose | Variant | Order and layers | Long | Controls | Total |
| --- | --- | --- | --- | --- | --- |
| WebGL 2 rainy Catedral | control | 2 / 384 (2 / 24 launches) | 10 / 864 (10 / 18) | 2 / 288 (2 / 12) | **14 / 1,536 (14 / 54)** |
| WebGL 2 rainy Catedral | ripple3 | 2 / 192 (2 / 12) | — | — | 2 / 192 |
| WebGL 2 rainy Catedral | no-ripples | 2 / 192 (2 / 12) | — | — | 2 / 192 |
| WebGL 2 rainy Catedral | no-mist | 0 / 192 (0 / 12) | 3 / 864 (3 / 18) | — | 3 / 1,056 |
| WebGL 2 rainy Catedral | no-veil | 0 / 192 (0 / 12) | 0 / 864 (0 / 18) | 0 / 288 (0 / 12) | **0 / 1,344 (0 / 42)** |
| WebGL 2 dry Pileta | control / no-veil | — | — | 0 / 288 each | 0 / 288 each |
| WebGPU rainy Catedral | control / no-veil | — | — | 0 / 288 and 1 / 288 | — |
| WebGPU dry Pileta | control / no-veil | — | — | 0 / 288 each | 0 / 288 each |

There were 6,048 captures in all, with no page errors.

**Statistics:**
- **Long phase (primary test), Fisher exact two-sided, against the interleaved control:**
  - no-veil: p = 0.0019 per capture, p = 0.00034 per launch.
  - no-mist: p = 0.091 per capture, p = 0.035 per launch.
- **Pooled over all phases, no-veil vs control:** p = 1.7 × 10⁻⁴ per capture and 2.0 × 10⁻⁴ per launch.
- **Launch clustering:**
  - In the long phase, the control's events filled every launch of batches c1 and c3, two launches each of c5 and c6, and none of c2 and c4.
  - The no-veil batches adjacent in time had none.
  - The launch-level test treats each launch as one unit and so does not assume that captures are independent.
- **Mist:** the lower no-mist rate is not established. Its alternative still covers the control pattern.
- **Short layer batches:** the control and every layer variant had 0 events in the four short layer batches (b5–b8), so those batches alone cannot discriminate. The long phase was run for that reason.

**Event positions:**
- **All mid-sequence:** all 22 events were single captures in the middle of a sequence that returned to the reference on the next capture.
- **First draws:** no event fell on the first capture, so QA_13's separate first-draw bronze outlier did not recur in these 6,048 captures.
- **First and last differences per variant:** these are listed in the summaries (`firstEvent`, `lastEvent`). For example, the control's first was b1/L2 capture 6 and its last d4/L1 capture 14.

**Strict comparison failures**, kept and reported as non-zero exits (50 runs in total):

| Variant | Runs that exited 1 |
| --- | --- |
| control | 8 / 18 |
| ripple3 | 2 / 4 |
| no-ripples | 2 / 4 |
| no-mist | 2 / 10 |
| no-veil | 1 / 14 (the WebGPU bronze event) |

No run was dropped or repeated, and no pixels were masked.

## Images and attribution · [attribution.json](attribution.json)

`node tools/fountain-layers.mjs attribute` recomputes the attribution from the committed frames.

| Frames | Reference | Alternative | Changed |
| --- | --- | --- | --- |
| control, WebGL 2 rainy Catedral | [5de4b52ed024](frames/control-WebGL2-wet-Catedral-reference-5de4b52ed024.png) | [32b5ed3886a5](frames/control-WebGL2-wet-Catedral-alternative-32b5ed3886a5.png) | 64 px, max (2, 2, 3), (608, 340)–(666, 426) |
| no-ripples | [ea82f14cb607](frames/no-ripples-WebGL2-wet-Catedral-reference-ea82f14cb607.png) | [2154bb45e602](frames/no-ripples-WebGL2-wet-Catedral-alternative-2154bb45e602.png) | the same 64 px and deltas |
| no-mist | [5882d6b0b170](frames/no-mist-WebGL2-wet-Catedral-reference-5882d6b0b170.png) | [e76598bbe11b](frames/no-mist-WebGL2-wet-Catedral-alternative-e76598bbe11b.png) | the same 64 px and deltas, plus 6 |
| no-veil | [1850c882ac87](frames/no-veil-WebGL2-wet-Catedral-reference-1850c882ac87.png) | none observed | — |
| no-veil, WebGPU | [e94be13e892b](frames/no-veil-WebGPU-wet-Catedral-reference-e94be13e892b.png) | [d3c09b634f00](frames/no-veil-WebGPU-wet-Catedral-alternative-d3c09b634f00.png) | 7 px, max (5, 5, 11), (644, 405)–(649, 426), bronze |

Effect of removing each layer on the reference image:

| Layer removed | Changed control pixels that differ | Frame pixels that differ |
| --- | --- | --- |
| Veil | 64 of 64 (up to 106 levels) | 2,021 |
| Mist | 2 of 64 | 516 |
| Ripples | 0 of 64 | 8 |

Crops, scaled 4×, with changed pixels in magenta:
- The [control water alternative](crops/control-WebGL2-wet-Catedral-water-x4.png): points on the falling sheets.
- The [WebGPU no-veil bronze event](crops/no-veil-WebGPU-wet-Catedral-bronze-x4.png): the column and lower rim.

## Commands

```sh
npm ci && npm run build                                   # control is checked against dist/
node tools/fountain-layers.mjs build                      # all five builds in qa-output/QA_14/builds
LAYERS_TAG=b1 LAYERS_LAUNCHES=3 node tools/fountain-layers.mjs run control ripple3
LAYERS_DIR=qa-output/QA_14/long LAYERS_TAG=c1 LAYERS_LAUNCHES=3 LAYERS_REPEATS=48 node tools/fountain-layers.mjs run control no-veil no-mist
FOUNTAIN_POSES=wet-Catedral,dry-Pileta FOUNTAIN_RENDERERS='WebGL 2,WebGPU' LAYERS_DIR=qa-output/QA_14/controls LAYERS_TAG=d1 LAYERS_LAUNCHES=3 LAYERS_REPEATS=24 node tools/fountain-layers.mjs run control no-veil
node tools/fountain-layers.mjs summary                    # per LAYERS_DIR; pools batches by variant
node tools/fountain-layers.mjs attribute
node --test tests/fountain-layers.test.mjs                # 11 offline tests
```

- **Batch scripts:** the scripts that interleaved the batches are `qa-output/QA_14/{order,layers,long,controls}.sh` (ignored scratch). Their batch orders are recorded in the run directory names and in each summary's `runs` and `batches`.
- **Exit codes:** `run` exits 1 when any replay finds variation or errors, as QA_13 does.

## Recommendation for Codex

1. **Next diagnostic.** Use the same build-only tool and the long interleaved design (6 batches × 3 launches × 48 captures, control vs one variant each). Vary one property of the veil at a time:
   - `side: FrontSide`;
   - mipmaps off (`generateMipmaps=false`, `minFilter=LinearFilter`);
   - `forceSinglePass=false`;
   - `depthWrite: true`.

   Each needs only a one-line entry in `VARIANTS`.
   - **Required control:** run the unchanged control alongside every variant, because the event rate varies by batch (0–100% of launches).
   - **If one property removes the event:** confirm it on rainy Pileta (WebGL 2, the QA_13 pose) before any runtime card.
2. **The WebGPU bronze class is separate.** It appeared with the veil removed (1 / 288) and matches QA_09's stale draw on bronze. Track it on its own, for example with QA_09's sun-shadow control, rather than with the water layers.
3. **QA_03 is unchanged.** Keep the exact cross-page comparison with QA_09 settling, and record single-capture alternatives that match the hashes recorded in QA_13 and QA_14. Don't mask water, and don't infer a fix from a clean replay.

## Limitations

- **Scope:** one machine, headless Chrome 159, one revision. Events are sparse (14 in 1,536 control captures) and cluster in time, so per-capture p-values understate the uncertainty. The launch-level tests are the more conservative figures.
- **Necessity only:** removing the veil also removes 2,021 pixels of water from the frame. The result shows the veil is necessary here; it does not show which property of the veil matters. Removing layers changes what is drawn, so the test can't isolate blending order on its own.
- **Ripple order uninformative:** ripple3 produced identical images, so it could not test an order effect between layers in this view.
- **WebGPU and dry Pileta:** these controls produced at most one event each. They confirm no errors and show the separate bronze class, but cannot measure a water rate.
- **One extra file read:** the batch analysis reuses the QA_13 replay unchanged. The only addition is that `tools/fountain-layers.mjs` reads `report.json` files.
