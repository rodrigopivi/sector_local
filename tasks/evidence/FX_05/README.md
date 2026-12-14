# FX_05 · Rain seen from the Cathedral

14 December 2026 · [Compare the doorway and interior studies](index.html) · [Seeded image checks](comparison.json) · [Initial unseeded checks](unseeded.json)

## What changes

When rain is on and WebGPU uses detailed reflections, the plaza checks the camera against three open doors before assembling the render list. Inside the modeled nave, a ray to wet paving must fit between the open leaves and the outer jambs. The test expands each opening by 4 cm per side and checks the remaining interval against the camera frustum. It ignores column and pew occlusion. It leaves the reflection active near the threshold, outside the interior bounds, above the tested range or when the view may include the paving. WebGL 2 and reduced reflections retain their existing lamp highlights.

The bounds follow the estimates in src/cathedral.ts and src/nave.ts. Revisit src/rainVisibility.ts if those openings change, the doors begin to move, or new surfaces receive the mirror material. The measurements are not a survey.

## Visual review

The organ pipes and aisle highlights stay readable, with no rain inside. The lamp streaks on the paving and the blue light from the fountain remain visible through the central doorway. The side door views retain reflected lamps at the edges. All six views restored the dry image after disabling rain on both renderers. Each crossing samples seven positions and retains three frames. This gives a check at each threshold, with continuous motion and physical devices still for QA_03.

## GPU timing

Headless Chrome 159 at 1280 × 720, DPR 1. Each measurement uses four warmup renders and twelve samples. Values span the first to last GPU render pass of a sampled rainy frame. See the raw [before](before/WebGPU/report.json) and [after](after/WebGPU/report.json) reports.

| View | Passes before → after | Median ms before → after |
| --- | ---: | ---: |
| Nave | 16 → 15 | 3.08 → 1.51 |
| Organ | 16 → 15 | 2.79 → 3.18 |
| West door, 3 m inside | 16 → 16 | 3.96 → 5.18 |
| Central door, 3 m inside | 16 → 16 | 4.72 → 5.37 |
| East door, 3 m inside | 16 → 16 | 6.65 → 2.82 |
| Pileta | 16 → 16 | 4.19 → 3.64 |
| Pórtico | 16 → 16 | 5.44 → 3.77 |
| Bóvedas | 16 → 16 | 4.16 → 7.60 |
| Catedral | 16 → 16 | 4.16 → 3.60 |

All 24 measured rainy interior frames saved a pass. Times varied substantially even where the pass count stayed fixed. These runs cannot establish a general speedup. Dry frames used 15 passes. WebGL 2 received visual checks only.

The minified entry grew from 918,715 to 918,767 bytes (+52). The on-demand rain module grew from 3,590 to 4,385 bytes. The measured incremental preview transfer for rain rose from 2,138 to 2,545 bytes. Recheck first-control bytes with QA_10 in ART_03.

## Reproduce

Run `npm run build` and `RAIN_DIR=qa-output/FX_05/replay node tools/check-rain.mjs --check-culling`. The earlier build uses 053fd87 with the same capture tool and omits the culling assertion. The two entry files were index-A0bqUSIO.js and index-CIEmxftz.js. Both runs use the same frozen times and the QA_09 seed of 419.

## Exact image comparisons

All 33 WebGPU pairs matched byte for byte in each run. On WebGL 2 only 6 of 33 pairs matched in each run. The mismatch also occurs on dry exterior views before the rain code loads. For the nine door images all changed pixels were above row 225, away from the paving. The dry and wet Nave and Órgano views matched across builds.

Comparing the two runs in the opposite order provides a control. All 33 seeded earlier WebGL 2 frames exactly match the unseeded revised frames. Of the seeded revised frames, 32 match the unseeded earlier ones. The remaining wet Pileta image differs at two pixels by at most 2/255 per channel. This shows the two patterns on both builds. The cause of the variation is unresolved. Keep the original paired results and recheck drift in QA_03. No comparison thresholds have been relaxed.

Both JSON comparisons include per-file SHA-256 values and decoded differences from tools/capture.mjs. The viewer uses the seeded pair. The initial run omitted the Math.random override. Its hashes and differences are preserved in unseeded.json.
