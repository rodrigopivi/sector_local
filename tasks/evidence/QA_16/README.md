# QA_16 · Separate mipmap generation and sampling

15 December 2026 · Iris · branch `agent/qa_16-iris` from `475418d` (origin/main, the claim commit). Headless Chrome 159.0.8154.59 on an Apple M4 Max, WebGL 2 through ANGLE Metal. These are engineering diagnostics only: no shipping fix, no runtime change and no photographic judgment. Codex owns ART_03 and integration.

## Summary

The QA_15 result splits as follows:

- **Generation is not implicated.**
  - Keeping GPU generation but sampling only level 0 (`gpu-linear`) produced the same pixels as no generation, bit for bit on both views.
  - It also produced no events: 0 / 2,592 captures in 54 launches across the Catedral campaign, the Catedral replication and Pileta.
  - Replacing GPU generation with a CPU chain, while keeping trilinear sampling, kept the transient (5 / 864).
- **Sampling of the mip levels is associated with it.**
  - Every arm that samples levels above 0 had events: control, CPU chain and nearest-level.
  - Both arms that sample only level 0 had none.
  - Nearest-level sampling, with no interpolation between levels, kept the transient (4 / 864). So blending between levels is not required, though it is not excluded either.
- **The planned comparisons are inconclusive.**
  - The control was rare in this session: 3 / 864 on Catedral, then 1 / 864 in each confirmation.
  - No planned arm-vs-control test reached the threshold.
  - The level-sampling vs base-only contrast was **not predeclared**. It is reported as exploratory: in the Catedral campaign, 12 / 2,592 against 0 / 1,728, launch p = 0.0014. Across all QA_16 runs, 14 / 4,320 against 0 / 3,456, launch p = 0.0003.

What this does **not** establish:
- **A cause or a fix.** The zero counts are zero observed events in a sparse, time-clustered process.
- **Base-only sampling as a free change.** It changes 2,005 of 2,021 veil pixels on Catedral, by up to 112 levels, leaving 88.8% of the veil signal. On Pileta it changes 17,107 of 17,263 pixels. That is a visible change that needs visual review.

## Arms and builds · [builds.json](builds.json)

`node tools/fountain-mipmaps.mjs build` changes only the veil texture in `src/fountainSpray.ts`. It uses the QA_15 in-memory transform (`veilPlugin`) with exact single matches.

| Arm | Change (exactly one match each) | Entry chunk |
| --- | --- | --- |
| control | none | `index-B65W5UL0.js`, byte-identical to `npm run build` `dist/` |
| cpu-chain | inject `qa16Chain()` before `fallingWater`; `map.generateMipmaps=true` → `map.generateMipmaps=false;map.mipmaps=qa16Chain(map.image.data,w,h)`; filter stays `LinearMipmapLinearFilter` | `index-C9EKP3em.js` |
| gpu-nearest-mip | `map.minFilter=LinearMipmapLinearFilter` → `1007` (`LinearMipmapNearestFilter`) | `index-DaDOdqHJ.js` |
| gpu-linear | `map.minFilter=LinearMipmapLinearFilter` → `LinearFilter`; generation kept | `index-PZ96WMLb.js` |
| no-generation | QA_15 no-mipmaps: `generateMipmaps=false`, `minFilter=LinearFilter` (transformed module sha256 `04b1dcbddb78`, identical to QA_15) | `index-CpInlfS2.js` |
| no-veil (attribution only) | `root.add(mist,ripples,veil)` → `root.add(mist,ripples)` | `index-BAp80NLS.js` |

Build guards (shared with QA_15):
- The control equals `dist/` file for file.
- Each arm must change the module and differ from the control in JS and `index.html` only.
- The entry chunks were identical in all four build manifests: detail, campaign, Pileta and replication.

### What each arm actually did · [inspect.json](inspect.json)

`node tools/fountain-mipmaps.mjs inspect` is a separate check, not used for timing. It loads each build in WebGL 2 with the context instrumented, sets night rain at Catedral, and records three things for the 64 × 256 veil texture:
- **Calls:** `texStorage2D` levels, every `texSubImage2D` (with a content hash and the unpack state), `generateMipmap` calls and `texParameteri`.
- **Final state:** filter and level state.
- **Contents:** each level, read back through a framebuffer.

