# VEH_03 — Faster bicycle and a smooth sprint: evidence

From the owner's second play test, which reported:
- with W + Shift held, the body was jumpy and the pelvis moved too much;
- the bicycle felt no faster than running.

## Speed

The walker runs at 6.4 m/s and sprints at 8. The bicycle used to cruise at 4.8 and sprint at 7.2, below the run.

| | Before | Now |
| --- | --- | --- |
| Cruise on paving | 4.8 m/s (17 km/h) | 8 m/s (29 km/h), reached in about 4 s |
| Sprint on paving | 7.2 m/s (26 km/h) | 11 m/s (40 km/h) |
| On cobbles (× 0.85) | 4.1 / 6.1 m/s | 6.8 / 9.35 m/s |
| Brakes | 4 m/s² | 6 m/s² |
| Gear | 44/17 | 52/14: about 60 rpm at cruise and 83 rpm sprinting |

These are game speeds rather than a commuter's. Peak power and tyre force were raised to match (1100/2000 W, 260/380 N).

## Why W + Shift was jumpy

Three causes, each fixed in `src/vehicles/bicycle.ts` or `src/riding.ts`:

1. **The standing flag flickered.** It was true only while the pedal force was above zero. At the target speed the force switched off and on, so the rider kept rising and sitting, and the cranks stopped and started.
   - Now the rider stands only while getting up to sprint speed. Hysteresis stands them below the target − 1.5 m/s and sits them above the target − 0.6 m/s.
   - The legs keep turning whenever W is held.
2. **The standing pelvis followed the lower pedal.** It bobbed every stroke, through about 14 cm.
   - Now it stays at one height: the lowest the whole pedal circle allows, so the legs still reach the bottom of the stroke. The knees take up the rest.
3. **Too much rocking.** Every amplitude was reduced:
   - bike rock under a standing rider 0.07 → 0.045 rad;
   - pelvis drift 2.5 → 1.5 cm;
   - seated pelvis roll 0.045 → 0.03, now scaled by effort;
   - stand in/out 0.25 → 0.5 s.

   Effort now means work rather than cadence: most of it comes from speeding up, little from holding a speed. The surface ripple reaches the pelvis through a low-pass filter.

### Pelvis motion holding W for 2 s, then W + Shift, on cobbles (`jitter.mjs`, physics and pose in Node)

| | Typical move per frame | Largest move per frame | Height range after the first 2.5 s | Stand changes |
| --- | --- | --- | --- | --- |
| Before (main) | 10.8 mm | 18.4 mm | 14.4 cm | 1 (stays standing) |
| Now | 0.2 mm | 10.8 mm (easing in/out of the saddle) | 0.4 cm | 2 (stands, then sits at speed) |

## In the game (`sprint.mjs`, headless Chrome, SwiftShader, both renderers)

The ride:
1. Mount the bicycle in the main plaza (`go('bici')`).
2. Pedal off with W, swerving onto the north walk.
3. Hold Shift on the straight, then brake.

Results (`sprint.txt`, traces in `gpu|gl-trace.csv`):
- **Speed:** 5 m/s at 1.8 s and 8 m/s at 2.7 s, with a top of 10.3 m/s (37 km/h) before the plaza runs out.
- **Standing and cadence:** standing changed exactly twice (up on Shift, down at speed); cadence started once and stopped once (on release).
- **Errors:** no page errors on either renderer.

The ride ends against the kerb at the plaza's west edge while braking from about 6 m/s.

Stills: `gpu|gl-1-standing.jpg` (out of the saddle as Shift goes down), `gpu|gl-2-seated-sprint.jpg` (seated at 37 km/h on the cobbles).

Nothing here was run on a device.

## Tests

New tests:
- `tests/bicycle.test.mjs`: a holding sprint stands once and sits once, and cadence never flickers. Cruise is reached within 4 s, with the new targets.
- `tests/riding.test.mjs`:
  - the sprint stands, then sits at speed;
  - the pelvis moves under 1.2 cm a frame throughout;
  - steady pelvis roll is under 1.5 cm, and pulling away rocks more than cruising.

Adjusted tests:
- **Turn radius:** checked at the new speeds.
- **Cobble pace:** the new band.
- **Parked bicycles:** the "ridden 2 m from its spot" test adds a walking-pace plan and keeps the farthest point reached. At full pace the steered bicycle circles back.
- **`riding.integration.test.mjs`:** the scripted swerve is shorter on the left and longer on the right. The cruise band is now 7–8.4 m/s.

Full serial suite after the build:
- 527/529;
- the two failures were the keyboard ride in `riding.integration.test.mjs`, which ran into the plaza steps at the new pace;
- after the swerve was updated, those tests and the unit tests passed alone (all in `npm-test-serial.txt`).
