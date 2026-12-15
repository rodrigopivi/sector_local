# FX_06 — Stable fountain veil candidate

A reversible production candidate. The fountain's falling sheet samples only its two finest mip levels.

On clean production builds, rainy Catedral with WebGL 2, the candidate removed every changed launch: **0 / 54 vs 13 / 54 for the control, launch-level Fisher p = 1.1 × 10⁻⁴.** That is a reduction under the predeclared plan.

On rainy Pileta the result is inconclusive (0 / 18 vs 2 / 18, p = 0.49).

The candidate also makes the sheet more granular. In motion it changes 1.5–2 times more from frame to frame than the control, on both backends. That is a possible temporal-aliasing (shimmer) risk that needs Codex's visual review. **No photographic approval is claimed.**

- **Revisions:** claim and control `d007e1e`. The plan and candidate commit is `77b01ac`, pushed before any campaign run. Results are in the following commit.
- **Machine:** headless Chrome (Playwright `channel: chrome`) on this Mac, 1280 × 720, DPR 1, Noche lighting. These are headless results, not physical-hardware measurements.

## 1. Candidate

| | Control (`d007e1e`) | Candidate |
| --- | --- | --- |
| Change | — | [`src/veilSampling.ts`](../../../src/veilSampling.ts), and `limitLevels(map)` after the veil filters in [`src/fountainSpray.ts`](../../../src/fountainSpray.ts) |
| Levels | 9, generated on the GPU | 2, explicit `texture.mipmaps`, `generateMipmaps = false` |
| Level 1 | GPU box filter (`657e90fc`) | CPU 2×2 box, rounded half up (`42d67b1c`) |
| Filter | min `LinearMipmapLinear`, mag `Linear` | unchanged |
| Wrap | S clamp to edge, T repeat | unchanged |
| Alpha and blending | transparent, `SRC_ALPHA / ONE_MINUS_SRC_ALPHA`, `depthWrite: false`, double-sided, single pass | unchanged |
| Effective sampling | trilinear over levels 0–8 | trilinear over levels 0–1. Footprints coarser than level 1 clamp to level 1. |

**Supported API.** In three r180, `texture.mipmaps` sets the allocated level count on both backends (`Textures.getMipLevels`):
- WebGL 2 uses `texStorage2D(…, 2, RGBA8, 64, 256)`, an immutable texture with 2 levels.
- WebGPU uses `mipLevelCount: 2`.
- Both upload exactly those levels and skip generation (`needsMipmaps && mipmaps.length === 0`).

The change uses no GL interception, global patch, renderer or shared-file edit, dependency change or new uniform. The fountain API (`{root, animate, tint}`), animation, geometry, render order and transparency are unchanged; tests cover these.

**Reversal.** Set `VEIL_LEVELS = 0` in `src/veilSampling.ts`, or delete the one call.

**Cost.**
- JavaScript grows by 639 bytes (1,063,947 → 1,064,586).
- No mipmap generation pass runs.
- Veil texture memory falls from 87,380 bytes to 81,920 bytes.

## 2. State probes, separate from measurements · [inspect.json](inspect.json)

**Method.**
- Probes used copies of each production build with one passive observer script (`observer()`), injected into `index.html`.
- The observer wraps WebGL 2 and WebGPU entry points to record calls. It never changes an argument or call; a fake-GL test checks this.
- It finds the veil by its level-0 upload hash `3ca90ac1`.
- Probe pages never produce measurement data.
- Views: Catedral and Caída, both rainy, on both backends.

| | WebGL 2 control | WebGL 2 candidate | WebGPU control | WebGPU candidate |
| --- | --- | --- | --- | --- |
| Allocated levels | 9 (`TEXTURE_IMMUTABLE_LEVELS`) | **2** | 9 (`mipLevelCount`) | **2** |
| Uploads | level 0 | levels 0, 1 | level 0 | levels 0, 1 |
| Generation | 1 `generateMipmap` | **none** | 8 render passes on level views | **none** |
| Draw-time state | `LINEAR_MIPMAP_LINEAR`, `LINEAR`, clamp/repeat, no sampler object, MIN/MAX_LOD ±1000 | same, immutable levels 2 | sampler: linear/linear/linear, clamp-to-edge/repeat, `lodMaxClamp` default | same |
| Probe, lod 0 · 0.5 · 1 · 1.5 · 2 · 4 · 8 | level 0 · 0.5 · 1 · 1.5 · 2 · 4 · 8 | **0 · 0.5 · 1 · 1 · 1 · 1 · 1** | 0 · 0.5 · 1 · 1.5 · 2 · 4 · 8 | **0 · 0.5 · 1 · 1 · 1 · 1 · 1** |

