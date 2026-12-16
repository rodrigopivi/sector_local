# ENV_23 • Portal stairs and seating

[Previous walk](before/walk.png) · [Revised walk](final/walk.png) · [WebGL2 frame](gl/step6.jpg)

[Portal de Flores](gallery/Flores.jpg) · [Portal de San Agustín](gallery/San%20Agustín.jpg) · [Portal de la Municipalidad](gallery/Municipal.jpg)

## Review

In the old ascent the backpack and head kicked up at each riser while the pale caps formed alternating bright and dark bands. The new stairs use one stone profile per flight with a bevel at each edge. The tread edges are softer in the distance. The new root follows an incline through the tread centres while the legs alternate support according to distance up the flight. Flat walk and sprint speeds remain unchanged. A full walk on stairs uses 0.78 m/s horizontally and Shift uses 1.28 m/s. The slower climb also reduces the speed of the passing bands.

The upper iron and timber seats formerly had a Municipal-only condition. All three now have both rows and matching colliders. The inner seat at the stair bay is omitted in each gallery. The centre aisle and doorway stay open. The pots remain a Municipal detail. These are game furnishing choices, without new survey evidence.

## Verification

Run the production build at 68e39b2 and use the current script with `RUN=before node tasks/evidence/ENV_23/motion.mjs`. Repeat on the new build with RUN=final and GL=1 RUN=gl. Then run `node tasks/evidence/ENV_23/compare.mjs`. The Municipal climb uses identical controls, starting view, sunrise, High and 1280 × 720. We sample 48 steps of the simulation at 60 Hz, starting 1.2 m into the flight. The 30 Hz preview loops after 0.8 seconds. Positions differ as the new speed takes effect.

| Measurement | Previous WebGPU | Updated WebGPU | Updated WebGL2 |
| --- | ---: | ---: | ---: |
| Largest single-frame rise in mm | 178.95 | 8.50 | 8.50 |
| Mean absolute change below shoes | 26.65 | 5.18 | 5.13 |
| Peak frame-pair mean change | 32.70 | 5.40 | 5.35 |

The contrast metric uses green channel differences on a 0–255 scale in the central 320 × 140 patch below the shoes. It includes intentional movement and does not isolate GPU flicker. Test views cover one browser route. For gallery views run `node tasks/evidence/ENV_23/gallery.mjs`. A local Vite test fixture starts each character near the first landing and walks to the balcony.

The portal tests cover both directions, knee-driven contact at 30 and 60 Hz, stops, camera speed, stair and roof guards, alternate bay counts, and collision with each bench row. Mesh rays check seating and aisle clearance. Fine contact while turning sideways, jumps and Cathedral steps still warrant ANIM_06.

Main JS grew from 977.34 to 978.85 kB (294.44 to 295.26 kB gzip). Run `FRAME_DIR=qa-output/ENV_23/timing node tasks/evidence/CORE_03/measure.mjs`. Standard moving callbacks were 6.4 ms WebGPU, 5.7 ms WebGL2 and 6.7 ms emulated touch compared with 6.6, 5.7 and 6.1 ms in ENV_22. Draws stayed at 412, 412 and 355. These headless measurements include normal run variability. Physical devices remain unmeasured.
