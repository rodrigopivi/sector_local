# ENV_22 • Staircases in the three portals

[Before](before/entrance.jpg) · [Entrance](final/entrance.jpg) · [First flight](final/climb.jpg) · [Landing](final/landing.jpg) · [Balcony](final/balcony.jpg) · [Second flight](final/upper.jpg) · [Roof](final/roof.jpg) · [Descent](final/descent.jpg)

## Access and review

From the plaza, take the arch immediately right of the middle arch in San Agustín, Flores or Municipalidad. The ESCALERA sign is on the left of that bay. At the shared landing turn right. The middle passage leads to GALERÍA. The far flight leads to AZOTEA. The stairs work in reverse. Layouts are gameplay estimates in the existing commercial shells, without a survey claim or change to the plaza-facing arch count.

The matched Municipal sunrise views show the former shuttered bay opened behind the original columns. The two flights each have 38 stone treads, iron supports and timber handrails. Contrast at the nosings and the green plaques make the turn visible. The camera pulls close and looks down on the narrow [rear landing](final/passage.jpg). The balcony frames the Cathedral between columns. The higher view clears the rail and shows the mountain ridges. The player cannot cross the roof parapets or enter the raised plant rooms. The stairwell is intentionally simpler than the arcade exterior. Individual soles can overlap a step on slopes pending ANIM_06.

## Checks

- Run `node --test tests/portalStairs.test.mjs`. Rays compare all 228 tread centers to the rendered surfaces. Nine traversal routes exercise the three portals with 14, 15 and 17 bays at 30 or 60 Hz, walking and sprinting, including gallery ends, jump attempts against guards, side access to the roof opening, descent and return. The initial descent put the camera inside an uphill tread. The camera now samples the continuous incline behind the player.
- Build 8b4eb9d to qa-output/ENV_22/base and run `RUN=before node tasks/evidence/ENV_22/route.mjs` with this script available. Build the current game normally and repeat with RUN=final and then GL=1 RUN=gl. The script uses movement keys and captured mouse orbit from the standard spawn. Seeded Chrome High, sunrise, 1280 × 720. The previous build stops at the same approach to the closed bay.
- Both [WebGPU](final/route.txt) and [WebGL2](gl/route.txt) reach Municipal gallery height 6.901 m, roof height 13.61 m and ground height 0.101 m on return. The [fallback balcony](gl/balcony.jpg) and [roof](gl/roof.jpg) keep the sightlines. Actual browser replay was Municipal only. The other portals use the same mesh and controller tests.

## Cost

After the captures the stair clearance callback became non-enumerable to keep collider lists serializable. The no-graphics startup test also exposed a missing null check in the sign painter. The fallback now skips that atlas if canvas is unavailable. The production entry grew from 971.94 to 977.34 kB (291.91 to 294.44 kB gzip). A 512 × 512 local canvas supplies all stair plaques without a network request.

Run `FRAME_DIR=qa-output/ENV_22/isolated node tasks/evidence/CORE_03/measure.mjs`. Timing was recorded before the no-graphics null check. The first pass overlapped other browser tests and WebGL2 reached 10.2 ms. After waiting for that separate test to exit, moving median callbacks measured 6.6 ms WebGPU, 5.7 ms WebGL2 and 6.1 ms emulated touch versus 6.5, 5.8 and 5.6 ms in ANIM_04. Draws rose from 404/404/351 to 412/412/355. These are standard headless traversal measurements, not physical phone or stair-specific timings.