- **Probes.** `textureLod` (WebGL 2) and `textureSampleLevel` (WebGPU) were rendered offscreen with the veil's own texture and sampler state.
- Each probe was matched against CPU trilinear sampling of the levels read back. The maximum error is 0.53 of 255 for every probe.
- The cap at level 1, with interpolation between levels 0 and 1, holds on both backends.

**Mip contents.**
- Level 0 is identical in both arms and on both backends.
- The control's GPU level 1 is the same on WebGL 2 (ANGLE Metal) and WebGPU. It also equals QA_17's archived GPU level 1.
- The candidate's level 1 is the CPU rule, read back identically on both backends. It is higher by exactly 1 at 3,058 of 16,384 values (R 990, G 1,037, B 1,015, A 16), and never lower.
- No simple rounding rule reproduces the GPU:
  - The GPU rounds RGB ties down and alpha ties mostly up, with 16 exceptions.
  - Half-up, half-down and half-even rules miss by 3,058, 1,015 and 1,995 values.
- The portable half-up rule was kept.

## 3. Clean production frames · [frames.json](frames.json), [frames/](frames)

**Method.**
- Builds were the normal Vite builds of each revision, from `git archive`. The candidate equals `dist/`. Revisions differ only in JS and `index.html`.
- Each arm had 2 fresh launches × 6 captures per backend and pose, using the replay harness `tools/fountain-drift.mjs`. It freezes time and Math.random, counts draws and submits, and uses Playwright's `reducedMotion: 'reduce'`.
- Every arm, backend and pose was stable: one image across all captures.
- The water mask is control vs the control-no-veil build.

| Backend, pose | Control | Candidate | Water px changed | Off-water | Gone | Veil kept | Mean \|Δ\| | Max Δ | PNG bytes | Draws / submits |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WebGL 2 rainy Catedral | `3a37123469a0` | `296c6a5ef889` | 1,998 / 2,021 | 0 | 18 | 92.1% | 13.80 | 84, 93, 104 | 984,544 → 985,828 | 112 / 112 |
| WebGL 2 rainy Pileta | `1e5775456f62` | `f5937dfa4fac` | 17,069 / 17,263 | 0 | 88 | 92.7% | 15.36 | 110, 114, 112 | 868,113 → 877,376 | 93 / 93 |
| WebGL 2 dry Pileta | `b3747a69ce66` | `79a5917cca2e` | 17,071 / 17,263 | 0 | 89 | 92.7% | 15.31 | 110, 114, 113 | 845,003 → 854,758 | 92 / 92 |
| WebGPU rainy Catedral | `0d33adb4b637` | `7338e77c70bb` | 4,723 / 5,201 | 33\* | 222 | 93.4% | 6.62 | 83, 93, 105 | 1,045,506 → 1,046,487 | 16 / 16 submits |
| WebGPU rainy Pileta | `ddbdaaf511d9` | `22306f5a646f` | 17,083 / 17,263 | 0 | 85 | 91.6% | 15.18 | 109, 113, 116 | 890,482 → 899,687 | 16 / 16 |
| WebGPU dry Pileta | `1fdf89de70d5` | `a176d67a47e6` | 17,082 / 17,263 | 0 | 86 | 91.7% | 15.30 | 109, 113, 116 | 858,775 → 868,387 | 15 / 15 |

\* **The 33 off-water pixels on WebGPU Catedral** lie at x 606–668, y 454–536, directly below the sheet, and change by at most 4 levels. They are the veil's reflection in the basin under WebGPU local reflections. At those pixels the no-veil build happened to match the control. They are not bronze: the no-veil builds of both revisions are pixel-identical on every pose and backend.

