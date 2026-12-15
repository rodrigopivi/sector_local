# Third-person traversal • 15 December 2026

[Spawn](back.png) · [Sprint](run.png) · [Jump](jump.png) · [Touch](touch-walk.png) · [Door](door.png) · [Turn](crossing.png) · [Organ](organ.png)

Use npm run build and node tasks/evidence/CORE_07/route.mjs. The production route starts with ?play&walkAudit and controls the browser animation clock. It orbits 360 degrees in four drags at the south spawn, walks and sprints, jumps, passes the east side of the chain, climbs the central Cathedral steps and turns left toward the organ. The actor stays visible between the open door leaves as the camera follows through the threshold. The mouse can orbit while the protagonist stands still. On the second visit to Caminar the same model is reset. Run WALK_DIR=qa-output/CORE_07/screens node --test tests/traversal.test.mjs tests/follow.test.mjs for input, re-entry, narrow-space, gait and perimeter checks.

Compared with the [previous desktop](../CORE_03/desktop-walk.png) and [touch views](../CORE_03/touch-walk.png), the same spawn and sunrise now show a full body and a longer stretch of paving. The camera intentionally moves back from eye level. The backpack reads clearly against the stone and the rust jacket is visible in the darker nave. The face and joint folds are stylized. The original procedural mesh uses no external character assets. The body faces actual displacement, with a 1.9 m/s walk and the existing 6.4 m/s sprint. Leg animation uses the distance traveled and a two-segment knee solve. Individual feet do not conform to every stair. The camera tests expanded static footprints and rises in tight spaces. These proxies can overestimate the height of pews and other low obstacles. No full scene ray tracing or automatic camera steering is used.

## Cost

Run FRAME_DIR=qa-output/CORE_07/final node tasks/evidence/CORE_03/measure.mjs after building. The same headless harness measures 30 intervals after warmup. Compared with CORE_03 the new avatar uses 13 rigid segment draws, plus shadow passes when moving. These short CPU callback timings cannot establish physical-device frame rates.

| Mode | Moving callback median before → after | Moving draws before → after |
| --- | --- | --- |
| [WebGPU High](WebGPU.json) | 5.9 → 6.3 ms | 346 → 398 |
| [WebGL 2 High](WebGL2.json) | 5.1 → 5.5 ms | 346 → 398 |
| [Touch emulation Low](Touch.json) | 5.6 → 6.3 ms | 290 → 345 |

[Cold load](startup.json) measured 14,881,535 bytes through guided control across four configurations using STARTUP_DIST=dist node tools/startup-budget.mjs. This run preceded adding the direct play URL. It excludes the cost of constructing the character on entry. The final route and timing used the direct-entry capable bundle.
