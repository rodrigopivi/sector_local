# GEN_26 • Offline GLB handoff

**Use a baked full head for the first fitting experiment.** Retain the existing residents until GEN_27 and QA_30. The compiler and tests run outside Vite and use no network. No model, generated mesh or new dependency enters the game.

## Reproduce

Use the [GEN_25 setup](../GEN_25/README.md) for the trusted pinned weights, upstream checkout and Python environment. The compiler itself needs Python 3.12 and NumPy 2.5.5. From the repository root choose a fresh output directory.

```sh
d=qa-output/GEN_25
mkdir -p qa-output/GEN_26
"$d/venv/bin/python" tools/generative/heads/compile.py "$d/gnm_head.npz" "$d/upstream/LICENSE" qa-output/GEN_26/example --seed 42
GNM_INPUT="$d" GNM_PYTHON="$d/venv/bin/python" node --test tests/gen_26.test.mjs
```

The test reports a unique check directory. Substitute its path below to compare exported positions against the official evaluator. Without GNM_INPUT, the ordinary test suite runs the schema rejection check and skips local model generation.

```sh
PYTHONPATH="$d/upstream" "$d/venv/bin/python" tools/generative/heads/measure.py "$d/gnm_head.npz" qa-output/GEN_26/check-v84bpl
```

## Contract

- [Compiler](../../../tools/generative/heads/compile.py) checks both input hashes. A successful bundle contains head.glb, manifest.json and the unchanged upstream LICENSE including the tongue attribution. Preserve these together and review notices before shipping. The v1 manifest records revisions, edits, integrity hashes, counts, channels, local bind joints and neck anchors. Use [readHead](../../../tools/generative/heads/verify.mjs) on local bundles for offline review. On any failed validation, discard the candidate and keep the existing head.
- GLB uses metres, +Y up and −Z forward in the resident frame. Positions remain relative to the rotated source origin. Triangle ranges are [first triangle, count] in one indexed primitive. UV splits duplicate positions after area-weighted normal generation. Regions retain overlapping local UV coordinates. No texture, material mapping, hair, skin weights or skeleton is included.
- The 110 ordered neck indices give one representative of each boundary position. Weld coincident UV copies for fitting. Bind joints are neutral for the bank and identity-specific for baked heads. GEN_27 must refit the neck, eyes, jaw, atlas and hair. Recompute normals and eye pivots after mixing identity modes. Combined normal deltas are approximations.
- Omit the seed for the mean head. A uint32 seed selects 16 synthetic head weights as in GEN_25. All variants include four raw expression position and normal targets (two eye and two lower face modes). These are diagnostic axes, not named emotions or lip-sync. Bank mode is unseeded and appends 16 identity targets. Light mode removes teeth, gums and tongue, so reserve it for closed-mouth trials.

## Results

[Measurements and hashes](measurements.json) from macOS arm64, Python 3.12.13 and Node 22.19.0. Sizes exclude the sidecar and notice.

| Mode | Vertices | Triangles | GLB bytes | gzip level 6 |
|---|---:|---:|---:|---:|
| Full, seed 42 | 18,437 | 35,324 | 2,576,028 | 1,093,453 |
| Light, seed 42 | 14,198 | 27,844 | 1,988,460 | 839,552 |
| Bank | 18,437 | 35,324 | 9,662,932 | 6,609,392 |

[Focused tests](../../../tests/gen_26.test.mjs) passed with both cases enabled. Three.js loaded all variants. Repeat builds of seed 42 matched byte-for-byte. The neck loop survived light reduction and expression changes. Corrupt geometry, metadata, versions, weights and license inputs were rejected. Seed 42 reconstructed exactly from bank positions. Neutral and four individual expression poses matched the upstream evaluator to within 0.000000008 m per axis.

The bank carries full float32 normal and position targets. GEN_25's 17-head crossover applied only to quantized positions. Even light has over three times the triangles of the current resident head (8,540). Preserve the current crowd path. GEN_28 needs true surface reduction and compression. No browser rendering, facial appearance or device performance approval is implied.
