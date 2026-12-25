# DCC_08 · San Francisco closed portal

## Try the two versions

Open `/?play&portal=study` on the local Vite host to start in the forecourt.
Press **O** to return to the procedural door. Press it again to compare
without changing the camera or saving. The control entry is
`/?play&portal=control`. Use localhost or HTTPS for the digest check.
On a phone use landscape and the two links. An insecure LAN origin without
Web Crypto will retain the procedural door. No server needs to stay running
for the automated comparison.

This is an opt-in review. The normal route, campaign and pilot links never
select the study. Do not enable it by default until QA_32 reviews the real
devices, motion and remaining limitations.

## Inputs and scope

Original Blender recipe `assets-source/blender/architecture/sanFrancisco/portal.py` (removed by MOD_21, still in git at `a155cd4`)
and [asset manifest](../../../content/assets/sanFrancisco/portal.json).
No imported artwork, images or downloaded models. Recipe source at 2a6d704.
Blender 4.5.18 LTS, build 4b433dc91dcc, deterministic geometry without
random inputs. The recipe writes a local GLB. The packaging step validates
it before the approved Vite asset and digest are updated together.

[ENV_36](../ENV_36/README.md) views 04–06 inform the warm surround and the
pair of recessed leaves against the light façade. [ENV_42](../../done/ENV_42_RAISE_CHURCH_STEPS.md)
and the live height sampler remain authoritative. The prototype uses the
existing 1.62 m radius, 4.5 m opening height and 0.48 m landing rise.
Threshold (69, 2.62325, −453.65), +Z toward Zela. Panel count, fan pattern,
21 voussoirs, floral relief, ring pulls and material tones are estimates,
not a survey or a claim about the church's actual carvings.

The central jambs, arch and timber assembly switch as a unit. Columns,
niches, cornice, fence, stairs, guardrails and ramp stay in the procedural
church. The split control uses the original geometry and materials. The
ordinary game keeps the three original church batches. The candidate
uses one batched mesh per level with the existing coursed stone, grain and
iron shader. No extra texture or decoder. No interior or access change.
Distance uses the threshold range, actual drawing buffer height and
projection. Upgrade above 54 and 160 projected pixels, retreat below 132
and 42. The far level reuses the closed original door.

## Matched production views

[Capture data](matrix/report.json) · [Walking and failure injection](walk/report.json).
Built at 2a6d704 before GEN_53 integration. Four fresh context pairs per
renderer across High and Low and two viewport sizes. Headless Chrome on
Apple M4 Max, Metal, seed 33, 56° vertical FOV, desktop 960 × 600,
touch emulation 844 × 390. All 80 pairs have identical camera and projection
matrices. The five poses include Zela, the street approach and Moral.
The harness switches the actual game lighting and rain. Rain streaks move
between captures. Frames are not synchronized pixel comparisons.

| Pose | Procedural | Blender |
|---|---|---|
| Forecourt, sunrise | [Original](matrix/gpu-high-desktop-control-0-forecourt.jpg) | [Study](matrix/gpu-high-desktop-study-0-forecourt.jpg) |
| Threshold | [Original](matrix/gpu-high-desktop-control-0-threshold.jpg) | [Study](matrix/gpu-high-desktop-study-0-threshold.jpg) |
| Zela | [Original](matrix/gpu-high-desktop-control-0-zela.jpg) | [Study](matrix/gpu-high-desktop-study-0-zela.jpg) |
| Street | [Original](matrix/gpu-high-desktop-control-0-approach.jpg) | [Study](matrix/gpu-high-desktop-study-0-approach.jpg) |
| Moral | [Original](matrix/gpu-high-desktop-control-0-moral.jpg) | [Study](matrix/gpu-high-desktop-study-0-moral.jpg) |
| Wet night | [Original](matrix/gpu-high-desktop-control-4-forecourt.jpg) | [Study](matrix/gpu-high-desktop-study-4-forecourt.jpg) |
| Wet touch landscape | [Original](matrix/gl-low-touch-control-4-threshold.jpg) | [Study](matrix/gl-low-touch-study-4-threshold.jpg) |

