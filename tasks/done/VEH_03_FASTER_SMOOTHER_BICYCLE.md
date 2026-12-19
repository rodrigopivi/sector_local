# VEH_03 — Faster bicycle and a smooth sprint

Milestone: A3
Depends on: VEH_02
Priority: required
Owner: iris
Writes: src/vehicles/bicycle.ts, src/riding.ts, tests/bicycle.test.mjs, tests/riding.test.mjs, tests/riding.integration.test.mjs, tasks/evidence/VEH_03
Blocked by: none

## Outcome

From the owner's second play test:

**"Bike should be faster."** The bicycle cruised at 4.8 m/s and sprinted at 7.2 m/s, below the walker's run (6.4) and sprint (8). It should clearly outpace running:
- cruise 8 m/s (29 km/h) and sprint 11 m/s (40 km/h);
- quicker acceleration, stronger brakes;
- a taller gear, so cadence stays natural.

**W + Shift is jumpy.** Pedalling counted only while the pedal force was above zero. Near the target speed the force switched off and on, so the standing flag and the cranks flickered: the rider kept rising and sitting, and the legs stopped and started. Instead:
- the legs keep turning while W is held;
- Shift stands the rider up only while getting up to speed, with hysteresis, then they sit and spin;
- the standing motion eases in and out without snapping.

## Acceptance

- [x] On paving the bicycle cruises at 8 m/s and sprints at 11 m/s, and reaches cruise within 4 s.
- [x] Holding W + Shift never flickers the standing flag or the cadence: each changes at most once per acceleration.
- [x] Feet stay on the pedals, nothing clips, and reduced motion stays calm.

## Evidence and handoff

Done by Iris on 2026-12-19; merged in f4870d3. See `tasks/evidence/VEH_03/README.md`.

- **Pace:** cruise 8 m/s and sprint 11 m/s on paving; 6.8 and 9.35 m/s on cobbles.
- **Smoothness:** the rider stands once and sits once on a held sprint, and the cadence never flickers. The standing pelvis holds one height. Pelvis motion fell from 10.8 to 0.2 mm a frame typical, and its height range from 14.4 to 0.4 cm.
- **In-game, headless, both renderers:**
  - 8 m/s at 2.7 s;
  - 37 km/h on the north walk, after which the plaza runs out;
  - standing and cadence each changed twice;
  - no page errors.
- **Suite:** 527/529. The two keyboard-ride integration tests needed a new swerve for the new pace, and passed after the update.

Next: QA_21 resumes, and its rides are rerun at the new speeds. The device check is with the owner.
