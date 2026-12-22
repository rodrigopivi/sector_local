# DCC_03 · Blender door export and readback

**Keep the plain GLB for this study.** Two fresh Blender processes produced identical
plain files and identical Meshopt candidates. Three.js decoded both into 24 triangles,
two material groups and two sockets. Maximum coordinate difference between variants
was zero. [Measurements and pinned digests](measurements.json) record the run.

| File | Bytes | gzip level 9 | Extra decoder, gzip |
|---|---:|---:|---:|
| Plain GLB | 3,088 | 910 | 0 |
| Meshopt GLB | 3,408 | 1,156 | 6,499 |

Compression metadata outweighs savings here even if the decoder is already loaded.
The decoder measurement is the standalone module, including embedded WASM, before
bundling. These are byte measurements for two boxes. Recheck on carved geometry.
No mobile timing, image quality or gameplay adoption claim follows.

## Reproduce locally

Base a6ac8d8, recipe 7fc41a7 and implementation 04cb3f4. Use the
[DCC_01 setup](../DCC_01/README.md) and installed project dependencies.
Tested on macOS arm64 using Node 22.19.0. The one-time npm download requires network
access. Native Blender ran outside the agent sandbox. The export itself runs offline.

```sh
mkdir -p qa-output/DCC_03
npm install --prefix qa-output/DCC_03 --ignore-scripts --no-audit --no-fund --no-save --package-lock=false gltf-validator@2.0.0-dev.3.10 meshoptimizer@0.22.0
export BLENDER_BIN="$PWD/qa-output/DCC_01/Blender.app/Contents/MacOS/Blender"
node tools/blender/export/run.mjs
DCC_01_TEST_BIN="$BLENDER_BIN" DCC_03_TEST_BIN="$BLENDER_BIN" node --test tests/{dcc_01,dcc_02,dcc_03,gen_01,gen_05}.test.mjs
node --test tests/{dcc_01,dcc_02,dcc_03,gen_01,gen_05}.test.mjs
python3 tasks/dispatch.py scope DCC_03
python3 tasks/check.py
```

84/84 passed with native checks. Without opt-in flags 69 passed and three native
tests skipped, including the nested failure cases under DCC_03. No runtime changes,
new app dependencies, distribution assets or edits to pack v1. The full game suite
was not rerun for offline tooling. The local validator (Apache-2.0) and Meshoptimizer
(MIT) stay in ignored storage with their notices. No decoder ships with this work.

## Inputs and review

The [trusted recipe](../../../tools/blender/export/export.py) reconstructs the
original DCC_01 door. It bakes the threshold-relative mesh transforms, evaluates
modifiers at export and selects only the DCC_02 meshes and sockets. A deliberate
camera, light, helper cube and orphan material stay out. Blender performs Y-up
conversion once. The [revision 2 study manifest](../../../tools/blender/export/door.v2.json)
uses the existing v1 exchange contract and material names. It is an offline record.
The wood and brass slots are placeholders with default shading.

Three.js loads the original bytes of each variant. The checks cover positive scale,
named sockets, shared origin, per-part bounds, material assignments, outward winding,
six-face coverage, normals and triangle positions. Bounds and anchors agree with the
measured control within 0.000001 m. Index rotation inside a triangle is allowed.
A reversed triangle is rejected before comparing geometry.

Khronos reported no errors. NODE_EMPTY records are the intended threshold and hinge.
The validator reports UNSUPPORTED_EXTENSION on EXT_meshopt_compression and UNUSED_OBJECT
on its compressed data. Its check alone cannot validate that stream. The runner also
decodes and validates the expanded payload, then tests Three.js with the original
compressed GLB. Every other extension and URI dependency is rejected for this study.

The runner retains clean inputs, outputs and measurements under a new study directory.
Only the approved plain candidate can replace qa-output/DCC_03/door.glb via a same-volume
rename. No previous artifact is overwritten on a gate failure. Digest changes require
investigation, a reviewed revision and matching new pins. Do not auto-approve a new hash.
The first negative index test expected a different diagnostic. It now checks Khronos
ACCESSOR_INDEX_OOB. Negative cases also cover lighting helpers, invalid transforms,
moved sockets, geometry damage, material substitution, external loads, unsupported
extensions, corrupt compressed bytes, differing runs and identical unreviewed drift.

DCC_04 can replace the placeholder finishes. DCC_05 can test reduced geometry and
separate proxies. DCC_13 can reuse the clean runs and measurements for comparisons.
The encoder currently accepts only this fixture's packed float3 attributes and uint16
indices. Expand the checks with fixtures before enabling UVs, textures or other layouts.
