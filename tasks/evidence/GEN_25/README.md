# GEN_25 • Offline GNM Head v4.0 evaluation

**Proceed to GEN_26 for a compiler experiment. Keep existing residents in the game.** One principal character should start with a baked head. Shared shape modes become interesting with many distinct close-up actors. This experiment shipped no model files, dependency changes or game code.

## Inputs and license

- [Google source at 90ba15b](https://github.com/google/GNM/tree/90ba15b0d4ab97c32414a363463f66e8e9215b18/gnm/shape). Used only the NumPy backend, with 30 upstream files including docs and licenses verified against GitHub tree entries. [License](https://github.com/google/GNM/blob/90ba15b0d4ab97c32414a363463f66e8e9215b18/LICENSE) includes an MIT attribution for Salvador Medina's tongue meshes alongside Apache 2.0.
- [Google's v4 model card](https://huggingface.co/google/gnm-v4/tree/e79c193317f634d9d608118cd15035fe7ed69a03) identifies Apache 2.0 for model weights. Retain upstream license and attribution, applicable third-party notices and modification records with derived assets. Review actual exports before distribution. No capture, scans of players, real likenesses or demographic sampler used.
- [Measured results](probe.json) on local macOS arm64, Python 3.12.13. File checksum pinned in the [probe](../../../tools/generative/gnm_probe.py). Source and model stay in ignored scratch storage.

## Replay from the repository root

Use an empty scratch folder and a trusted checkout of the pinned revision. A full checkout works in place of the subset used here.

```sh
d=qa-output/GEN_25
mkdir -p "$d"
git clone --no-checkout https://github.com/google/GNM.git "$d/upstream"
git -C "$d/upstream" checkout 90ba15b0d4ab97c32414a363463f66e8e9215b18
python3.12 -m venv "$d/venv"
"$d/venv/bin/python" -m pip install -r tasks/evidence/GEN_25/requirements.txt
curl -fLsS https://huggingface.co/google/gnm-v4/resolve/e79c193317f634d9d608118cd15035fe7ed69a03/v4_0/gnm_head.npz -o "$d/gnm_head.npz"
PYTHONPATH="$d/upstream" "$d/venv/bin/python" tools/generative/gnm_probe.py "$d/gnm_head.npz" > "$d/results.json"
```

## Measurements and limits

The local 53,838,789-byte archive contains 253 identity and 383 expression components. The two dense position bases alone occupy 136,009,872 bytes. Loading after imports and checksum took 138.54 ms. Generating positions for 32 seeded synthetic heads after warm-up took 1.259 ms median and 1.598 ms p95 per head. Replay matched exactly. A lower-face expression moved vertices by up to 7.93 mm. A second process matched all non-timing values and a wrong file failed checksum verification. These are CPU array operations with warm file cache, excluding rendering, UVs, normals and rig fitting.

Using only the first 16 head components with weights in [-1,1], the neutral float32 mesh and 16 signed int16 modes cost 1,628,817 bytes gzip level 6. Each identity adds 64 raw bytes. Against the same neutral and separate gzipped int16 displacement meshes, shared data first won at **17 heads** in seed order. At 32 it used 1,630,865 vs 3,044,994 bytes. Maximum position error was below 0.00045 mm against GNM with the same restricted weights. This measures quantization, not how well 16 modes represent full diversity. It excludes animation, texture and topology costs. No saving over the existing resident generator has been established.

## Compiler handoff

- GNM has 17,821 vertices and 35,324 triangles before UV splits. Our [resident manifest](../../../src/residents/residents.json) has 4,364 head vertices and 8,540 head triangles. Replacing the head directly adds 26,784 triangles per actor. Compare reduction to the current head budget before considering crowds.
- GNM places the eyes toward +Z, Y up, with 61.7 mm between eye joints. Rotate 180° around Y for the [resident coordinate system](../../../tools/residents/bake.py). Use metres and register eye centers, jaw and a fixed neck ring. The neutral bounds include neck geometry. Remove overlaps and blend seam normals and skin weights. Map neck/head motion once, preserve eye pivots and avoid double-transforming the existing skeleton. The separate [protagonist sculpt](../../../src/face.ts) uses millimetres internally.
- Reproject six mesh components to compatible UVs. Our [resident atlas](../../../src/residents/README.md) expects MakeHuman placement. Test lids, mouth interiors, teeth, tongue, hair and collars before choosing a texture strategy. Keep named characters pinned to asset versions.
- GEN_26 should compare one baked neutral and a few expression deltas with a shared bank. Require a rights manifest, reduced topology, pose tests and clean fallback. No perceptual realism, lip-sync, physical-device frame time or mobile memory claims until later gates.
