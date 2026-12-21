# GEN_38: Compare Anny with resident bodies

**Date:** 2026-12-21. **Owner:** Iris. **Base:** `1cbc9c7`. **Anny:** v0.6.2, `8f35dc2df1c4062fd2fae86734f9705de50c0c2b`.

## Recommendation: keep the shipped body

Keep the MakeHuman resident for GEN_39 and GEN_45. Do not adopt Anny's body or rig.

1. **It is the same body source.** Anny's `base.obj` is byte-identical to the one behind our residents (SHA-256 `8e761e66…f6fb4c`). At both ends of the height range the two readers differ by 1.9 mm on average (13.5 mm at worst).
2. **Results are mixed, with no clear gain.** Anny keeps more volume at the seated knee but stretches the skin there more. Shoulders are equal. Clothes fit about as well, with slightly more skin showing.
3. **Its rig costs more.** It has 104 bones instead of 14, and up to 12 influences per vertex instead of 4. In the walk and bench poses this bought no visible improvement.
4. **Rights are not the obstacle.** The parts used here are Apache-2.0 and CC0. This is a keep on merit, not a rights hold.

Reconsider if a later card needs finger, toe or clavicle motion, or fitting bodies to scans. None of the residents' current motion uses those.

## Rights and download audit

| Input | Terms | Use here |
|---|---|---|
| Anny code (NAVER) | Apache-2.0, `LICENSE` | Run offline, not copied into the repository |
| `data/mpfb2` mesh, targets, rig, weights | CC0 1.0, `LICENSE.md` | Rest bodies and weights |
| `data/cached/anny.pth` bone orientations | No separate notice; covered only by the repository licence | Loaded by the default rig |
| `data/faceunits01` | CC0 1.0 | Not used |
| `data/soma` | Apache-2.0 per Anny's README | Not used |
| `data/keypoints`, `data/shape_calibration` | No separate provenance statement | Not used |
| `smplx`/`smpl` topologies, `noncommercial.zip` | Non-commercial | **Excluded.** Never downloaded or imported |
| Our MakeHuman targets and clothes (`a8bc2d5`) | CC0 1.0 | Control and garments |

- **Outputs:** measurements and grey-room renders only. No Anny mesh, weights or code is committed or shipped.
- **Downloads:** one shallow clone of the public repository, plus the hash-locked Python packages. File hashes are pinned in `study.json`, and `extract.py` stops if any differs before it imports Anny.
- **Offline:** `extract.py` replaces the socket connect calls with an error. It also stops if an SMPL package is loaded.
- **Loose end:** Anny's `pyproject.toml` names a `LICENSE_THINGS` file that is not in the repository. Anyone who redistributes Anny should clear that first.
- This is an engineering reading of the notices, not legal advice.

## Method

One fictional adult man (age parameter .55) wears `male_casualsuit02`, `shoes01` and `short02`. He is built at 1.50, 1.65 and 1.85 m, each light, average and heavy: nine cases, four arms.

| Arm | Body | Rig |
|---|---|---|
| `control` | Shipped `residents.bin` | Shipped, 14 bones |
| `makehuman` | Same CC0 targets without our compression | Shipped, 14 bones |
| `anny` | Anny | Shipped, 14 bones |
| `anny-native` | Anny | Anny's own 104 bones and weights |

- **Poses:** the real crowd code in `src/pedestrians.ts` poses every arm: eight frames of one gait cycle and one bench pose. The test confirms the poses match the crowd's own.
- **Native rig check:** our skinning of Anny's rig matches Anny's own output within 0.000002 mm.
- **Stature:** Anny and `makehuman` reach each stature with their own height parameter. The control uses the residents' existing rule, including its final uniform scale.
- **Topology:** the study uses `anny-full`. Anny's default topology drops the helper vertices that our clothes are fitted to.

## Results

### Proportions and joints
- **Height parameter:** the midpoint differs. At 0.5 Anny gives 1.85 m and MakeHuman 1.67 m, because Anny blends its minimum and maximum. Existing look values cannot be reused.
- **Joint shift from the control** (worst joint in any build):

| Stature | `makehuman` | `anny` | Anny's worst joint |
|---|---|---|---|
| Short | 11.8 mm | 33.8 mm | Knee |
| Reference | 3.5 mm | 22.7 mm | Wrist |
| Tall | 3.0 mm | 18.9 mm | Elbow |

- **Short legs:** Anny's thigh is 20.7% of stature and its shin 26.3%. The control has 23.7% and 24.3%. Anny's low knee is visible in the seated views.
- **Our compression:** the `makehuman` column shows what the shipped 16-component body loses. It is largest for short residents.
- **Silhouette overlap with the control** (front, standing): `makehuman` .945–.985, `anny` .912–.959. Anny is 2–7% larger in area.

### Deformation
Mean over the nine cases. Volume is relative to rest, so 1 is ideal. Stretch is the 99th percentile edge length against rest.

| Region, pose | `control` | `makehuman` | `anny` | `anny-native` |
|---|---|---|---|---|
| Shoulder volume, walk | .873 | .879 | .865 | .879 |
| Shoulder stretch, walk | 1.29 | 1.28 | 1.31 | 1.29 |
| Knee volume, walk | .888 | .875 | .922 | .927 |
| Knee stretch, walk | 1.44 | 1.44 | 1.73 | 1.75 |
| Knee volume, seated | .796 | .783 | .844 | .852 |
| Knee stretch, seated | 1.67 | 1.66 | 2.07 | 2.09 |
| Hip volume, seated | .631 | .634 | .650 | .650 |
| Hip stretch, seated | 2.39 | 2.25 | 1.88 | 1.87 |