| Arm | Storage levels | Uploaded levels | `generateMipmap` | MIN_FILTER | Sampling |
| --- | --- | --- | --- | --- | --- |
| control | 9 | 0 | 1 | LINEAR_MIPMAP_LINEAR | trilinear |
| cpu-chain | 9 | 0–8 | 0 | LINEAR_MIPMAP_LINEAR | trilinear |
| gpu-nearest-mip | 9 | 0 | 1 | LINEAR_MIPMAP_NEAREST | nearest level, bilinear |
| gpu-linear | 9 | 0 | 1 | LINEAR | level 0 only |
| no-generation | 1 | 0 | 0 | LINEAR | level 0 only |

Common to every arm:
- RGBA8, MAG_FILTER LINEAR.
- Unpack state: flipY false, premultiply false, alignment 1.
- Level-0 upload hash `3ca90ac1`, and level 0 read back identically.
- No page or GL errors.

**No arm collapsed or was ineffective.** Two details of three r180's WebGL fallback backend matter here:
- **Generation with a linear filter:** generation still allocates and fills nine levels even under `LinearFilter`, so `gpu-linear` really generates and then samples only level 0.
- **A mipmaps array:** it would turn `LinearFilter` into trilinear. No arm combines the two.

The GPU-generated levels read back the same in control, gpu-nearest-mip and gpu-linear. Each inspection was one page per arm.

### CPU chain and GPU levels · [chain.json](chain.json)

**CPU construction** (`qa16Chain`, injected as the same source text the tests run):
- A 2 × 2 box filter on the stored RGBA8 bytes, over all four channels.
- No colour-space conversion and no premultiplication. The texture has `NoColorSpace` and is uploaded unpremultiplied.
- Rounding is half up, `floor((sum + n/2) / n)`, over the n distinct source texels: 4, or 2 once a side is one texel wide.
- The chain runs 64×256 → 32×128 → 16×64 → 8×32 → 4×16 → 2×8 → 1×4 → 1×2 → 1×1, nine levels. Level 0 is the original array.

**Against the GPU-generated levels**, which are the confound for the cpu-chain arm:

| Level | 32×128 | 16×64 | 8×32 | 4×16 | 2×8 | 1×4 | 1×2 | 1×1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Texels differing | 2,357 / 4,096 | 679 / 1,024 | 197 / 256 | 59 / 64 | 15 / 16 | 4 / 4 | 2 / 2 | 1 / 1 |
| Max difference | 1 | 1 | 2 | 1 | 1 | 1 | 2 | 2 |

- **Direction:** at level 1, every differing RGB value is lower on the GPU by exactly 1 (about 1,000 values per channel), and only 16 alpha values differ.
- **No exact rule:** applying half-up, truncating or half-even rounding to each GPU level from the one above does not reproduce the GPU exactly. The closest is half-even, at 1,668 / 4,096 at level 1.
- **What the driver does:** ANGLE Metal's generation is close to a box filter, with rounding or precision that is not exactly reproduced.
- **Effect on the image:** the cpu-chain arm samples levels within 2 values of the GPU's, and its steady image differs from the control at 1,692 Catedral pixels by at most 3.

## Predeclared plan · [plan.json](plan.json), [plan-confirmation.json](plan-confirmation.json)

The plan was committed (`c2bde6d`) before any campaign data:
- **Primary test:** each arm against the interleaved control, launch-level Fisher, with a Bonferroni threshold of 0.0125.
- **Generation contrast:** gpu-linear vs no-generation.
- **Missing control events** mean inconclusive.

The confirmation plan was written after the Catedral campaign and before the confirmations ran:
- **Arm:** gpu-linear vs control, on rainy Pileta and in a fresh Catedral replication.
- **Exploratory contrast:** level-sampling arms vs base-only arms, labelled post hoc.

## Replays