**WebGPU appearance.** The water change on WebGPU matches WebGL 2 (Pileta: 17,083 vs 17,069 pixels, 91.6% vs 92.7% of the veil kept). This is a **deviation to review**: the sheet is sharper and more granular, not a regression in another layer.

**Isolation from QA_17 (WebGL 2).**
- The control equals QA_17's production frame on every water pixel. The other pixels differ (Catedral 2,686, Pileta 5,310) because scenery changed since QA_17 (ART_03).
- A diagnostic-only build, `candidate-gpu1`, is the candidate with QA_17's GPU level 1 substituted. It equals QA_17's instrumented `lod-0-1` frame on every water pixel on Catedral and Pileta.
- The candidate itself differs from `lod-0-1` only at 163 (Catedral) and 1,399 (Pileta) water pixels, each by 1, from the CPU level 1.
- So the candidate's effective sampling is QA_17's `TEXTURE_MAX_LOD = 1`. The level-1 rounding is the only difference.

**Crops.** `frames/*-crop-{control,candidate,diff-x8}.png` show the water box plus 16 px, at ×2, with |Δ| × 8. Full frames are archived for rainy Catedral and rainy Pileta.

## 4. Frame cost · [timing.json](timing.json)

Three alternating rounds were run per backend, arm and pose, each in a fresh browser. The values are medians across rounds.

| | Render call, mean / p90 (ms) | Animated frame, median / p90 (ms) |
| --- | --- | --- |
| WebGL 2 Catedral, control / candidate | 0.24 / 1.9 · 0.24 / 1.9 | 16.6 / 17.3 · 16.6 / 17.3 |
| WebGL 2 Pileta | 0.23 / 1.7 · 0.24 / 1.7 | 16.7 / 17.4 · 16.7 / 17.4 |
| WebGPU Catedral | 0.33 / 2.8 · 0.32 / 2.8 | 16.7 / 17.1 · 16.7 / 17.2 |
| WebGPU Pileta | 0.29 / 2.2 · 0.30 / 2.5 | 16.6 / 17.3 · 16.7 / 17.4 |

- There is no measurable difference.
- These are CPU-side render calls and vsync-paced frames in headless Chrome, not GPU time.
- At most one frame per run exceeded 20 ms, in either arm.

## 5. Motion sequences for review · [motion.json](motion.json), [motion/](motion)

**Method.**
- Synchronized sequences: every arm renders the same scene times and camera steps, in fresh browsers, with arm order alternating.
- Each sequence starts after 10 s of scene time, so the Noche lighting transition has finished.
- Steps are 24 at 1/30 s; `prefers-reduced-motion: no-preference`.

**Each APNG** shows control | candidate | \|Δ\| × 4 from the same box, at 10 frames per second.

| Sequence | View | Archived APNG |
| --- | --- | --- |
| lower-streams | Caída study, close to the lower lips, rainy | [WebGL 2](motion/WebGL2-lower-streams.png), [WebGPU](motion/WebGPU-lower-streams.png) |
| catedral-distant | rainy Catedral, distant sheet and its highlights | [WebGL 2](motion/WebGL2-catedral-distant.png) (×3), [WebGPU](motion/WebGPU-catedral-distant.png) (fountain and wet-paving reflection) |
| catedral-approach | Catedral route slider 0 → 46, time advancing | [WebGL 2](motion/WebGL2-catedral-approach.png), [WebGPU](motion/WebGPU-catedral-approach.png) |

Sequences measured but not archived, for size: lower-streams-dry, pileta, cascadas and catedral-approach-frozen. They are reproducible with the commands below. Their metrics are in `motion.json`.

**Indicators.** These are on the veil pixels (union over steps of control vs no-veil). The "lower" region is the bottom third of the sheet's core box.
- **change:** mean |Δ luma| between frames.
- **flicker:** mean |f(t+1) − 2f(t) + f(t−1)|.
- **sparkle:** pixels more than 24 above their 8-neighbour mean.
- **toggles:** sparkle pixels switching state between frames.
- **detail:** mean |Laplacian|.

