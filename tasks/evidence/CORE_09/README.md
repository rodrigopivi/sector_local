# CORE_09 • Ramp walk into run

Owner iris • Branch `agent/core_09-iris` • Base bdced59 • 2026-12-16

## Behaviour

| Pace | How | Flat ground | Portal flight |
| --- | --- | --- | --- |
| Walk | Any input, the first 2 s | 2.2 m/s (was 1.9) | 0.9 m/s (was 0.78) |
| Run | After 2 s of continuous full input, no Shift | 6.4 m/s (the previous Shift speed) | 2.2 m/s (the previous Shift speed, CORE_08) |
| Sprint | Shift or the outer joystick ring | 8.0 m/s (was 6.4) | 2.75 m/s (was 2.2) |

- The 2 s timer counts held input, not measured speed. "Full" means a deflection of 0.9 or more: any key, or a stick pushed almost to the edge. A partly pushed stick keeps walking, at its share of 2.2 m/s.
- The timer restarts when:
  - the input is released or eased below 0.9;
  - the input reverses by more than 90° from the previous frame;
  - `stop()` runs (focus loss, blur or resize, and a head-on collision that cancels all velocity).
- Steering, including turning with the camera, keeps it running. A sideways change of 90° also keeps the run.
- Shift counts toward the timer, so releasing Shift after 2 s keeps the 6.4 m/s run instead of dropping to a walk.
- The run starts exactly at 2.000 s at every frame rate. The substep is split at that instant, so positions match within 1e-7 m across 30, 60, 120 and 144 Hz.
- Walk-to-run and run-or-sprint changes use the existing accelerations: 14 m/s² walking, 18 m/s² running and sprinting, 32 m/s² braking.
- The stair braking zone now starts 1.6 m before the first riser instead of 0.85 m. It was sized for braking from 6.4 m/s. An 8 m/s sprint needs 0.88 m to reach 2.75 m/s, and without the longer zone it entered the flight with a 45 mm single-frame rise.
- `createTraversal` also exposes `pace` (`walk`, `run` or `sprint`) and `held` (seconds) for tests and future HUD use.

Changes: `src/traversal.ts`, plus expectations in `tests/traversal.test.mjs` and `tests/portalStairs.test.mjs`. No animation module changed:

- `gait.ts` still blends toward jog above 1.9 m/s, so the 2.2 m/s walk carries about 8 % jog blend.
- The run looks exactly like the old Shift run.
- The sprint uses the same run pose with a faster cadence.
- `protagonist.ts` uses one tread per step at 0.9 m/s and two per stride at 2.2 and 2.75 m/s.

## Acceptance

**Verify walk, automatic run after 2 s and sprint speeds on flat ground and stairs at 30, 60, 120 and 144 Hz with keyboard and analog input.**

- **`tests/traversal.test.mjs`, "full input walks for two seconds, then runs; Shift sprints faster":**
  - The test walks exactly 2 s and checks the walk distance in closed form. The pace changes from `walk` to `run` between the 2.0 s and 2.17 s samples. The 5 s distance matches the closed form, and all four frame rates agree within 1e-7.
  - From rest, Shift reaches 8 m/s. Releasing Shift after 2 s keeps the 6.4 m/s run, including the braking from 8 to 6.4.
- **"keyboard and analog travel agree…":** at inputs 0.25, 0.5 and 1, across 30, 60, 120 and 144 Hz, the 2.2 m/s walk and 8 m/s sprint match the closed-form acceleration, reversal and braking distances.
- **`tests/portalStairs.test.mjs`, "continuous stair walk / run / sprint" (30/60 Hz × up/down, 12 cases):**
  - Feet, hips and camera rise at a constant rate.
  - Soles stay at or above the treads.
  - Both feet carry weight, and the step count is within ±1.5 of the expected cadence (one tread per step walking, two per stride running and sprinting).
  - The walk uses a 0.85 stick and stays a walk. The run comes from the timer alone.