The stepped arch, inset panels and ring pulls read best on the last few
metres of the approach. The door meets the landing and the stepped reveal
casts a narrow shadow. The initial all-floral panel treatment was too
regular. The revised darker wood alternates diamonds with four floral
panels. The small rosettes still repeat, brass studs can shimmer, and fine
relief drops out at the middle transition. The wet night door is dark and
a brighter rectangular patch above the arch appears in both versions.
The retained masonry still looks uniform. No difference is intended at
Moral. QA_32 should judge moving highlights, contact and the transition
on real screens. A static ray grid catches a second door, duplicate
triangles and gaps at sampled points, not every possible coplanar overlap.

## Cost and recovery

The GLB is 1,055,800 bytes, 193,028 gzip. The study-only loader bundle
is about 14.4 KB gzip. The two merged buffers hold 16,008 and 5,972
triangles, about 1.65 MB of geometry arrays combined. Allow a similar
upload budget for GPU geometry plus driver overhead. Temporary parsing
buffers and shader memory were not measured. The switch intentionally
retains the original batches and two candidate meshes until page teardown.
Ten enable/disable cycles in each study session kept five geometry objects
and one visible version. This tests reuse, not driver-level leak freedom.

| Headless condition | Worst control p95 | Worst study p95 | Worst study interval |
|---|---:|---:|---:|
| WebGPU desktop | 16.8 ms | 16.8 ms | 16.8 ms |
| WebGPU touch | 33.5 ms | 33.4 ms | 33.5 ms |
| WebGL 2 desktop | 16.8 ms | 16.8 ms | 16.8 ms |
| WebGL 2 touch | 33.4 ms | 33.4 ms | 33.5 ms |

Thirty steady frame intervals per pose are display-limited. Forecourt
sunrise desktop medians were 38–40 draws for the split control and 36
for the study. These are whole-frame counts. The ordinary unsplit path
has fewer batches than the split control. Touch draws varied with scene
activity. Time to city-ready was 3.04–3.58 s for control and 3.06–3.73 s
for study. Intercepted local files and gzip accounting add harness cost.
Requests at city-ready totalled 19.78 MB gzip. The largest complete
session was 24.12 MB gzip including rain and streamed paving. These
figures do not establish cold network, first GPU presentation or phone
performance. Authoring time was not independently timed.

The walking runs use real W input. A missing file, a corrupted file and
cancellation all preserved the original door and full movement. All
eight portal walks crossed the four rises and stopped at Z −453.33.
Both ordinary launches started in the plaza without requesting the
study chunk or GLB. Camera sweeps logged all four transitions. The
church tests also sample the ramp, fence, side approach and camera boom.

## Reproduce

Use the [DCC_01 binary](../DCC_01/README.md) and the
[DCC_03 validator setup](../DCC_03/README.md) only for reauthoring.
Ordinary builds use the checked-in GLB. Packaging updates the two
tracked asset files, so compare hashes before committing revisions.

```sh
"$BLENDER_BIN" -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 7 -P "$PWD/assets-source/blender/architecture/sanFrancisco/portal.py"
node tools/blender/portal/package.mjs
npm run build
node tools/blender/portal/capture.mjs
node tools/blender/portal/capture.mjs exercise
node tools/blender/portal/verify.mjs tasks/evidence/DCC_08/matrix tasks/evidence/DCC_08/walk
node --test tests/dcc_08.test.mjs tests/sanFranciscoChurch.test.mjs
```

Replace the two verifier paths with the respective new capture directories
to check a rerun. Each command prints its unique ignored output directory.

## Integration check

At 5b64395, including GEN_53, a fresh Blender export was byte-identical
to the packaged GLB. The 22 focused tests for DCC_08, the church and
DCC_13 passed. The [ten production launches](combined/report.json)
repeated the failure injections and walking on the combined build with
the same results. [WebGPU walking spawn](combined/gpu-walk.jpg) and
[WebGL 2 walking spawn](combined/gl-walk.jpg). The full 160-image
matrix above belongs to the isolated branch. It predates the separate
CORE_27 phone changes. Repeat the shadow comparison when evaluating that
renderer for adoption, especially while switching levels on the stairs.

The full npm test run built successfully and reported 899 passed, seven
skipped and two failed. Both keyboard riding timing checks exceeded
their thresholds (23.29 ms WebGPU, 20.03 ms WebGL 2). The isolated
riding.integration.test.mjs rerun passed 3/3 (17.85 and 16.90 ms).
Neither run enabled the portal. No timing budget was relaxed.
