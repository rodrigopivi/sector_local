# ANIM_01 • Acceleration and braking

[Start](start.png) · [Sprint](run.png) · [Braking](brake.png) · [Stopped](fountain.png)

Compare the [previous sprint](../ART_07/run.png) and [fountain](../INPUT_01/fountain.png) with the same 1280 × 720 sunrise follow rig on WebGPU High. The same timed inputs now advance less during startup. At 100 ms the first step has moved 7 cm instead of 19 cm. The torso inclines as speed builds and straightens over the last step. The feet still blend toward a fixed idle pose and rapid turns can pivot during a stride. Gait blending and turning remain ANIM_02–03. These captures document poses and route context. Motion timing comes from the simulation.

## Measurements

Run node tasks/evidence/ANIM_01/metrics.mjs to reproduce [motion.jsonl](motion.jsonl). Each stage lasts one second on open paving, with forward defined as decreasing world Z. Full input models keys or a fully deflected stick. Half input is a synthetic analog vector, including a partial sprint request for testing the solver independently of the pad threshold.

| Input at both 30 and 60 Hz | Walk distance | Walk → sprint distance | Forward travel before reversing | Release distance | Time to rest |
| --- | --- | --- | --- | --- | --- |
| Half | 0.918 m | 3.059 m | 0.16 m | 0.16 m | 0.10 s |
| Full | 1.771 m | 5.838 m | 0.64 m | 0.64 m | 0.20 s |

The chosen walk and sprint acceleration rates are 14 and 18 m/s². Braking uses 32 m/s². Top speeds remain 1.9 and 6.4 m/s. Wall contact removes inward speed while preserving sliding. A forced input clear drops horizontal velocity immediately and leaves gravity intact.

Run npm run build and node tasks/evidence/ANIM_01/route.mjs. The old fixed-time input reached the organ at Z −84.418 m, just outside the original −85 ± 0.5 m target. An extra 100 ms on the straight Cathedral approach reached Z −85.058 m with the original acceptance tolerance. The route checks both exploration messages. Run node --test tests/traversal.test.mjs tests/input.test.mjs tests/follow.test.mjs for multi-rate travel, steps, barriers, desktop and emulated touch controls, pause and focus loss. Waypoint probes now slow before a target, and barrier reversal and sliding tests allow for acceleration.

## Cost

Entry JS grew from 966.77 to 967.22 kB (289.33 to 289.63 kB gzip). No new assets. FRAME_DIR=qa-output/ANIM_01/timing node tasks/evidence/CORE_03/measure.mjs samples 30 moving intervals after warmup. Compare with [INPUT_01](../INPUT_01/README.md). Headless callback times fluctuate and do not establish physical phone or GPU performance.

| Mode | Moving callback median before → after | Unchanged draws |
| --- | --- | --- |
| [WebGPU](WebGPU.json) | 6.4 → 6.3 ms | 404 |
| [WebGL 2](WebGL2.json) | 5.7 → 6.3 ms | 404 |
| [Emulated touch](Touch.json) | 6.6 → 6.2 ms | 351 |
