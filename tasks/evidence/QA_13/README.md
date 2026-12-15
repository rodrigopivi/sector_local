# QA_13 · Rainy fountain drift

15 December 2026 · Iris · branch `agent/qa_13-iris` from `0b62409`. All replays used one frozen production build of `0b62409` (`index-DE2vczcZ.js`) in headless Chrome 159.0.8154.59 on an Apple M4 Max. WebGL 2 ran through ANGLE Metal and WebGPU through apple / metal-3. These are engineering results only. Photographic review stays with Codex (ART_03).

## Summary

The intermittent differences are **not limited to rainy Pileta and do not need rain**. They are single captures in which the fountain's **falling water** renders slightly differently. Neighbouring captures in the same page, with identical GPU work, return the reference image.

- **Rate:** 16 of 2,592 captures changed (0.6%), on 16 of 324 pose-pages, across 9 runs of 6 fresh launches each on both renderers.
- **WebGL 2:** most events: rainy Catedral 9 / 432 captures and rainy Pileta 5 / 432.
- **WebGPU:** 2 / 1,296 captures. One of them is in the dry Pileta control.

**Confirmed:**
- **Two specific images per pose.** Each pose alternates between its reference and one specific alternative image, not random noise. For example, rainy Catedral on WebGL 2 produced the same alternative `32b5ed3886a5` (64 px, max 3) in five separate runs.
- **Same event as ENV_21.** The 2 px rainy Pileta alternative falls at the same pixels, (594, 480–481), as the ENV_21 transient.
- **Rendered, not captured.** The alternative is in the rendered frame: in 288 frames with a second screenshot taken without re-rendering, the two screenshots were always equal.
- **Same GPU work.** Transient and neighbouring captures issued the same number of WebGL 2 draws or WebGPU submissions.

**Excluded as required causes:**
- **Paving streaming.** `dataset.paving` was already `high` before the first capture on every page, and the event persisted with `?quality=low` (no streaming).
- **Timing.** The event occurred under both clocks and with 6 paints before capture.
- **Order and phase.** It occurred in reverse pose order and at another water phase.
- **Rain.** It also occurred once in the dry control.

**Not established:**
- **Mechanism unknown.** The harness cannot see inside the GPU. One hypothesis is that order-dependent blending of the translucent water layers sometimes resolves differently: the veil, mist and droplets are all `transparent`, `depthWrite: false` and single-pass, and overlap the rain and each other. It is untested.
- **One separate first-capture event.** It does not fit this pattern (below).

## Commands

```sh
npm ci && npm run build
node tools/fountain-drift.mjs archive                       # archived QA_12 / ENV_21 reports, exits 1 on image mismatch
node tools/fountain-drift.mjs                               # default replay, exits 1 on any variation or page error
FOUNTAIN_CLOCK=raf node tools/fountain-drift.mjs            # FX_05 timing
node --test tests/fountain-drift.test.mjs                   # 8 offline tests, no browser
```

**Matrix:**
- Every row of the table below adds one variable to the default command, with `FOUNTAIN_DIST=qa-output/QA_13/dist` (a copy of this build) and `FOUNTAIN_DIR=qa-output/QA_13/runs/<name>`.
- Each run uses a fresh browser per page. The output directory gets `report.json` and one PNG per distinct frame. The previous, first divergent and next capture of every changing page are listed and saved.

**Recorded in every report:**
- Identity: build file hashes, Chrome version, backend, ANGLE renderer string and WebGPU adapter.
- Settings: seed, viewport, DPR, order and clock.
- Paving: the `dataset.paving` timeline, with the paint count and GPU counters at each change. Also KTX2 and rain chunk request times.
- Per capture: hash, paving value, paints, and WebGL 2 draws or WebGPU submissions since the previous capture.
- Per variant: pixel count, channel count, per-channel maxima, bounds and 160 × 90 tiles.
- Page errors.

## Archive check · [archive.json](archive.json)

- **Reports read:** 20 archived drift reports (QA_12 `runs/` and `integration/`, ENV_21 `drift/`). Every capture was grouped by page and the sequence inside each page was compared.
- **Images:** the two archived PNGs decode to their recorded frame hashes. `wet-Pileta-ea0c6f3210ed.png` is QA_12 integration L1 WebGPU capture 1; `wet-Pileta-67556ebc4b0a.png` is its later captures. They differ at one pixel, (627, 241), by 1 per RGB channel.
- **No full frames for ENV_21 events:** the ENV_21 transients have recorded pixel reports but no committed full frames, only one marked crop.

In-page changes in the archive (unique captures, not comparisons between pages):