`anny` and `anny-native` are close to each other, so most of the difference comes from body shape, not the larger rig. The seated hip is the weakest area in every arm.

### Clothing
Every garment fits Anny without refitting, because the vertex numbering is shared.

| Mean over nine cases | `control` | `makehuman` | `anny` | `anny-native` |
|---|---|---|---|---|
| Outfit vertices over 2 mm inside, standing | 0.01% | 0.01% | 0.05% | 0.05% |
| Same, walking | 1.6% | 1.6% | 1.8% | 1.8% |
| Same, seated | 4.7% | 4.7% | 4.8% | 4.1% |
| Skin pixels just in front of cloth, standing | 131 | 133 | 138 | 138 |
| Same, walking | 139 | 145 | 149 | 158 |
| Same, seated | 141 | 150 | 151 | 161 |

The pixel count includes ordinary collar, cuff and hem edges, so compare arms rather than reading it as a defect count.

### Cost

| | Control | Anny |
|---|---|---|
| Bones | 14 | 104 |
| Bone matrices per resident | 896 bytes | 6,656 bytes |
| Most influences per vertex | 4 | 12 (17.5% of vertices use more than 4) |
| Parametric body, gzip | 1.61 MB | 22.8 MB (all 318 shapes, 16-bit, our vertices) |
| One fixed body, gzip | not needed | 88 kB |
| Offline build | 4.7 s | 16.8 and 17.3 s |
| Peak memory | 2.3 GB | 3.6 GB |
| Build cache | none | 1.02 GB |

- The size rows compare an uncompressed model with our compressed one. Anny shapes put through our compression would be about the same size as the control.
- The control build covers the body basis only, not clothes or face atlases. It reproduces the shipped basis (mean within 0.0001 mm).
- **Repeat builds:** two builds from empty caches gave identical bodies, poses, measurements and images. Anny's own cache files differ in bytes between builds, but their tensors are identical. Hash the outputs, not the cache.

## Visual critique

**Human critique (project owner, 2026-12-21), on the seated and walking views:** the arm position looks too robotic, not natural.

- This applies to every column, including the shipped control, so it does not separate Anny from our body. The poses come from `src/pedestrians.ts`.
- Seated, both arms use the same fixed shoulder and elbow angles. The hands hover above the thighs instead of resting on them.
- The hands keep the splayed fingers of the rest pose, because the 14-bone rig has no wrist or finger bones.
- The fix is a runtime pose change, outside this card's paths. It needs its own card.

Notes by Iris, an AI agent:

- [standing-front.jpg](standing-front.jpg): the arms are hard to tell apart. Anny is slightly broader at the waist and shoulders.
- [walk-seated-side.jpg](walk-seated-side.jpg): the strides match. Short Anny's knee sits lower. Cloth is ragged under the seat in every arm.
- [knee-seated.jpg](knee-seated.jpg): on short and reference Anny, the back of the knee pinches into a deeper notch above a more prominent calf. The control is smoother.
- [shoulder-walk.jpg](shoulder-walk.jpg): the shoulders are nearly the same. The native clavicles raise the head and shoulders slightly in frame, without a clear benefit.

## Limits

- One male adult, one outfit, one pair of shoes. No women, children, older residents, skirts or ponchos. Anny includes breast targets that our bodies omit; that was not tested.
- Anny has no supplied mapping from our 14 bones. The spine, neck and clavicle shares are my own, so a tuned native rig might do better.
- Drawings are flat-shaded and offline. There was no in-game, GPU frame-time or device test.
- Timings come from one Apple M4 Max on the CPU, and peak memory is for the whole Python process.
- Only the walk and bench poses were measured.

## Commands

```sh
uv venv --python 3.12 VENV
uv pip install --python VENV/bin/python --require-hashes -r tools/generative/bodies/requirements.txt
SETUPTOOLS_SCM_PRETEND_VERSION=0.6.2 uv pip install --no-deps --python VENV/bin/python ANNY_CLONE
VENV/bin/python tools/generative/bodies/extract.py ANNY_CLONE ART_14_SRC OUT   # about 19 s
node tools/generative/bodies/control.mjs OUT                                    # about 4 s
VENV/bin/python tools/generative/bodies/study.py OUT tasks/evidence/GEN_38      # about 25 s
ART_14_VENV/bin/python tools/generative/bodies/control_basis.py ART_14_SRC OUT  # about 5 s
node --test tests/gen_38.test.mjs
```

`ART_14_SRC` holds the MakeHuman inputs described in `tools/residents/bake.py`. The test's model rebuild is skipped unless `ANNY_INPUT`, `MAKEHUMAN_INPUT` and `GEN_38_PYTHON` are set. With them set, all 6 tests passed. `npm test` was not run, because no runtime file changed.

## Changed paths

`tools/generative/bodies/`, `tests/gen_38.test.mjs`, `tasks/evidence/GEN_38/`. Raw numbers are in [results.json](results.json) and [builds.json](builds.json).

## Next consumers

- **GEN_39:** use the shipped 14-bone resident as the control.
- **GEN_45:** build the wardrobe matrix on the current body basis. Give seated hips and short residents extra attention; both are weak today without Anny.
- **New card (proposed):** natural resident arms. Rest seated hands on the thighs for each body, vary left and right, and relax the hand shape and walking swing.
- **QA_31:** there is no Anny adoption to gate.