| Ratio, candidate ÷ control, lower region | change | flicker | sparkle | toggles | detail |
| --- | --- | --- | --- | --- | --- |
| WebGL 2 lower-streams (rain / dry) | 1.61 / 1.61 | 1.57 / 1.57 | 1.71 / 1.72 | 1.78 / 1.79 | 1.44 / 1.44 |
| WebGPU lower-streams (rain / dry) | 1.50 / 1.50 | 1.52 / 1.52 | 1.45 / 1.45 | 1.62 / 1.62 | 1.29 / 1.29 |
| WebGL 2 · WebGPU pileta | 1.97 · 1.96 | 1.88 · 1.88 | 1.56 · 1.51 | 1.70 · 1.66 | 1.40 · 1.38 |
| WebGL 2 · WebGPU cascadas | 1.94 · 1.82 | 1.87 · 1.80 | 1.77 · 1.46 | 1.76 · 1.61 | 1.40 · 1.27 |
| WebGL 2 · WebGPU catedral-distant (whole veil) | 1.90 · 1.73 | 1.77 · 1.63 | 1.07 · 1.06 | 1.43 · 1.39 | 1.16 · 1.12 |
| WebGL 2 · WebGPU catedral-approach (whole veil) | 1.07 · 1.05 | 1.06 · 1.05 | 1.05 · 1.04 | 1.06 · 1.06 | 1.05 · 1.04 |

Absolute values on the WebGL 2 lower streams (66,864 px):
- change 10.97 → 17.61;
- flicker 19.81 → 31.06;
- sparkle pixels per frame 4,709 → 8,061;
- toggles per frame 6,259 → 11,113.

**Reading, not approval.**
- Under the candidate, the lower streams and distant highlights carry more fine texture: detail is up 1.2–1.4×.
- Because the texture scrolls 1 unit/s along V, that detail turns into 1.5–2× more frame-to-frame change.
- Flicker rises in proportion to change, so the extra motion is not purely oscillation. But sparkles toggle 1.4–1.8× more often, which is the granular glitter seen at the lower lips.
- At 30 steps a second the sheet moves about 8.5 level-0 texels per step, so temporal aliasing of the streak pattern is possible. The control hides it by blurring through coarser levels.
- The camera approach barely changes (≤ 1.07×): the sheet is small and mostly at fine levels in that range.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, both arms on both backends give the identical 24-frame lower-streams sequence. Every step's hash equals the no-preference one.
  - The fountain animation does not depend on the reduced-motion setting, as before.
  - The candidate changes nothing there.

## 6. Campaign · [plan.json](plan.json), [schedule-catedral.json](schedule-catedral.json), [summary-catedral.json](summary-catedral.json), [schedule-pileta.json](schedule-pileta.json), [summary-pileta.json](summary-pileta.json), [runs/](runs)

**Design.**
- Clean production builds (no hooks), WebGL 2, Playwright `reducedMotion: 'reduce'` as in QA_13–QA_17.
- Batches interleaved by `rotation()`. Each run is 3 fresh launches × 48 captures.

**Runs.**
- Catedral ran 20:29–20:54 UTC (18 batches); Pileta ran 20:54–21:01 UTC (6 batches).
- No waits, no overlap samples, no page errors, no retries, no batch dropped.
- All 48 run reports are archived.

| Pose | Arm | Launches with events | Changed captures | Runs that exited 1 | Per batch |
| --- | --- | --- | --- | --- | --- |
| Catedral | control | **13 / 54** | 13 / 2,592 | 9 / 18 | 0 0 2 1 2 1 0 2 1 1 0 2 0 0 0 0 1 0 |
| Catedral | candidate | **0 / 54** | 0 / 2,592 | 0 / 18 | all 0 |
| Pileta | control | 2 / 18 | 2 / 864 | 2 / 6 | 1 0 0 0 0 1 |
| Pileta | candidate | 0 / 18 | 0 / 864 | 0 / 6 | all 0 |

- **Catedral, primary:** launch p = 1.08 × 10⁻⁴; capture p = 2.4 × 10⁻⁴ (secondary). Category: **reduction.** The control has more than the 6 launches with events required.
- **Pileta, separate:** launch p = 0.49. Category: **inconclusive**, because the control has fewer than 5 launches with events. It is not pooled with Catedral.

