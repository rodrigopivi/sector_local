# QA_17 — Veil LOD limit

- **Claim:** `f0296c1`. Starting revision `f0296c1c17538102280b7fb35e9f105abb8705f4` (origin/main).
- **Plan and instrumentation check:** commit `507cf21`, made at 17:23:01 UTC, before any campaign data. The Catedral campaign started at 17:26:51 UTC. The push of `507cf21` hung on ssh and finished during Catedral batch 2. The commit time, not the push time, shows the order.
- **Code:** tool `tools/fountain-lod.mjs`, tests `tests/fountain-lod.test.mjs` (17 offline tests).
- **Environment:** headless Chrome 159 via Playwright on one Mac (Apple GPU through ANGLE). WebGL 2 through three r180's WebGPURenderer fallback backend. WebGPU is out of scope.

## Result

Limiting the veil to mip levels 0–1 removed the transient on rainy Catedral. The limit keeps more veil detail than base-only sampling, but still changes almost every veil pixel.

| Rainy Catedral (18 × 3 × 48 per arm) | Launches with events | Changed captures | Runs exiting 1 |
| --- | --- | --- | --- |
| control (instrumented, = production pixels) | **16 / 54** | 16 / 2,592 | 13 / 18 |
| lod-0-1 (`TEXTURE_MAX_LOD` 1) | **0 / 54** | 0 / 2,592 | 0 / 18 |
| base-only (`MIN_FILTER` LINEAR) | 0 / 54 | 0 / 2,592 | 0 / 18 |

### Catedral statistics

- **Primary** (lod-0-1 vs control, launch level, Fisher two-sided): p = 8.3 × 10⁻⁶. This is a **reduction** under the predeclared rule: the control has at least 6 event launches, every lod-0-1 launch was effective, and the instrumented control matches production.
- **Capture level:** p = 3.0 × 10⁻⁵.
- **Secondary** (base-only vs control): the same counts and p-values.
- **lod-0-1 vs base-only:** 0 vs 0, inconclusive. No difference in transient rate can be shown between the two limits.

### Catedral control events

- **Per batch** (event launches, in batch order 1–18): 1 1 1 1 1 1 0 2 1 1 2 0 1 2 0 1 0 0.
  - `summary-catedral.json` lists its batches in string order (c1, c10, c11, …).
- **The 16 events:** c1/L3 r1 (first capture), c2/L1 r38, c3/L3 r40, c4/L2 r12, c5/L2 r3, c6/L1 r17, c8/L1 r20, c8/L2 r18, c9/L3 r17, c10/L2 r15, c11/L1 r14, c11/L3 r43, c13/L1 r29, c14/L2 r8, c14/L3 r7, c16/L2 r3.
  - Each was a single capture, and the next capture was back on the reference.
- **The image:** every event is the same alternative, `c3a5b58160a1`. It differs at 64 px, maximum change [2,2,3], box 608,340–666,426, all on the water mask (water class). This is the same image as in the QA_16 control.
- **Control rate:** 16/54 launches, higher than in QA_16 (3/18 and 1/18). The design and machine are the same; instrumentation is in every arm.

### Pileta confirmation

Rainy Pileta, 6 batches × 3 × 48, control vs lod-0-1. The design is predeclared in `plan.json`, and the screening rule was met (Catedral p ≤ 0.25 and fewer events).

| Rainy Pileta | Launches with events | Changed captures | Runs exiting 1 |
| --- | --- | --- | --- |
| control | 3 / 18 | 3 / 864 | 3 / 6 |
| lod-0-1 | 0 / 18 | 0 / 864 | 0 / 6 |

- **Test:** launch-level p = 0.229, capture-level p = 0.250. **Inconclusive** on its own, in the same direction. It is not pooled with Catedral.
- **Events:** p2/L3 r37, p3/L1 r46, p5/L2 r42. All were `9ac055b8122e` (1,836 px, max [5,7,9], box 520,258–760,560, water), matching QA_16's Pileta alternative.
- **Power:** 18 launches per arm can show a reduction at p < 0.05 only if the control has at least 5 event launches. That threshold was not stated in the plan, which fixed only the size and the "own p" rule.

