# QA_15 · Isolate veil properties

15 December 2026 · Iris · branch `agent/qa_15-iris` from `e91a526` (origin/main with claim `f5e09c9` and two later ART_03 commits). Headless Chrome 159.0.8154.59 on an Apple M4 Max, WebGL 2 through ANGLE Metal. Engineering diagnostics only: no shipping fix, no runtime change and no photographic judgment. Codex owns ART_03 and integration.

## Summary

Of the four veil properties, only **mipmap sampling** is associated with the QA_14 water transient. Depth writing changes it, and the other two leave it in place.

| Arm (one change to the veil) | Rainy Catedral, 6 interleaved batches | Against control |
| --- | --- | --- |
| control | 5 / 864 captures, 5 / 18 launches | — |
| **no-mipmaps** (`generateMipmaps=false`, `minFilter=LinearFilter`) | **0 / 864, 0 / 18** | p = 0.062 captures, 0.046 launches |
| two-pass (`forceSinglePass=false`) | 8 / 864, 8 / 18 | p = 0.58, 0.49 |
| front-side (`side: FrontSide`) | 8 / 864, 8 / 18 (reduced pattern) | p = 0.58, 0.49 |
| depth-write (`depthWrite: true`) | **78 / 864, 17 / 18** (new patterns) | p = 1.3 × 10⁻¹⁸, 8.3 × 10⁻⁵ (more events) |

The no-mipmaps result was then checked against fresh paired controls:
- **Catedral replication** (6 more batches): control 3 / 864 (3 / 18 launches), no-mipmaps 0 / 864.
- **Rainy Pileta** (6 batches): control 2 / 864 (2 / 18), no-mipmaps 0 / 864. Two control events alone cannot discriminate (p = 0.49), so Pileta is **consistent but inconclusive** on its own.
- **Pooled over all three campaigns:** no-mipmaps 0 / 2,592 captures in 54 launches, against control 10 / 2,592 in 10 / 54. Fisher p = 0.0019 per capture and 0.0012 per launch. Catedral alone: 0 / 1,728 against 8 / 1,728, launch p = 0.0051.