**Control alternatives.** All are water: every changed pixel is on the control's no-veil mask.

| Pose | Hash | Count | Pixels | Max Δ (R, G, B) | Box (x0,y0–x1,y1) |
| --- | --- | --- | --- | --- | --- |
| Catedral | `692803ab4ea1` | 12 | 64 | 2, 2, 3 | 608,340–666,426 |
| Catedral | `cf291b30ffd4` | 1 | 4 | 1, 1, 1 | 646,422–662,426 |
| Pileta | `4751d336e1cb` | 2 | 1,836 | 5, 7, 9 | 520,258–760,560 |

- The Catedral and Pileta patterns match QA_17's control events in size, maxima and box.
- 2 Catedral events were first captures (c3 L2 and L3, r1). One did not return before the launch ended (c11 L3 r48, the last capture).
- Reference and alternative frames are in `frames/campaign-*`.

## 7. Limitations

- **Headless only.** All results come from headless Chrome on one Mac (ANGLE Metal for WebGL 2). Physical displays, other GPUs and drivers were not measured. The transient appears only on WebGL 2 here.
- **Harness counters.** The campaign and frame replays count draws and submits by wrapping WebGL 2 and WebGPU entry points in the harness. This is identical for both arms, but not zero-instrumentation.
  - No arm-specific hook or injected script was used.
- **Pileta is underpowered.** Two control launches with events cannot show a difference.
- **Indicators are not perception.** Motion indicators are pixel statistics. Neither they nor the APNGs approve or reject the look. Codex decides.
- **Level 1 rounding.** The CPU level 1 differs by 1 from the GPU's at 18.7% of values. The difference is isolated in section 3, and it is not driver-specific.
- **Evidence size.** About 44 MB, mostly motion APNGs. Four of the seven sequences per backend are left out and reproducible.

## 8. Recommendation

- **Technically:** the candidate does what QA_17 predicted, using a supported, local and reversible API.
  - It eliminated the WebGL 2 Catedral transient on clean builds (0 / 54 vs 13 / 54).
  - It changed no pixel outside the veil and its reflection.
  - It costs nothing measurable.
- **Visually:** it trades the transient for a sharper sheet that moves with 1.5–2× more frame-to-frame change and sparkle at the lower lips and in distant highlights.
- **Next step:** do not integrate until Codex has reviewed the motion strips.
  - If the granular shimmer is acceptable, integrate as is.
  - If not, a follow-up card could test a softer level 1 (for example a 4×4 or Gaussian prefilter in `halveLevel`) or a three-level chain. It would rerun the same plan.
- QA_03 criteria and existing baselines are unchanged.

## Reproduce

```sh
npm ci && npm run build
node tools/veil-candidate.mjs build            # qa-output/FX_06/builds.json
node tools/veil-candidate.mjs inspect          # state probes (inspect.json)
VEIL_CAMPAIGN=campaign-catedral node tools/veil-candidate.mjs campaign
VEIL_CAMPAIGN=campaign-pileta VEIL_POSE=wet-Pileta VEIL_BATCHES=6 VEIL_PREFIX=p node tools/veil-candidate.mjs campaign
node tools/veil-candidate.mjs frames           # clean frames, both backends, + no-veil masks
node tools/veil-candidate.mjs timing
node tools/veil-candidate.mjs motion           # sequences, APNGs, reduced-motion check
VEIL_STRIP='WebGPU catedral-distant' VEIL_BOX=540,300,739,569 node tools/veil-candidate.mjs strip
VEIL_CAMPAIGN=campaign-catedral node tools/veil-candidate.mjs summary
VEIL_CAMPAIGN=campaign-pileta node tools/veil-candidate.mjs summary
node --test tests/veil-candidate.test.mjs
```

The measurement chain ran as one script, without retries: `qa-output/FX_06/run.sh`. Timing was rerun twice after fixing the clock, which first gave 0 ms; section 4 shows the final run. The WebGPU distant APNG was recropped with `strip`.