All arms used fixed settings:
- **Replay:** `tools/fountain-drift.mjs` (QA_13), unchanged: clock `all`, seed 419, 1280 × 720 at DPR 1, Noche, 2 paints after each sample render.
- **Fresh launches:** 3 fresh browser launches × 48 captures per batch.
- **Order:** Latin-square rotation within each campaign.
- **References:** each arm is compared with its own reference.

Schedules record the order, start and end times, exits and GPU-contention samples:
- [schedule-catedral.json](schedule-catedral.json)
- [schedule-pileta.json](schedule-pileta.json)
- [schedule-replication.json](schedule-replication.json)

| Campaign | Arms | Design | Summary |
| --- | --- | --- | --- |
| Catedral | all five | 6 batches × 3 × 48 per arm | [summary-catedral.json](summary-catedral.json), [runs](runs/catedral/) |
| Pileta | control, gpu-linear | 6 × 3 × 48 | [summary-pileta.json](summary-pileta.json), [runs](runs/pileta/) |
| Replication (Catedral) | control, gpu-linear | 6 × 3 × 48 | [summary-replication.json](summary-replication.json), [runs](runs/replication/) |
| Detail | all six builds, both rainy poses | 1 × 1 × 4 | [water.json](water.json), [runs](runs/detail/) |

There were 7,824 captures in all, with no page errors.

### Results

| Campaign | Arm | Changed captures | Launches with an event | Per batch | Against control (launch / capture p) |
| --- | --- | --- | --- | --- | --- |
| Catedral | control | 3 / 864 | 3 / 18 | 0 1 1 0 1 0 | — |
| Catedral | cpu-chain | 5 / 864 | 5 / 18 | 2 1 0 0 1 1 | 0.69 / 0.73 |
| Catedral | gpu-nearest-mip | 4 / 864 | 4 / 18 | 2 1 0 0 1 0 | 1.0 / 1.0 |
| Catedral | gpu-linear | 0 / 864 | 0 / 18 | 0 0 0 0 0 0 | 0.23 / 0.25 |
| Catedral | no-generation | 0 / 864 | 0 / 18 | 0 0 0 0 0 0 | 0.23 / 0.25 |
| Pileta | control | 1 / 864 | 1 / 18 | 0 0 0 0 0 1 | — |
| Pileta | gpu-linear | 0 / 864 | 0 / 18 | 0 0 0 0 0 0 | 1.0 / 1.0 |
| Replication | control | 1 / 864 | 1 / 18 | 1 0 0 0 0 0 | — |
| Replication | gpu-linear | 0 / 864 | 0 / 18 | 0 0 0 0 0 0 | 1.0 / 1.0 |

- **gpu-linear vs no-generation:** p = 1, and their images are identical.
- **Pooled gpu-linear vs control:**
  - Catedral campaign plus replication: 0 / 1,728 against 4 / 1,728, launch p = 0.115.
  - All three runs: 0 / 2,592 against 5 / 2,592, launch p = 0.057.
- **Context from QA_15** (revision `e91a526`, a different revision): no-mipmaps was 0 / 2,592 against 10 / 2,592.

### Events and classes

Events are classified against the no-veil mask of the same pose:

| Arm | Alternative | Pixels | Max (R, G, B) | Box | Class |
| --- | --- | --- | --- | --- | --- |
| control, Catedral | [c3a5b58160a1](frames/control-WebGL2-wet-Catedral-alternative-c3a5b58160a1.png) | 64 | 2, 2, 3 | 608,340–666,426 | water |
| cpu-chain, Catedral | [794cab3cc59d](frames/cpu-chain-WebGL2-wet-Catedral-alternative-794cab3cc59d.png) | 65 | 2, 2, 2 | 608,340–674,426 | water |
| gpu-nearest-mip, Catedral | [16af07267d0a](frames/gpu-nearest-mip-WebGL2-wet-Catedral-alternative-16af07267d0a.png) | 21 | 5, 5, 6 | 611,354–663,424 | water |
| control, Pileta | [9ac055b8122e](frames/control-WebGL2-wet-Pileta-alternative-9ac055b8122e.png) | 1,836 | 5, 7, 9 | 520,258–760,560 | water |
| gpu-nearest-mip, Pileta (detail, first capture) | [070c9845ec73](frames/gpu-nearest-mip-WebGL2-wet-Pileta-alternative-070c9845ec73.png) | 269 | 29, 28, 33 | 518,284–758,560 | water |