What this does **not** establish:
- **A fix.** These are zero observed events in a sparse, time-clustered process. Removing mipmaps is associated with the absence of events; it is not shown to remove the cause.
- **Unchanged water.** No-mipmaps changes the look: on Catedral, 2,005 of the 2,021 veil pixels change, by up to 112 levels, and the veil's contribution falls to 88.8% of the control's (Pileta: 17,107 of 17,263, 88.9%). See [Water detail](#water-detail).

## Diagnostic builds · [builds.json](builds.json)

`node tools/fountain-veil.mjs build` runs `vite build` with an in-memory transform of `src/fountainSpray.ts` only, writing to `qa-output/QA_15/builds/<variant>`. The substitution, build comparison and analysis helpers are imported read-only from `tools/fountain-layers.mjs` (QA_14), and the replay is `tools/fountain-drift.mjs` (QA_13), unchanged.

| Variant | Literal substitution in `fallingWater()` (exactly one match each) | Entry chunk |
| --- | --- | --- |
| control | none | `index-DxY7cAvr.js`, byte-identical to `npm run build` `dist/` |
| front-side | `{map,transparent:true,side:DoubleSide,depthWrite:false}` → `side:0` (three's `FrontSide`) | `index-CqXF--A9.js` |
| no-mipmaps | `map.generateMipmaps=true` → `false`; `map.minFilter=LinearMipmapLinearFilter` → `LinearFilter` | `index-BvfZJ8FC.js` |
| two-pass | `material.forceSinglePass=true` → `false` | `index-DVkfpynN.js` |
| depth-write | `…side:DoubleSide,depthWrite:false}` → `depthWrite:true}` | `index-Dx4RZeSm.js` |
| no-veil (reference only) | `root.add(mist,ripples,veil)` → `root.add(mist,ripples)` | `index-C-SAkcxl.js` |

No-mipmaps needs both lines: without a mip chain, a mipmap filter leaves the texture incomplete, so the two lines make one property.

Safeguards:
- **Exact matches:** the build fails if a substitution matches zero or several times, if the transform sees the module other than once, or if the module on disk differs from what was transformed.
- **Control:** must equal `dist/` file for file. It did in every campaign.
- **Variants:** must change the module and differ from the control in JS chunks and `index.html` only.
- **Same builds throughout:** the entry chunks were identical in all four build manifests (detail and three campaigns).
- **Nothing else edited:** the veil's material line is the one in `fallingWater()` (tested), and mist, ripples, rain and every other layer are unchanged.

### Effective changes, no no-ops · [water.json](water.json)

`node tools/fountain-veil.mjs detail` replays every build once on each rainy pose: 1 launch × 4 captures, all stable and error-free. `water` then compares each variant's steady reference with the control's.

The **water mask** is the set of pixels where the control differs from the no-veil build:
- Catedral: 2,021 px (the same count as QA_14). Draws: 112, or 111 without the veil.
- Pileta: 17,263 px. Draws: 93, or 92 without the veil.

All four variants changed the image, so none is a no-op. Two-pass adds one draw call (113 / 94). The effect of each is under [Water detail](#water-detail).

## Replays

Each arm used fixed settings:
- **Replay:** `tools/fountain-drift.mjs` defaults, unchanged: clock `all`, seed 419, 1280 × 720 at DPR 1, Noche, 2 paints after each sample render.
- **Paving:** reached `high` before the first capture on every page.
- **Fresh launches:** each run was 3 fresh browser launches × 48 captures.
- **References:** each variant is compared against its own reference, the hash seen in most launches.

Batch orders are in the schedule files, with start and end times, exit codes and GPU contention samples. The campaign tool rotates arms in a Latin square, and batch 6 reverses the first order:
- [schedule-catedral.json](schedule-catedral.json)
- [schedule-pileta.json](schedule-pileta.json)
- [schedule-replication.json](schedule-replication.json)

| Campaign | Arms | Batches × launches × captures | Summary |
| --- | --- | --- | --- |
| Catedral | control, front-side, no-mipmaps, two-pass, depth-write | 6 × 3 × 48 each | [summary-catedral.json](summary-catedral.json), [runs](runs/catedral/) |
| Pileta | control, no-mipmaps | 6 × 3 × 48 each | [summary-pileta.json](summary-pileta.json), [runs](runs/pileta/) |
| Replication (Catedral) | control, no-mipmaps | 6 × 3 × 48 each | [summary-replication.json](summary-replication.json), [runs](runs/replication/) |
| Detail | all six builds, both rainy poses | 1 × 1 × 4 | [water.json](water.json), [runs](runs/detail/) |

There were 7,824 captures in total, all with zero page errors.

### Events by batch (changed captures per batch, in batch order)

| Campaign | Arm | Batches | Launches with an event |
| --- | --- | --- | --- |
| Catedral | control | 1 0 1 1 1 1 | 5 / 18 |
| Catedral | front-side | 1 0 1 1 3 2 | 8 / 18 |
| Catedral | no-mipmaps | 0 0 0 0 0 0 | 0 / 18 |
| Catedral | two-pass | 2 2 1 0 2 1 | 8 / 18 |
| Catedral | depth-write | 21 10 7 9 13 18 | 17 / 18 |
| Replication | control | 0 0 0 0 2 1 | 3 / 18 |
| Replication | no-mipmaps | 0 0 0 0 0 0 | 0 / 18 |
| Pileta | control | 1 0 1 0 0 0 | 2 / 18 |
| Pileta | no-mipmaps | 0 0 0 0 0 0 | 0 / 18 |

Per-launch counts and each event's batch, launch and capture are in the summaries (`perLaunch` and `events`).

**Clustering:** the replication control was clean for four batches and then had 3 events in the last two, while no-mipmaps ran next to it in the same batches. Per-capture p-values assume independence, so the launch-level figures are the conservative ones.

### Water and bronze

Each distinct alternative image is classified against the no-veil mask of its pose: **water** when at least half its changed pixels lie on the veil.

| Arm | Alternative | Pixels | Max (R, G, B) | Box | Class | Same as control pattern |
| --- | --- | --- | --- | --- | --- | --- |
| control, Catedral | [79f9df46227b](frames/control-WebGL2-wet-Catedral-alternative-79f9df46227b.png) | 64 | 2, 2, 3 | 608,340–666,426 | water | — (same 64 px and deltas as QA_14's `32b5ed3886a5`) |
| two-pass | [ffa9307b47af](frames/two-pass-WebGL2-wet-Catedral-alternative-ffa9307b47af.png) | 68 | 2, 2, 3 | 608,340–666,426 | water | 63 of 64 with the same deltas |
| front-side | [2d8b5c69fb14](frames/front-side-WebGL2-wet-Catedral-alternative-2d8b5c69fb14.png) | 16 | 1, 1, 1 | 611,346–666,424 | water | 13 positions, 11 deltas (most of the sheet is culled) |
| depth-write | [0de8a687cb6e](frames/depth-write-WebGL2-wet-Catedral-alternative-0de8a687cb6e.png) | 76 | 2, 2, 2 | 608,329–673,426 | water | 48 positions, 35 deltas |
| depth-write | [f8d94b68fc52](frames/depth-write-WebGL2-wet-Catedral-alternative-f8d94b68fc52.png) | 1 | 0, 1, 1 | 663,387 | water | 1 of 64 |
| control, Pileta | [02d10c3863a2](frames/control-WebGL2-wet-Pileta-alternative-02d10c3863a2.png) | 1,836 | 5, 7, 9 | 520,258–760,560 | water | (Pileta view) |

The references are in [frames/](frames/).

**No bronze class occurred:**
- No non-water event was seen. WebGPU was not run, as the card targets WebGL 2, so the separate QA_09/QA_14 WebGPU bronze class remains untested here.
- Positions: 6 of the 104 events fell on a first or last capture.
  - The control had one first-capture event (Catedral c6/L3, capture 1). It was the water pattern, not QA_13's bronze outlier.
  - Depth-write had one first-capture event.
  - Two-pass had two first-capture events, plus two final-capture events that therefore could not return.
  - Every other event was a single mid-sequence capture that returned to the reference.

### Strict failures, all kept

A run exits 1 when any capture varies.

| Campaign | Arm | Runs that exited 1 |
| --- | --- | --- |
| Catedral | control | 5 / 6 |
| Catedral | front-side | 5 / 6 |
| Catedral | two-pass | 5 / 6 |
| Catedral | depth-write | 6 / 6 |
| Catedral | no-mipmaps | 0 / 6 |
| Pileta | control | 2 / 6 |
| Pileta | no-mipmaps | 0 / 6 |
| Replication | control | 2 / 6 |
| Replication | no-mipmaps | 0 / 6 |

Each campaign command exited 1, and the detail runs exited 0. No run was retried, dropped or masked.

### Shared GPU

Codex ran `tools/check-scenery.mjs` (headless Chrome) on the same machine during this work. From the campaigns on, each run waited until no other headless Chrome was running, and sampled every 5 s for overlap. Contested runs, as recorded in the schedules:
- **Catedral:** `c1__control` overlapped for 5 of 8 samples (1 event). `c1__front-side` waited 30 s.
- **Pileta:** `p3__no-mipmaps` overlapped for 3 samples (0 events). `p3__control` waited 30 s, then overlapped for 4 (1 event). `p4__control` waited 30 s.
- **Replication:** no contention.
- **Detail:** these replays ran before gating, while Codex's browser was active. All of them were stable.

Excluding the contested `c1__control` run, the pooled Catedral comparison stays at p = 0.0057 per capture.

## Water detail

Each variant's steady reference is compared with the control's, over the veil mask. In the table:
- **Gone** counts veil pixels that now equal the no-veil image.
- **Veil signal** is the L1 distance of the variant from no-veil, relative to the control's.

| Pose | Arm | Changed px (on water / off water) | Gone | Veil signal | Max change |
| --- | --- | --- | --- | --- | --- |
| Catedral | front-side | 1,375 / 0 | 1,163 of 2,021 | 34.1% | 106 |
| Catedral | no-mipmaps | 2,005 / 0 | 32 | 88.8% | 112 |
| Catedral | two-pass | 9 / 0 | 0 | 100.0% | 1 |
| Catedral | depth-write | 1,230 / 1,643 | 1 | 108.3% | 129 |
| Pileta | front-side | 12,352 / 0 | 10,312 of 17,263 | 35.3% | 137 |
| Pileta | no-mipmaps | 17,107 / 0 | 231 | 88.9% | 120 |
| Pileta | two-pass | 186 / 0 | 0 | 100.0% | 5 |
| Pileta | depth-write | 9,258 / 10,609 | 7 | 110.7% | 152 |

- **Front-side** hides about 60% of the veil. Its rate did not fall, and hidden water would not count as a solution in any case.
- **Depth-write** changes pixels off the water: rain and spray drawn after the veil are occluded behind it.
- **No-mipmaps** keeps the water drawn but redistributes it: almost every veil pixel changes, and slightly less is drawn overall.

These figures quantify the change only. Whether the look is acceptable needs Codex's visual review against the references.

## Commands

```sh
npm ci && npm run build                                   # control is checked against dist/
node tools/fountain-veil.mjs build                        # all six builds, manifest in qa-output/QA_15/builds.json
node tools/fountain-veil.mjs detail                       # references on rainy Catedral and Pileta
node tools/fountain-veil.mjs water                        # changed and lost water (detail/water.json)
VEIL_DIR=qa-output/QA_15/catedral node tools/fountain-veil.mjs campaign
VEIL_DIR=qa-output/QA_15/pileta VEIL_POSE=wet-Pileta VEIL_PREFIX=p node tools/fountain-veil.mjs campaign control no-mipmaps
VEIL_DIR=qa-output/QA_15/replication VEIL_PREFIX=r node tools/fountain-veil.mjs campaign control no-mipmaps
VEIL_DIR=qa-output/QA_15/catedral node tools/fountain-veil.mjs summary   # likewise for pileta, replication
node --test tests/fountain-veil.test.mjs                  # 11 offline tests
```

`campaign` defaults to `VEIL_BATCHES=6`, `VEIL_LAUNCHES=3`, `VEIL_REPEATS=48`, rainy Catedral and WebGL 2. It keeps every run, appends to `schedule.json`, and exits 1 if any run varied or failed. `VEIL_WAIT_MAX` (default 3600 s) bounds the wait for other headless browsers.

## Recommendation

1. **Narrow the mipmap finding before any runtime card.** Use the same tool and design against an interleaved control, with one change each:
   - **Mip generation vs sampling:** a CPU-built mip chain (`DataTexture.mipmaps`, `generateMipmaps=false`, filter unchanged) separates driver mip generation from sampling.
   - **Blending between mip levels:** `LinearMipmapNearestFilter` tests whether interpolating between levels is involved.

   Each needs one entry in `VARIANTS`.
2. **Don't adopt any of the tested properties as is.**
   - Depth writing makes the transient far more frequent and occludes rain.
   - Front-side hides most of the water.
   - Two-pass changes nothing relevant.
   - No-mipmaps would need Codex's visual review of the changed veil (about 99% of its pixels) before it could become a fix candidate.
3. **QA_03 unchanged.** Keep exact comparisons with QA_09 settling. Record the alternative hashes as known single-capture water alternatives on this revision: Catedral `79f9df46227b` and Pileta `02d10c3863a2`. Don't mask water.
4. **WebGPU bronze remains a separate open item.** It was not exercised here.

## Limitations

- **Scope:** one machine, headless Chrome 159, one revision (`e91a526`, which includes ART_03 street work; the Catedral water pattern is unchanged from QA_14).
- **Sparse events:** 10 control events in 2,592 captures. The result rests on zero no-mipmaps events, and per-capture tests understate the uncertainty from clustering.
- **Pileta on its own** (2 vs 0) cannot discriminate.
- **Order effects:** each variant changes the image, so a lower rate may come from the different pixels rather than the cause. This is why no-mipmaps is reported as associated, not causal.
- **GPU sharing:** a few runs overlapped Codex's captures. They are labeled, not excluded.
- **WebGL 2 only:** WebGPU was not tested.