- **"walk, automatic run and sprint on the lower flight of all three portals":**
  - Speeds are 0.765, 0.9→2.2 and 2.75 m/s. Every steady frame matches `stairSpeed[pace]`.
  - A full-input climb walks first and then runs.
  - The height change per frame stays within the flight rate, including the entry from an 8 m/s flat sprint.
- **Production motion capture, [motion.mjs](motion.mjs):** deterministic 60 Hz clock, 1280×720. These are quarter-second mean speeds in m/s, identical on WebGPU and WebGL 2 ([webgpu-pace.json](webgpu-pace.json), [webgl2-pace.json](webgl2-pace.json)):
  - **Flat, W only:** 1.51, then 2.2 seven times, then 4.44 (the change at 2 s), then 6.4 nine times.
  - **Flat, Shift+W after turning:** 2.25, 6.64, then 8.0 six times.
  - **Municipal stairs, W only, from 0.75 m before the first riser:** 1.05, 1.07, then 0.9 six times, then 2.01 (the change), then 2.2 ten times.

[webgpu-sheet.jpg](webgpu-sheet.jpg) and [webgl2-sheet.jpg](webgl2-sheet.jpg) show the walk at 1.0 and 1.9 s, the run at 3.5 s, the sprint, then the stair walk at 1.5 s and the stair run at 4 s. Both renderers report zero page or console errors.

**Check timer resets, walls, reversal, jumps, collisions and both renderers with no regressions.**

- **"releasing, easing off, reversing, stopping or hitting a wall restarts the walk":**
  - Each interruption after 1.9 s of walking (release, 0.85 input, reversal, `stop()`) restarts the 2 s timer.
  - A 0.85 stick never runs.
  - A continuous camera turn and a 90° change keep the run. Pressing back restarts the walk.
  - Walking head-on into the fountain chain resets the timer.
- **Unchanged and still passing:**
  - every collision, barrier, bench, arcade, Cathedral and street-corner traversal test;
  - braking (now 1.0 m from 8 m/s);
  - momentum against the chain;
  - equal diagonal and straight cruise;
  - the jump tests;
  - all 9 portal round trips to the gallery and roof with the sprint check pinned to 2.75 m/s;
  - the follow-camera, gait, turn, input and debug suites.

## Checks

| Command | Result |
| --- | --- |
| `node --test tests/traversal.test.mjs tests/portalStairs.test.mjs tests/jump.test.mjs` | 15/15, 25/25, 7/7 pass |
| `npm test` (typecheck, build, all tests) | 229/229 pass |
| `python3 tasks/check.py`, `python3 tests/test_dispatch.py` | OK |
| `git diff --check`, `git diff --cached --check`, `python3 tasks/dispatch.py scope CORE_09` before and after the commit | clean, in scope |

Mutation check: each change was applied alone, and `src/traversal.ts` was then restored byte-for-byte.

| Mutation | Result |
| --- | --- |
| Disable the automatic run | 2 traversal tests and 1 stair test fail |
| Do not reset on reversal | the reset test fails |
| Restore the 0.85 m braking zone | the sprint-entry height check fails |

## Limits

- **Headless only:** results come from headless Chrome on one machine. Nobody has done a hands-on review of how the 2 s ramp feels on a keyboard or a phone.
- **Animation:** the walk keeps the existing gait curve, which treats 2.2 m/s as a brisk walk with a hint of jog. The sprint has no pose of its own beyond a faster cadence. A dedicated sprint pose or a retuned jog onset belongs to the ANIM cards.
- **Head-on contact:** a full head-on stop resets the timer. Sliding along a wall keeps it, as intended.
- **Touch:** a partly pushed stick never auto-runs, by design. Players who want to run on touch push to the edge, and the outer ring still sprints.
- **On-screen hint:** the HUD still says "Mayús correr". A wording change to "Mayús esprintar" or an auto-run hint is out of scope (`src/walk.ts`).
