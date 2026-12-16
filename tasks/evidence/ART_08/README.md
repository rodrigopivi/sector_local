# ART_08 • Continuous knee deformation

Compare [previous rear](../ART_07/detail.png) with [rear](detail.png), [previous front](../ART_07/portrait.png) with [front](portrait.png), and [previous sprint](../ART_07/run.png) with [sprint](run.png). The same 1280 × 720 sunrise shots now have a continuous silhouette below the shorts. The horizontal joint line disappears at close zoom. The tattoo follows the rotating calf in the [jump](jump.png) and stays readable on [emulated touch](touch-walk.png). Under the hem, a soft shadow helps separate cloth and skin. Skin tone is still uniform, the inner knee compresses on deep bends and the arms and clothing still move in rigid segments. No photographic reference for this specific character was supplied.

Run from the root to keep the previous route and its output intact.

```sh
npm run build
mkdir -p qa-output/ART_08
sed 's/ART_07/ART_08/g' tasks/evidence/ART_07/route.mjs > qa-output/ART_08/route.mjs
node qa-output/ART_08/route.mjs
WALK_DIR=qa-output/ART_08/screens node --test tests/traversal.test.mjs tests/follow.test.mjs
FRAME_DIR=qa-output/ART_08/timing node tasks/evidence/CORE_03/measure.mjs
```

Entry JS grew from 955.03 to 961.09 kB, or 285.27 to 286.85 kB gzip. No added downloads. Moving callback medians over the same 30 headless intervals are compared with [ART_07](../ART_07/README.md). Draw counts stayed constant. Touch emulation took 0.9 ms longer in this sample. These measurements include browser noise and cannot establish physical phone or GPU performance.

| Mode | Before → after | Draws |
| --- | --- | --- |
| [WebGPU](WebGPU.json) | 6.4 → 6.4 ms | 398 |
| [WebGL 2](WebGL2.json) | 5.7 → 5.6 ms | 398 |
| [Touch](Touch.json) | 5.5 → 6.4 ms | 345 |
