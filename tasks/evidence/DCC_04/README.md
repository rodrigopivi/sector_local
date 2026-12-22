# DCC_04 · Sillar, timber and iron

Base d6d7ed5, implementation 924a115. This offline study uses an original test
doorway, independent of the shipped church. It exercises the actual
[weathered stone shader](../../../src/stone.ts) with separate baked joints.
The city's rain, assets, renderer, startup and pedestrian code are unchanged.

## Decision

Keep PNG as the portable control. Test KTX2 for High when the transcoder can
be prepared before the player enters the street. Low saves only 55,007 texture
bytes before paying for the transcoder. Recheck on phones before selecting a
default. Never start a synchronous bake or a first-use transcode at the threshold.

| Tier | Format | Texture payload | Mip storage | WebGPU load ms | WebGL 2 load ms |
|---|---|---:|---:|---:|---:|
| Low 256 | PNG | 674,387 | 3,145,716 | 13.5 | 14.3 |
| Low 256 | KTX2 | 619,380 | 786,672 | 66.1 | 77.9 |
| High 512 | PNG | 2,805,686 | 12,582,900 | 24.1 | 30.9 |
| High 512 | KTX2 | 2,362,016 | 3,145,968 | 86.1 | 85.8 |

[Raw capture report](report.json) and [map hashes and transfer metadata](maps.json).
Payloads are file bytes, excluding HTTP overhead. Three r180 supplies the local Basis
transcoder JS and WASM, 584,862 bytes total or 262,788 gzip. This cost is separate
from the textures. Low loses on first download even with gzip on the transcoder.
High saves 443,670 payload bytes, less than the uncompressed decoder cost.
Storage estimates cover nine RGBA8 or ASTC 4×4 mip chains, including partial blocks.
They exclude allocation alignment, staging, common lights and environment resources.
All eight runs shared three surface materials and nine maps. Roughness and metalness
reuse the packed scalar texture. The viewer deliberately leaves parts unbatched
(53 near and 75 far draws). Do not use these as production draw budgets.

Times are single headless Chrome observations on an Apple silicon Mac. They cover
serial image decoding or transcoding after local texture fetch, including worker
and local transcoder initialization for KTX2. They exclude upload and are sensitive
to machine load. Median CPU render submission across views ranged from 0.7 to 2.0 ms
after six warmup frames, with 18 measured frames per view. No GPU timing or physical
phone measurements. The separate RGBA fallback readback had a worst level-zero RGB
RMSE of 3.59/255. The 1×1 normals remained blue with near-neutral X and Y.
PNG uses generated mipmaps. KTX2 carries nine or ten levels through 1×1.

## Visual review

All 32 images use seed 33, 960 × 600, 39° vertical FOV, two fixed oblique
cameras and identical geometry and lights within each comparison.

| View | PNG | KTX2 |
|---|---|---|
| High sunrise close | [WebGPU](gpu-512-png-sunrise-near.jpg) | [WebGPU](gpu-512-ktx2-sunrise-near.jpg) |
| Low wet close | [WebGL 2](gl-256-png-night-near.jpg) | [WebGL 2](gl-256-ktx2-night-near.jpg) |
| High wet overview | [WebGL 2](gl-512-png-night-far.jpg) | [WebGL 2](gl-512-ktx2-night-far.jpg) |

The oblique sunlight picks out the eight petals, recessed block edges and vertical
grain. At Low, fine pores and small tool marks soften. At night the wet sillar
sparkles at grazing angles, particularly around the lamp. The iron rings remain
readable but their dark edges merge with the backplates. The repeated rosette is
too regular for a landmark. Keep it as a relief test and place individual ornaments
from references in DCC_08. Compared with [ART_05](../ART_05/README.md), the joints
continue across the stacked wall pieces but wear is more uniform. Match the city's
0.79 × 0.41 m courses and avoid layering the procedural joint pass over baked mortar.

This is a studio sunrise and wet-night simulation. A local overhang mask drives
albedo and roughness changes. At fixed night lighting two 13×13 patches compared
wet against dry. The sheltered door changed by zero and the exposed stone by
16.85–17.91 mean absolute RGB levels. This checks the sample's shelter only.
The actual church roof, weather transitions and street lighting need DCC_08 review.

## Recipe and rights

[Original Blender recipe](../../../assets-source/blender/materials/relief.py).
Project-authored mathematical height fields, pigments, mesh layout and synthetic
reflection patch. No photos, downloaded textures or external artwork. Retain the
DCC_01 Blender notices. Local tooling uses ktx2-encoder 0.6.0 and pngjs 7.0.0
(MIT), Basis Universal (Apache-2.0, see package THIRD_PARTY_NOTICES.md), and
Three.js (MIT). Keep Basis notices with any future deployment of the decoder.
No new third-party binary or dependency enters the game.

Each full-tile receiver has positive tangent handedness. A selected-to-active Cycles
CPU bake projects from a periodic 512-square relief extended 16 samples on each
edge. One material per tile, no shared atlas borders. Use repeat wrapping, row zero
at V=0 and flipY false. Before padding, mean absolute stone normal jumps at the
tile boundary were 0.294 and 0.523. After padding they were 0.161 and 0.286,
close to internal joints at 0.165 and 0.290. Timbers and iron use separate scales.
Only normals use lighting-independent geometric projection. The procedural color
is filtered in linear space and encoded sRGB. ORM is linear with white occlusion,
roughness in green and metalness in blue. No direct light, wetness or shadow in
the pigment. A 2×2 Low filter renormalizes tangent vectors.

## Reproduction

Run from a fresh checkout with project dependencies and the verified DCC_01
Blender. Network access is needed for the one-time tools install. Blender and
Chrome required native execution outside the agent sandbox. Captures use a local
Vite server and local Basis files. Preserve existing views before another capture.
The runner refuses to overwrite a views directory.

```sh
out="$PWD/qa-output/DCC_04"
mkdir -p "$out"
npm install --prefix "$out" --ignore-scripts --no-audit --no-fund --no-save --package-lock=false ktx2-encoder@0.6.0 pngjs@7.0.0
export BLENDER_BIN="$PWD/qa-output/DCC_01/Blender.app/Contents/MacOS/Blender"
"$BLENDER_BIN" -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 7 -P "$PWD/assets-source/blender/materials/relief.py" -- "$out"
node tools/blender/baking/encode.mjs
node tools/blender/baking/capture.mjs
DCC_04_VERIFY=1 node --test tests/dcc_04.test.mjs
python3 tasks/dispatch.py scope DCC_04
python3 tasks/check.py
```

Five checks passed with fresh maps. Default runs omit the local bake test.
No runtime changes, so the full game suite was not repeated.
