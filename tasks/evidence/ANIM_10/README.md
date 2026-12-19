# ANIM_10 — Riding pace, pedalling direction and body motion: evidence

Fixes from the owner's play test of CORE_13: "very slow", "the feet are pedalling backward" and "the movement of the body is not very natural".

## 1. Pedalling backwards (bug)

`bicycleModel.poseMatrices` turns the crank by `Rx(−crank)`, so a pedal's z is `BB.z − r·sin(crank)` and the top pedal moves forward (−Z). The rider's `pedal()` in `src/riding.ts` used `+r·sin(crank)`. The feet matched the pedals only at the top and bottom of the stroke and went round the other way.

The ANIM_09 foot test compared the feet with the rider's own `pedal()`, so it could not see the mismatch.

- **Fix:** `pedal()` uses the model's sign.
- **New test:** `the rider pedals the way the model turns the cranks` compares `pedal()` with the model's pedal matrices at 72 crank angles, and checks that the top pedal moves forward.
- **Updated test:** the existing 1 cm foot test now measures against the model's matrices.
- **Check:** with the old sign restored, both tests fail.

The ankling, the standing rock and the standing sway were already defined in crank phase (heel drop over the top and front, toe down through the back). With the feet going the right way, they now match the motion they describe.

## 2. Pace

The player's bicycle was created with VEH_01's walkway limit, which holds 3.6 m/s (13 km/h) on any `paving`. Almost the whole plaza is paving, so cruise and sprint were both capped at 13 km/h.

`src/rideControl.ts` now creates the bicycle with `walkways: false`. The player rides at the VEH_01 targets: 4.8 m/s cruise (17 km/h) and 7.2 m/s sprint (26 km/h). The physics constants are unchanged.

In the browser (headless), riding the Plaza de Armas north walk from the Bici place:

| | Speed |
| --- | --- |
| Cruise, about 5 s | 4.4 m/s (16 km/h) |
| Sprint, standing (Shift) | 5.4–6.1 m/s (19–22 km/h), then the walk ends at the street cobbles and kerb, which stop the bicycle |

The walk is too short to reach the full sprint target. The 4.8 and 7.2 m/s targets on open paving are covered by `tests/bicycle.test.mjs` (VEH_01). `tests/riding.integration.test.mjs` now expects 3.9–5 m/s on the walk, where it previously expected the 3.6 m/s cap.

## 3. Body motion

All of this is in `createRider().ride()`, in `src/riding.ts`.

- **Posture.** The torso folds more at the hips (42 % of the lean, previously 25 %) and less through the back. The elbow pole points down and a little out, `[±.4, −.8, .3]` (previously `[±.7, −.35, .6]`), so the arms hang with a soft bend instead of flaring out. On this bicycle the grips are lower than the saddle top and only 0.5 m ahead of the pelvis, so a forward lean of about 34° remains.
- **Pedal stroke** (seated, scaled by effort: cadence / 85 rpm, eased):
  - the pelvis rolls up to 0.045 rad toward the leg pushing down;
  - the chest counters 75 % of that roll;
  - the shoulders turn up to 0.035 rad with the pull on the bars;
  - the head cancels the stroke roll, so it stays level with the bicycle.
- **Speeding up and braking.** The rider leans in up to 0.08 rad while accelerating and sits up 0.1 rad when braking. Hard effort adds 0.03 rad of lean. The pelvis does not slide back when braking: it already sits on the broad back of the saddle, and sliding it pushed the thigh into the saddle during the stop.
- **Standing.**
  - The pelvis is just ahead of the saddle nose (z 0.10; previously 0.04, over the top tube), with a reach of 0.84 so the elbows bend over the bars.
  - The shoulders swing 0.09 rad with the stroke against the bicycle's rock.
  - Total lean is 0.61 rad standing, against 0.59 seated.
- **Reduced motion.** Effort, surge, pelvis roll and shoulder turn are all zero, and the earlier calm behaviour is unchanged. The test now also checks that there is no pelvis roll and no shoulder turn.
- **New test:** `the body moves with the pedalling and with speeding up and braking`.

Strips (headless SwiftShader, posed by the game's rider code through a crank turn):
- `cycle-cruise.jpg`: cruise, 4 crank positions, side and rear;
- `cycle-sprint.jpg`: standing sprint, side and front three-quarter.

They are rendered by `rider.html`, `rider.ts` and `shots.mjs` (`node tasks/evidence/ANIM_10/shots.mjs gpu cruise left 4`). In-game riding and sprint shots on WebGPU, WebGL 2 and touch are in `shots/`, from `game.mjs`.

## Tests

- `tests/riding.test.mjs`: 15/15, including the 2 new tests. The clip checks pass with the new posture through ride, sprint, turns, stop, mount and dismount on both sides.
- `tests/riding.integration.test.mjs`: 3/3 (keyboard on WebGPU and WebGL 2; touch with reduced motion).
- Frame time is unchanged: about 16.7 ms on both renderers, and riding still adds about 0.8 ms of CPU against walking.
- Full serial suite: 518/518 after the build (`npm-test-serial.txt`).

## Limits

- The motion was checked only in headless renders, not on a device. How natural it looks is a judgement for the owner's next play test.
- **Acceleration** is unchanged: about 5 s to 16 km/h (VEH_01: 230 W, 100 N peak at the tyre). It is realistic for a city bike. If it still feels slow in play, the next step is a VEH_01 tuning card (`src/vehicles/bicycle.ts`).