The references are in [frames/](frames/).

How the patterns compare:
- **Control:** the control's alternative changes the same 64 pixels with the same deltas as QA_15's `79f9df46227b` and QA_14's `32b5ed3886a5`. The revisions differ elsewhere, at 5,797 pixels.
- **CPU chain:** its alternative shares 41 positions with the control pattern, but only 10 deltas.
- **Nearest level:** its alternative shares 7 positions. Both sit on the same part of the sheet, with different sampled content.
- **Pileta:** the control alternative has the same footprint as QA_15's Pileta `02d10c3863a2`.

Classes and positions:
- **Classes:** every event was water, so there were no non-water or unclassified events. WebGPU was not run, so its bronze class stays separate and untested here.
- **Positions:** every campaign event was a single capture that returned to the reference.
  - Two were first captures: cpu-chain at Catedral c5/L2, and gpu-nearest-mip on Pileta in the detail run, where the replay moves from Catedral to Pileta.
  - No event fell on a last capture.

### Strict failures, all kept

| Campaign | Arm | Runs that exited 1 |
| --- | --- | --- |
| Catedral | control | 3 / 6 |
| Catedral | cpu-chain | 4 / 6 |
| Catedral | gpu-nearest-mip | 3 / 6 |
| Catedral | gpu-linear | 0 / 6 |
| Catedral | no-generation | 0 / 6 |
| Pileta | control | 1 / 6 |
| Pileta | gpu-linear | 0 / 6 |
| Replication | control | 1 / 6 |
| Replication | gpu-linear | 0 / 6 |
| Detail | gpu-nearest-mip | 1 / 1 (Pileta 3 vs 1) |

The three campaign commands and the detail command each exited 1. The inspect check reported every arm as matching its expected texture state. Nothing was retried, dropped or masked.

The detail `water` step uses each short run's most captured image. The replay's own reference breaks launch ties by the first capture, which here would have picked the 1-capture image.

### Shared GPU

Each campaign run waits until no other headless Chrome is running, and samples every 5 s. Codex's ART_03 browser work was not detected during any campaign run: all 54 runs had zero waits and zero overlap samples, so the sensitivity check excludes nothing.

The first campaign start was stopped before any run, because of a false positive. QA_15's `foreignHeadless` matched my own shell, whose command text mentioned `Chrome.*--headless`. QA_16 uses `foreignChrome`, which checks the executable itself (tested), and the campaign was restarted from an empty schedule.

## Water detail · [water.json](water.json)

Each arm's steady image is compared with the control's, over the veil mask (pixels where the control differs from no-veil):
- **Catedral:** 2,021 px. Draws: 112, or 111 without the veil.
- **Pileta:** 17,263 px. Draws: 93, or 92 without the veil.

| Pose | Arm | Changed on water / off water | Water gone | Veil signal | Max change |
| --- | --- | --- | --- | --- | --- |
| Catedral | cpu-chain | 1,692 / 0 | 0 | 102.7% | 3 |
| Catedral | gpu-nearest-mip | 658 / 0 | 0 | 100.0% | 4 |
| Catedral | gpu-linear = no-generation | 2,005 / 0 | 32 | 88.8% | 112 |
| Pileta | cpu-chain | 11,431 / 0 | 0 | 101.6% | 3 |
| Pileta | gpu-nearest-mip | 12,079 / 0 | 0 | 99.9% | 17 |
| Pileta | gpu-linear = no-generation | 17,107 / 0 | 231 | 88.9% | 120 |

- **Off the water:** no arm changes any pixel there.
- **Base-only sampling directly:** gpu-linear and no-generation are pixel-identical on both poses (`2485d8bf0a02` and `446d62e09f68`).
- **Base-only sampling vs mip sampling:** base-only changes the veil far more than the other two arms, by up to 112–120 levels against at most 17.
- **No pixels lost:** no arm hides the veil. At most 231 of 17,263 pixels (`water gone`) match the no-veil image.

