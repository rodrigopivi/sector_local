# ANIM_02 • Walk, jog and sprint

[Side sequence](stride.png) · [Walking](side-10.png) · [Transition](side-24.png) · [Sprinting](side-33.png) · [Stopping](side-40.png) · [Curb limitation](curb.png)

## Motion review

The [previous sprint](../ANIM_01/run.png) and [updated sprint](run.png) use the same sunrise path, WebGPU High, 1280 × 720. The route reaches the same fountain and organ positions as ANIM_01. The side sequence uses the same camera and a rightward run to expose elbow bend, support and recovery. The walk keeps the shoulders relaxed. During the sprint the knee lifts higher and the elbow folds while the torso leans forward. The leading ankle holds position through support. The feet take separate settling steps on release. Abrupt turns still pivot the body. Jump poses remain simple.

The first side run held D for two seconds. The leading shoe overlapped the garden curb on frame 40 while the capsule stayed outside the bed. The attached clip releases D at 1.75 seconds to isolate flat ground. The earlier frame is retained separately for ANIM_06. This solver cannot yet place feet on different stair heights.

## Capture evaluation and provenance

No animation files were bundled with the project. Two [CMU Graphics Lab](https://mocap.cs.cmu.edu/) recordings, [walk 02_01](http://mocap.cs.cmu.edu/subjects/02/02_01.amc) and [run/jog 02_03](http://mocap.cs.cmu.edu/subjects/02/02_03.amc), were evaluated locally. The database was created with NSF EIA-0196217 funding. Its terms permit incorporation in products and prohibit direct resale of the motion data. No raw recordings are distributed here. To reproduce, save the two files as walk.amc and jog.amc under qa-output/ANIM_02 and run python3 tasks/evidence/ANIM_02/reference.py. It checks the hashes and samples one right-side cycle at eight phases, starting at zero-based frames 64 and 8 respectively.

The two sample cycles span 136 and 88 capture frames. Their sampled right knee flexion peaks at 69° and 103°. The jog uses more elbow flex and quicker arm recovery than the walk. The rig uses centered upper-arm cues and adjusted elbow flexion from those cycles, mirrored a half-cycle apart. The sprint extrapolates the jog. No raw joint hierarchy, recorded root translation or online loader is needed. The procedural lower body retains the existing bone lengths, knee solver and collision response. Gait phase advances with distance, so it also works without the source files.

## Flat-ground measurements

Run node tasks/evidence/ANIM_02/contact.mjs on the ANIM_01 rig and the updated rig. [Before](before.txt) and [after](after.txt) use five seconds per speed, excluding the first second. Consecutive samples count when the sole center is within 2 mm of the ground in both frames. The ramp oscillates between walk and sprint once per second. The table shows mean world-space travel in millimetres per qualifying frame pair. Counts vary with stance duration. The metric includes parts of toe-off and touchdown and excludes turns, stairs, jumps and the final settling steps.

| Speed in m/s | 30 Hz before → after | 60 Hz before → after |
| --- | --- | --- |
| 0.8 | 10.999 → 0.318 | 5.668 → 0.217 |
| 1.9 | 0 → 0 | 0.051 → 0.033 |
| 3.6 | 0.002 → 0.080 | 0.005 → 0.086 |
| 6.4 | 3.203 → 0.192 | 2.241 → 0.125 |
| Ramp | 14.119 → 0.290 | 8.754 → 0.141 |

The steady jog regressed slightly while remaining under 0.1 mm on average. The largest new individual near-ground sample was 9.384 mm during slow walking at 60 Hz. The regression tests also check that holding sprint into the fountain chain settles the feet and that a standing jump returns both soles to the ground.

Run npm run build, then node tasks/evidence/ANIM_02/route.mjs and node tasks/evidence/ANIM_02/side.mjs. The latter records a native 364 × 380 crop at 20 Hz from 60 Hz simulation. Outputs stay under qa-output/ANIM_02. The APNG is review evidence only.

## Cost

Entry JS grew from 967.22 to 969.37 kB (289.63 to 290.80 kB gzip). The game requests no animation files. FRAME_DIR=qa-output/ANIM_02/timing node tasks/evidence/CORE_03/measure.mjs samples 30 moving intervals after warmup. Compare with [ANIM_01](../ANIM_01/README.md). These short headless callback runs include browser noise and cannot establish physical phone or GPU cost.

| Mode | Moving median before → after | Unchanged draws |
| --- | --- | --- |
| [WebGPU](WebGPU.json) | 6.3 → 6.5 ms | 404 |
| [WebGL 2](WebGL2.json) | 6.3 → 5.7 ms | 404 |
| [Emulated touch](Touch.json) | 6.2 → 6.6 ms | 351 |