## Instrumentation and identity

- **Same JS bundle in every arm:**
  - The production build equals `dist/` byte for byte.
  - Each arm differs only in `index.html`, by one injected tag. Stripping the tag restores the production file.
  - Hook hashes per arm are in `builds.json`.
- **What the hook does:**
  - It selects the veil texture: 64×256, 9 levels, RGBA8, with level-0 upload hash `3ca90ac1`.
  - After three's `generateMipmap`, it writes the same two parameters in every arm:
    - control: three's MIN_FILTER and MAX_LOD 1000;
    - lod-0-1: three's MIN_FILTER and MAX_LOD 1;
    - base-only: MIN_FILTER LINEAR and MAX_LOD 1000.
  - It checks state before every veil draw. On veil draws 1–4 and every 32nd after that, it queries the real GL state: texture identity, sampler object, filters, MIN/MAX_LOD, base and max level, immutable levels and the sampler uniform.
- **Campaign check:** every one of the 198 campaign launches (162 Catedral, 36 Pileta) reported through the replay's `done` mark:
  - one target, one override, no later parameter writes and no hook failures;
  - 52–53 veil draws and 5 real checks per launch;
  - the arm's expected draw-time state.

  `ineffective runs: none`.
- **`inspect.json`** (before the campaign, both views):
  - Real state is as intended. A GPU `textureLod` probe at lod 0, 1, 2, 4 and 8 sampled these levels:
    - control: 0, 1, 2, 4, 7/8 (the 1×2 and 1×1 levels can't be told apart);
    - lod-0-1: 0, 1, 1, 1, 1;
    - base-only: 0, 0, 0, 0, 0.

    The maximum error against the matched level is 0.5.
  - Level bytes read back are identical across the three arms and both views, and identical to QA_16's GPU levels. No CPU chain was used anywhere.
- **Instrumented control = production pixels** (detail runs, 2 launches × 6 captures, both poses):
  - Catedral `5bee3947cfda` (also the QA_16 control reference);
  - Pileta `403a55e2c11b`.
- **base-only pixels equal QA_16's gpu-linear arm:** `2485d8bf0a02` and `446d62e09f68`.
- **Campaign references equal the detail steady images:**
  - Catedral: lod-0-1 `589d8509ad7c`, base-only `2485d8bf0a02`, control `5bee3947cfda`;
  - Pileta: lod-0-1 `8c476616132f`, control `403a55e2c11b`.
- **GPU sharing:**
  - Before each run, the tool waited until no foreign headless Chrome was running, then sampled every 5 s.
  - Codex's Chrome was active just before the detail runs, which waited 15 s.
  - No campaign run waited or overlapped (`schedule-*.json`), so the overlap sensitivity is empty.
- **Page errors:** none in 9,504 campaign captures (7,776 Catedral, 1,728 Pileta) plus the detail runs.

## Water detail vs the instrumented control (`water.json`)

The steady images come from the detail runs. The water mask is the set of pixels where the control differs from the instrumented no-veil source variant (QA_16 `no-veil`). Draws: Catedral 112 (111 without the veil); Pileta 93 (92 without the veil).

| Pose | Arm | Changed px (on water / off water) | Water px back to no-veil | Veil signal remaining | Mean \|Δ\| on water | Change ÷ veil signal | Max RGB change |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Catedral (2,021 water px) | lod-0-1 | 1,998 / 0 | 18 | 92.0% | 13.80 | 51.5% | 84, 93, 104 |
| Catedral | base-only | 2,005 / 0 | 32 | 88.8% | 16.22 | 60.5% | 106, 112, 111 |
| Pileta (17,263 water px) | lod-0-1 | 17,066 / 0 | 88 | 92.6% | 15.36 | 47.3% | 110, 114, 112 |
| Pileta | base-only | 17,107 / 0 | 231 | 88.9% | 18.51 | 57.0% | 117, 120, 116 |

- By the predeclared criterion (smaller water L1 change vs control), **lod-0-1 keeps more detail than base-only on both poses**.
- lod-0-1 and base-only differ from each other at 1,839 px (Catedral) and 15,886 px (Pileta).
- **lod-0-1 still changes 99% of veil pixels**: the veil reads sharper and more streaked than the trilinear control. Whether that is acceptable is a visual judgement for Codex; this is not photographic approval.
- No arm changes any pixel off the water.

### Matched crops for review (`frames/`)

- **Box:** water mask plus 16 px, shown at ×2.
  - Catedral: `WebGL2-wet-Catedral-crop-*.png`.
  - Pileta: `WebGL2-wet-Pileta-crop-*.png`.
- **Crops:** production, control, lod-0-1, base-only, no-veil, plus `*-diff-x8` (|arm − control| × 8).
- **Full frames:** each steady detail frame (`WebGL2-*-<arm>-<hash>.png`), and the campaign reference and alternative frames per arm (`campaign-<pose>-<arm>-{ref,alt}-<hash>.png`).

## Files

- **Plan and builds:** `plan.json`, `builds.json`, `inspect.json`.
- **Schedules:** `schedule-catedral.json` (54 runs), `schedule-pileta.json` (12), `schedule-detail.json` (5).
  - Each run records arm, batch position, `index.html` and hook hashes, waits, overlap samples, exit, varied poses, and per-launch instrumentation.
- **Summaries:** `summary-catedral.json`, `summary-pileta.json`.
  - Comparisons, launch and capture counts, contrasts with predeclared categories, per-batch counts, per-event unit, capture, first-capture and returned flags, and alternative classification (pixels, box, channel maxima, water share).
- **Run reports:** `runs/{catedral,pileta,detail}/*.json`.
  - These are full replay reports: per-frame hashes, draws, deltas of every variant, build file hashes, and page marks with the hook summary.
  - Absolute paths are rewritten as repository-relative.
- **Water and crops:** `water.json`, `frames/`.

## Limitations

- **Single machine:** one Mac with one Chrome version, headless. Physical-hardware and other-driver behaviour is unknown.
- **Instrumentation in every arm:** the hook adds JS wrappers and a few synchronous GL queries in all arms. It reproduces production pixels, but its effect on transient rate is unmeasured: the control rate here (16/54) is higher than QA_16's uninstrumented control (3/18, 1/18). An uninstrumented production arm was not part of the plan.
- **Mechanism:** the limit is applied in GL state after three's setup, not through a three API. The result says that sampling only levels 0–1 removed the transient here, not how a production change should express it. three r180 has no `maxLod` texture property for the WebGL fallback.
- **Pileta alone is inconclusive** (0 vs 3 of 18).
- **lod-0-1 vs base-only:** no transient-rate difference can be shown (0 vs 0).
- **Steady images:** water detail compares steady images from short replays only.
- **WebGPU bronze** variation remains separate and untested here.

## Commands

```sh
npm run build
node tools/fountain-lod.mjs inspect                                          # qa-output/QA_17/inspect.json
LOD_DIR=tasks/evidence/QA_17 node tools/fountain-lod.mjs plan
node tools/fountain-lod.mjs detail                                           # production, arms, no-veil; both poses
LOD_DIR=qa-output/QA_17/catedral node tools/fountain-lod.mjs campaign
LOD_DIR=qa-output/QA_17/pileta LOD_POSE=wet-Pileta LOD_BATCHES=6 LOD_PREFIX=p node tools/fountain-lod.mjs campaign control lod-0-1
LOD_DIR=qa-output/QA_17/catedral node tools/fountain-lod.mjs summary
LOD_DIR=qa-output/QA_17/pileta node tools/fountain-lod.mjs summary
LOD_FRAMES=tasks/evidence/QA_17/frames node tools/fountain-lod.mjs water
node --test tests/fountain-lod.test.mjs
```