| Report | Renderer | Page | Hashes in order | Kind |
| --- | --- | --- | --- | --- |
| QA_12 integration | WebGPU | L1 | `ea0c6f…`, `67556e…`, `67556e…` | first capture differs |
| ENV_21 base-default | WebGL 2 | L5 | `b7f5a1…`, `3882ba…`, `b7f5a1…` | single transient, 3 px max 1 |
| ENV_21 new-default | WebGL 2 | L3 | `654186…`, `b7f5a1…`, `b7f5a1…` | first capture differs, 2 px max 2 at (594, 480–481) |
| ENV_21 new-default | WebGL 2 | L4 | `b7f5a1…`, `1cb24b…`, `b7f5a1…` | single transient, 39 px max 5 |
| ENV_21 new-default | WebGPU | L4 | `e8766f…`, `7a71d1…`, `e8766f…` | single transient, 6 px max 1 |

- **Only rainy Pileta changed in the archive:** all five archived in-page changes are rainy Pileta, and no archived Catedral page changed within the page.
- **Leaf variants are separate:** whole-page WebGL 2 differences in the archive are the QA_12 leaf B pages, which ENV_21 resolved. They are counted separately in `totals.offReferencePages`.
- **Why Pileta looked special:** the archive held 3 captures per pose. The longer sequences here (8 per pose) show the same event on the other views that include the fountain.

## Replay matrix · [experiments.json](experiments.json), [runs/](runs/)

Each run had 6 launches, WebGL 2 and WebGPU each in a fresh browser, poses rainy Pileta, dry Pileta and rainy Catedral, and 8 captures per pose.

| Run | Variable changed | Exit | Changing pose-pages (of 36) | Events |
| --- | --- | --- | --- | --- |
| [default](runs/default.json) | — (clock `all`, seed 419, DPR 1, Noche) | 1 | 1 | WebGL 2 rainy Catedral L1, capture 5 → `32b5ed…` |
| [raf](runs/raf.json) | `FOUNTAIN_CLOCK=raf` | 1 | 1 | WebGL 2 rainy Catedral L1, capture 2 → `32b5ed…` |
| [paving-high](runs/paving-high.json) | `FOUNTAIN_PAVING=high` (wait for streamed paving) | 1 | 3 | WebGL 2 rainy Pileta L1 capture 4 and L6 capture 2 → `d01fd7…`; rainy Catedral L5 capture 3 → `32b5ed…` |
| [paving-low](runs/paving-low.json) | `FOUNTAIN_PAVING=low` (`?quality=low`, no streaming) | 1 | 1 | WebGL 2 rainy Catedral L2, capture 4 → `ae5050…` (same 64 px region over the low-quality reference) |
| [sim1500](runs/sim1500.json) | `FOUNTAIN_SIM=1500` (another water phase) | 1 | 4 | WebGL 2 rainy Catedral L3, L5 and L6 → `11837a…` (69 px, max 4); WebGPU rainy Catedral L2 **capture 1** → `fb3b71…` (139 px, max 13) |
| [paints6](runs/paints6.json) | `FOUNTAIN_PAINTS=6` (longer wait before capture) | 1 | 4 | WebGL 2 rainy Pileta L4 and L6 → `d01fd7…`; rainy Catedral L2 → `32b5ed…`; **WebGPU dry Pileta** L4, capture 8 → `f9b894…` (5 px, max 3) |
| [reshoot](runs/reshoot.json) | `FOUNTAIN_RESHOOT=1` | 1 | 1 | WebGL 2 rainy Pileta L2, capture 1 → `d01fd7…`; 0 of 288 re-screenshots differ |
| [reverse](runs/reverse.json) | `FOUNTAIN_ORDER=reverse` | 1 | 1 | WebGL 2 rainy Catedral L4, capture 1 → `32b5ed…` |
| [noseed](runs/noseed.json) | `FOUNTAIN_SEED=none` | 0 | 0 | — |

Totals by renderer and pose across the nine runs:

| Pose | WebGL 2 changed captures | WebGPU changed captures |
| --- | --- | --- |
| Rainy Pileta | 5 / 432 | 0 / 432 |
| Dry Pileta | 0 / 432 | 1 / 432 |
| Rainy Catedral | 9 / 432 | 1 / 432 |

- **No page errors** in any run.
- **Paving:** on all 96 pages that stream it, it reached `high` by the harness's first paint (paint count 0 or 1), before the first pose was selected. With `?quality=low` it stayed `low`.
- **Events:** each event is one capture. Each pose has a fixed alternative per build and water phase:

