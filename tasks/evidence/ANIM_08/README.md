# ANIM_08 • Walking without a double dip

[Original walking cycle](before/walk.png) · [Updated walking cycle](after/walk.png)

The original heel strike and toe-off each stretched a leg to its limit, pulling the entire upper body down twice. In the matched rear view the top of the hair and backpack now follow a shallow arc while the supporting shoe stays on the pavement. The walking pose sits slightly lower. The knees retain some bend as the weight moves between shoes. The camera, traversal speed, cycle duration and arm swing are unchanged.

At 1.9 m/s and 60 Hz, sampling seconds 3–4 of flat walking gave these pelvis measurements.

| Metric | 31718fb | Updated |
| --- | ---: | ---: |
| Total vertical range | 48.9 mm | 18.0 mm |
| Largest frame displacement | 20.09 mm | 2.34 mm |
| Largest frame-to-frame change in displacement | 27.38 mm | 0.61 mm |
| Reduced motion range | 32.9 mm | <0.001 mm |

Run `node --test tests/gait.test.mjs` for the height, acceleration and ground-contact checks. At 3.6 and 6.4 m/s, comparing seconds 4–5 at 60 Hz with 31718fb gave a maximum absolute difference below 1e-12 for pelvis height, ankle targets, pitch and arm and elbow angles. Acceleration through walking speeds uses the new stance. This review covers level paving. Curb and stair placement remain in ANIM_06.

For each production build, run `node tasks/evidence/ANIM_08/walk.mjs` with RUN=before or RUN=after. Keep the script available on the baseline build. The seeded sunrise route uses Chrome WebGPU High at 1280 × 720, 60 Hz simulation, 30 Hz captures and identical 232 × 340 crops. The background resets when the 0.8 s preview loops.

Main JS grew from 970.27 to 970.30 kB (291.23 to 291.24 kB gzip). No new runtime assets. Running `FRAME_DIR=qa-output/ANIM_08/timing node tasks/evidence/CORE_03/measure.mjs` gave moving median callbacks of 6.2 ms WebGPU, 5.6 ms WebGL2 and 6.7 ms emulated touch versus 6.4, 5.7 and 6.0 ms previously. Draw counts stayed 404, 404 and 351. These headless samples include run-to-run variation and do not measure physical phone performance.
