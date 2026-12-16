# CORE_08 • Run on portal stairs

Owner iris • Branch `agent/core_08-iris` • Base 5b7d496 • 2026-12-16

## Change

Before this change, a sprint on any of the three portal flights was capped at 1.28 m/s horizontally, against 0.78 m/s walking and 6.4 m/s on flat ground. ENV_23 chose that value, so holding Shift on the stairs still looked like walking. The change has two parts:

- **`src/traversal.ts`:** exports `stairSpeed = {walk: .78, run: 2.2}`. The flight cruise uses `stairSpeed.run` when sprinting. Everything else is unchanged: the braking zone before the first riser, acceleration, collisions, floor selection and camera clearance. The run climbs 1.44 m/s vertically, so a full flight of 6.8 m takes about 4.7 s, compared with 13.3 s walking.
- **`src/protagonist.ts`:** a smoothed `striding` factor rises from 0 at 1 m/s to 1 at 1.8 m/s, with a time constant of 1/12 s, while on a flight.
  - It blends the existing one-tread-per-step foot trajectory into a two-tread stride. The support foot stays on tread centre n·k + ½, and the swing foot travels from one support centre to the next with 7 cm more nosing clearance.
  - The arm swing follows the stride and widens. The elbows bend to 1.5 rad, the lean increases by 0.11 rad up the slope, and the hips drop 2.5 cm.
  - At `striding = 0` the formulas are identical to ENV_23. The walk is unchanged, and the motion capture below shows the same 8.50 mm peak frame rise.

The run uses the same `sprint` input from Shift and the outer joystick ring, so touch needs no change. Partial stick input still scales the speed as before.

## Acceptance

**Run up and down a full flight at 30 and 60 Hz with continuous height, camera and hips, soles on or above the treads and alternating contacts.** These are `tests/portalStairs.test.mjs` "continuous stair run" at 30/60 Hz × up/down, after the 2.6 s window starts:

- Feet, hips and camera rise at the constant 1.438 m/s (±3 mm/s) on every frame.
- Every sole is at or above its tread in every frame, and at least one shoe is planted each frame.
- Both feet are planted at least half a second each, and the cadence is 4.0 ±15 % steps/s, two treads per stride. The walk is 2.85 steps/s and the old capped sprint was 4.7.
- The character comes to rest within 0.6 s after release.

The same test at walking speed still passes with its original 0.51 m/s rate. The existing round trips sprint through all three portals to the gallery and roof and back, at 15/14/17 bays and 30/60 Hz. They still pass with no drop, no buried camera and correct floors.

**Recheck walking, the stair entry and exit, stopping on a flight and both renderers against the ENV_23 views.**

- **New test, "Shift runs every flight of all three portals…":** for Flores, Municipal and San Agustín, both walking and running, the player starts in the arcade, climbs the lower flight to the gallery floor and comes back down to the arcade.
  - The player never leaves the ground.
  - Each frame's height change stays within the flight rate, including the entry from a 6.4 m/s flat sprint and the exit.
  - Mid-flight speed is 2.20 or 0.78 m/s (±0.01).
  - Flat cruise is still 6.4 or 1.9 m/s.
- **Motion capture:** [motion.mjs](motion.mjs) reuses the ENV_23 Municipal route, deterministic frame clock, sunrise preset and 1280×720 view on the production build. It samples 48 frames at 60 Hz from 1.2 m onto the flight, and records the start and end depth with each run.

| Run | WebGPU speed / peak rise per frame | WebGL 2 speed / peak rise per frame | Largest change of rise between frames |
| --- | --- | --- | --- |
| walk up | 0.78 m/s / 8.50 mm | 0.78 m/s / 8.50 mm | < 1e-8 mm |
| run up | 2.20 m/s / 23.97 mm | 2.20 m/s / 23.97 mm | < 1e-8 mm |
| run down | 2.20 m/s / 23.97 mm | 2.20 m/s / 23.97 mm | < 1e-8 mm |
| walk down (every 3rd frame, same depths) | 0.78 m/s / 8.50 mm per frame | same | < 1e-8 mm |

The rise is a constant incline with no per-riser kick. The walk-up figure equals the ENV_23 final value of 8.50 mm. Both renderers report zero page or console errors.

Contact sheets, 16 frames each, every 3rd frame, cropped to 640×640 around the character:

- [webgpu-run-up](webgpu-run-up.jpg) and [webgl2-run-up](webgl2-run-up.jpg) show the longer two-tread strides, alternating legs, a stronger forward lean and the run arm swing.
- [webgpu-walk-up](webgpu-walk-up.jpg) and [webgl2-walk-up](webgl2-walk-up.jpg) show the unchanged walk over the same depths as ENV_23.
- [webgpu-run-down](webgpu-run-down.jpg), [webgpu-walk-down](webgpu-walk-down.jpg) and the matching `webgl2-` sheets show the descents.

In the last frames of both descents, a dark horizontal band appears behind the head: the slab edge at the foot of the stairwell coming into view. It appears in the walking descent at the same depths too, so it predates this change.

## Checks

| Command | Result |
| --- | --- |
| `node --test tests/portalStairs.test.mjs` | 21/21 pass |
| `npm test` (typecheck, build, all tests) | 223/223 pass |
| `python3 tasks/check.py`, `python3 tests/test_dispatch.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope CORE_08`, before and after the commit | in scope |

Mutation check: each change was applied alone, and the sources were then restored byte-for-byte.

| Mutation | Result |
| --- | --- |
| Force `striding = 0` (single-tread run) | the cadence and contact tests fail (4 tests) |
| Restore the 1.28 m/s sprint cap | the speed and rate tests fail (5 tests) |

## Limits

- **Headless only:** all results are headless Chrome with SwiftShader on one machine. No physical device or human play review was done.
- **Tread shimmer:** ENV_23 slowed the climb partly to reduce the speed of the passing tread bands. At 2.2 m/s the bands pass about 2.8× faster than walking. The contact sheets show no new artefact, but it should be watched in a live review.
- **Animation:** the stair run is a blend inside the existing stair foot solver. Sideways placement, landings and the knee review on all terrain remain with ANIM_06. Running across the top and bottom landings uses the flat gait.
- **Jumping:** a jump on a flight behaves as before, since jump physics are unchanged.