| Alternative | Reference | Pixels | Max (R, G, B) | Bounds | Runs |
| --- | --- | --- | --- | --- | --- |
| WebGL 2 rainy Catedral `32b5ed3886a5` | `5de4b52ed024` | 64 | 2, 2, 3 | (608, 340)–(666, 426) | default, raf, paving-high, paints6, reverse |
| WebGL 2 rainy Pileta `d01fd7cf633f` | `35236827bef3` | 2 | 2 (blue) | (594, 480)–(594, 481) | paving-high, paints6, reshoot |
| WebGL 2 rainy Catedral `ae5050305d4c` | `e46f3d6ce402` (low quality) | 64 | 3 | (608, 340)–(666, 426) | paving-low |
| WebGL 2 rainy Catedral `11837a0fae59` | `5ec46a78e167` (phase 1500) | 69 | 4 | (609, 344)–(674, 424) | sim1500 |
| WebGPU dry Pileta `f9b8945dbf01` | `327cfc1bbfa2` | 5 | 3 | (541, 455)–(561, 509) | paints6 |
| WebGPU rainy Catedral `fb3b71b8a3dc` | `e4df94d28d2c` (phase 1500) | 139 | 13 | (439, 303)–(845, 443) | sim1500, first capture |

The full alternative and reference frames are in [frames/](frames/). The marked crops in [crops/](crops/) are scaled 2–4×, with changed pixels in magenta.

**Water class.** In 15 events, the changed pixels lie on falling water streaks and droplets in front of the bronze tiers:
- In the alternative, droplet and streak pixels shift by 1–4 levels.
- The bronze, stone, sky, rain and paving do not change.
- The event occurs at any capture index (1–8), not only after load or after a view change.

**First-capture class.** In 1 event, WebGPU rainy Catedral at phase 1500 differed on its first capture only:
- The changes lie on the bronze basin rims and the hedge line, up to 13 levels.
- This matches QA_09's stale first draw on the bronze fountain more closely than the water class.
- It occurred once. The harness renders two frames before each capture, the same as QA_12.

## Factors separated

| Factor | Varied by | Result |
| --- | --- | --- |
| Capture timing | `FOUNTAIN_PAINTS` 2 vs 6; `FOUNTAIN_RESHOOT` | Still occurs with longer waits. A second screenshot never differs, so the change exists before capture. |
| Texture streaming | `FOUNTAIN_PAVING` any, high, low | Still occurs with streaming finished and with streaming disabled |
| Water animation | `FOUNTAIN_SIM` 1000 vs 1500 | Still occurs at both phases, with a different alternative image for each |
| Clock | `FOUNTAIN_CLOCK` all vs raf | Same alternative under both |
| Order and seed | `FOUNTAIN_ORDER`, `FOUNTAIN_SEED` | Reverse order: still occurs. No seed: 0 events in 288 captures, which is consistent with the overall rate of about 0.6% and not evidence of an effect. |
| Rain | dry Pileta control | One WebGPU event, so rain is not required. |

All results are exact. Nothing was masked and no run was dropped or repeated: every run in the matrix is reported above.

## Recommendation for QA_03

1. **Keep the exact comparison and QA_09's in-page settling.** Capture each pose until consecutive captures agree, record every transient, and compare the settled frames across pages exactly.
   - With 8 captures per pose, every changing page settled back to its reference except one: WebGPU dry Pileta changed on its last capture, so the page ended before it could settle back.
   - A cross-page mismatch after settling is a regression, not this event.
2. **Treat these hashes as known transients.** A single changed capture that returns to the reference and matches one of the alternatives above (or the ENV_21 ones) is this known event. Record it; don't approve or reject on it.
3. **Never drop or mask captures.** Don't mask water, and don't rerun until a clean page comes back.

## Smallest next check for Codex (runtime card, not QA_13 scope)

- **The check:** add a test-only URL flag that hides one fountain layer at a time: the veil (`fallingWater`), the mist droplets, or the ripples. Then run `FOUNTAIN_POSES=wet-Catedral FOUNTAIN_RENDERERS='WebGL 2' FOUNTAIN_REPEATS=16 node tools/fountain-drift.mjs` with each layer hidden.
  - The current WebGL 2 rate for rainy Catedral is 9 / 432 captures (about 2%).
  - At 16 captures × 6 pages per layer, a layer that is not involved would still show an event with probability about 0.85.
- **If one layer removes the event:** test that layer with `depthWrite` on, or with `forceSinglePass` off, as candidate fixes.
- **Alternatively:** give the ripples a `renderOrder` distinct from the veil, so that no two water layers share a value. The veil and ripples currently share 1, the mist uses 2 and the rain drops 4. This would test the blending-order hypothesis directly.

## Limitations

- **One machine, headless Chrome 159, one build.** Rates come from 2,592 captures. The per-pose WebGPU counts (0–1 events) are too small to compare with WebGL 2.
- **Mechanism untested.** The harness counts draws and submissions but not their order or their GPU timing. The blending-order hypothesis is untested.
- **ENV_21 frames not reproduced.** The archived ENV_21 transients came from an earlier build (`0ce3e26` plus ENV_21). Their full frames were not saved, so only their pixel reports and the matching 2 px location could be compared.
- **Single first-capture event.** The first-capture bronze event is a single observation.
- **Scratch.** Interim scripts and crops are in `qa-output/QA_13/scratch` (ignored).
