# QA_12 · Integration review

14 December 2026 · Iris commit 96e9a16 merged as 0bea662. The game bundle hashes matched the original diagnostic run at 30b1e5c. The diagnostic and its tests were unchanged between the two Iris commits.

The eight focused tests and all 50 game tests passed. The output of `node tools/webgl-drift.mjs archive` matched [the archived report](../archive.json) byte for byte. The original FX_05 comparisons remain unchanged.

## Strict replay

The [default run](report.json) of `node tools/webgl-drift.mjs` returned **exit 1**. Three launches produced 90 frames across two renderers. All WebGL 2 samples agreed within each pose. On WebGPU the first rainy Pileta frame in launch one differed at pixel (627, 241). The [first frame](wet-Pileta-ea0c6f3210ed.png) had RGB (10, 32, 52). The [other eight frames](wet-Pileta-67556ebc4b0a.png) had RGB (9, 31, 51) and matched Iris’s original default hash. There were no page errors. All six pages produced the same leaf texture A. This transient is separate from the WebGL 2 foliage finding. Its cause is unknown. Recheck it with QA_09 during QA_03.

QA_12 delivers a diagnostic. A strict failure records an observation and remains a failure. No runtime change, tolerance adjustment or replacement of the earlier frames was made.

## Count review

The original [experiments](../experiments.json) contain 143 WebGL 2 pages, 140 with recorded leaf hashes. Of the 140, six used software canvas rendering. The pooled clock groups include changes to other settings. The clock table in the main report now distinguishes these groups. Comparing all four channels of the A and B leaf PNGs shows 295 different texels. The RGB-only comparison reports 263. Another 32 differ only in alpha.

## Reproduction under FX_05 timing

```sh
DRIFT_CLOCK=raf DRIFT_RENDERERS='WebGL 2' DRIFT_POSES='dry-Catedral,wet-Pileta' DRIFT_DIR=qa-output/QA_12/merged/raf node tools/webgl-drift.mjs
```

The [focused replay](raf.json) returned **exit 1**, reproducing the reported issue. Leaf hashes followed B, A, B in three fresh launches. The dry Cathedral differed by 1,789 pixels with a maximum channel difference of 103. The rainy fountain differed by 494 pixels with a maximum of 23. All three samples within each page agreed for each pose. There were no page errors. These findings support the link to the leaf texture. Chrome’s internal rasterization mechanism remains unverified.
