# ART_14 — Generate realistic residents

Milestone: A3
Depends on: ART_13
Priority: required
Owner: iris
Writes: src/main.ts, tools/capture.mjs, src/pedestrians.ts, src/residentLooks.ts, src/residents, tools/residents, tests/pedestrians.test.mjs, tests/residents.test.mjs, tasks/evidence/ART_14
Blocked by: none

## Outcome

Replace the stylized ART_13 residents with realistic, varied people. The user rejected the current residents as cartoonish, robotic and too alike. Supply at least 30 distinct photographic faces of fictional adults and older residents. Generate them locally from FLUX.1-schnell (Apache-2.0 outputs), following the ART_09 precedent of generated fictional faces. Build bodies from the MakeHuman CC0 base mesh and its sex, age, weight, muscle, height and proportion targets. Include heavier, slimmer, taller, shorter, younger and older people. Dress them in believable everyday Arequipa clothing with varied fit, layers, colours and footwear. Add realistic hair. A seeded generator combines these traits so that no two nearby residents look alike. Keep every ART_10 movement, avoidance, evacuation, seating and guided-tour behaviour, including tour stillness. Keep the WebGL 2 fallback, reduced motion and the startup budget under 30 MB. Record each asset's source, licence and generation settings.

## Acceptance

- [x] Show at least 30 distinct faces and a contact sheet of generated residents covering sex, age, build and height. Compare close and play-distance views with ART_13 on both renderers, walking and seated.
- [x] Record draw calls, triangles, bytes, startup transfer and frame cost on Low, High and touch. Confirm tour stillness, pedestrian behaviour and all existing tests.

## Evidence and handoff

17 December 2026 • Iris abbd3f4, integrated ff9b0d9. [Lineups, matched views and integration checks](../evidence/ART_14/README.md). 31 residents with 40 synthetic portraits aged 17–82. The local generator used Z-Image-Turbo because FLUX was unavailable. MakeHuman bodies, clothes and hair. Iris measured 15–17 extra draws and unchanged headless frame pacing. Corrected streaming, early shadows, capture readiness and pew targeting. Production build and serial suite passed 293/293, including 17 pedestrian checks. Worst conservative startup 19.16 MB. Delayed texture and missing body checks passed. Scope and board clean. Fixed expressions, stiff hands, hair occlusion and physical phone performance remain open.