## Commands

```sh
npm ci && npm run build                                    # control is checked against dist/
node tools/fountain-mipmaps.mjs build                      # six builds, qa-output/QA_16/builds
node tools/fountain-mipmaps.mjs inspect                    # uploads, generation, filters, GPU levels (inspect.json)
MIP_DIR=qa-output/QA_16 node tools/fountain-mipmaps.mjs chain      # CPU chain vs GPU levels (chain.json)
node tools/fountain-mipmaps.mjs plan                       # predeclared comparisons (plan.json)
node tools/fountain-mipmaps.mjs detail && node tools/fountain-mipmaps.mjs water
node tools/fountain-mipmaps.mjs campaign                   # Catedral, five arms
MIP_DIR=qa-output/QA_16/pileta MIP_POSE=wet-Pileta MIP_PREFIX=p node tools/fountain-mipmaps.mjs campaign control gpu-linear
MIP_DIR=qa-output/QA_16/replication MIP_PREFIX=r node tools/fountain-mipmaps.mjs campaign control gpu-linear
node tools/fountain-mipmaps.mjs summary                    # per MIP_DIR; overlap sensitivity when any run was contested
node --test tests/fountain-mipmaps.test.mjs                # 15 offline tests
```

`campaign` takes these settings:
- **Defaults:** `MIP_BATCHES=6`, `MIP_LAUNCHES=3`, `MIP_REPEATS=48`, rainy Catedral on WebGL 2.
- **GPU wait:** `MIP_WAIT_MAX` (default 3600 s) bounds the wait for other agents' Chrome.
- **Strict exit:** every run is kept, and the campaign exits 1 if any run varied.

## Recommendation

1. **Don't open a runtime card yet.** The evidence points at *sampling mip levels above 0*, not at generating them. But the planned tests are inconclusive because control events were rare in this session. The exploratory contrast is suggestive, not confirmatory.
2. **Next diagnostic, if Codex wants a decision:** test level sampling directly with more control events, on the same design.
   - **Interleaved arms:** control vs gpu-linear, and control vs a level clamp that keeps trilinear filtering but restricts sampling to levels 0–1. three r180 exposes no level clamp on `Texture`, so this needs a build-only hook, for example a CPU chain truncated to two levels, verified with `inspect`.
   - **Run size:** 12 or more batches to gather enough control events.
   - **What the clamp tests:** whether the deep, nearly uniform levels matter, at a much smaller visual cost than base-only sampling.
3. **Trade-offs if a fix is wanted later:**
   - **Base-only sampling** (gpu-linear or no-generation) is the only setting with zero events across QA_15 and QA_16. But it changes about 99% of the veil's pixels, by up to 120 levels, and reduces the veil signal to 89%. It needs Codex's visual review and costs nothing in bytes.
   - **A CPU chain** does not help.
   - **Nearest-level sampling** does not help.
4. **QA_03 is unchanged:** keep exact comparisons with QA_09 settling. Record the alternative hashes for this revision: Catedral `c3a5b58160a1` (the same 64-pixel pattern as QA_14 and QA_15) and Pileta `9ac055b8122e`. Don't mask water.
5. **Keep WebGPU bronze separate.** It was not exercised.

## Limitations

- **Scope:** one machine, headless Chrome 159, one revision (`475418d`).
- **Rare events:** control events were rare (5 in 2,592 control captures), so every planned arm-vs-control test is inconclusive. The level-sampling grouping was chosen after seeing the Catedral data.
- **Clustering:** events cluster by batch, so the launch-level p-values are the conservative ones.
- **Different images:** each arm changes the steady image, so a different rate may come from different pixels rather than a different mechanism. Base-only sampling changes the most.
- **CPU-chain confound:** the CPU chain differs from GPU generation by at most 2 per channel, so that arm also changes level content slightly.
- **Readback:** the GPU levels came from one inspection page per arm, so per-launch nondeterminism of generation was not tested. A transient that returns within a page does not suggest it.
- **WebGL 2 only:** WebGPU was not run.
