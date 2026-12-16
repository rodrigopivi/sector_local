# ANIM_03 • Turning under load

From the production build at 374df39 run `RUN=before node tasks/evidence/ANIM_03/turns.mjs` with this script available. Repeat on the updated build without RUN. The script uses the sunrise play camera at 1280 × 720, High, Chrome WebGPU, seeded randomness and 60 Hz steps. Each APNG holds ten 20 Hz samples from a 290 × 390 crop. Front and rear refer to the initial facing. Mid frames show 100 ms for walking and 200 ms for sprinting.

| Approach | Original | Updated |
| --- | --- | --- |
| Walk left from rear | [baseline](before/pivot-rear.png) | [pivot](after/pivot-rear.png) |
| Walk right from front | [baseline](before/pivot-front.png) | [pivot](after/pivot-front.png) |
| Reverse sprint from rear | [baseline](before/reverse-rear.png) | [pivot](after/reverse-rear.png) |
| Reverse sprint from front | [baseline](before/reverse-front.png) | [pivot](after/reverse-front.png) |

The walk now compresses slightly at the knees. From behind, the pack banks into the turn while the pelvis trails. From the front, the glasses and sternum lead the trailing shoe. At the sprint braking point the original shoulders still face the old direction. The new stance is lower and already side-on, with the arms clearing the torso. The shoes can still swivel on the paving because contact follows gait phase without a world-space pivot anchor. No terrain correction here.

All four end positions agree within 1e-12 m. The turn and follow tests cover signed half-turns, free orbit, wall slides, reset and reduced motion. The latter keeps yaw and scales turn accents to 22%.

Run `FRAME_DIR=qa-output/ANIM_03/timing node tasks/evidence/CORE_03/measure.mjs` after building. Main JS grew from 969.37 to 970.27 kB (290.80 to 291.23 kB gzip), no new runtime assets. Moving median callback times on the standard headless route were 6.4 ms WebGPU, 5.7 ms WebGL2 and 6.0 ms emulated touch against 6.5, 5.7 and 6.6 ms in ANIM_02. Draw counts stayed 404, 404 and 351. Timing differences are within run variability. These are browser callbacks, not physical GPU or phone measurements.
