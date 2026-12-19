# ANIM_09 — Rider animation: evidence

The protagonist now rides the bicycle.
- **New code:** `src/riding.ts` turns the vehicle state from VEH_01 into body targets.
- **Protagonist:** `src/protagonist.ts` gains `ride(dt, pose, reduced)`, which solves those targets with two-bone IK. It also gains an optional `hold` argument on `pose()`, for pushing the bicycle.

Nothing in the game calls this yet. CORE_13 connects the controls and the camera.

## What the rider does

### Seated
- **Pelvis:** sits on the broad back of the saddle, at `SEAT`.
  - The height is solved so the leg keeps a slight bend at the bottom of every stroke, at most 96.5 % of its length.
  - The knee bend runs from about 0.2–0.75 rad at the bottom of the stroke to 1.3–2.1 rad at the top.
- **Torso:** pitches forward until the shoulders sit at 90 % of arm reach from the grips.

### Pedalling
- **Cranks:** follow the vehicle's `crank` angle, which VEH_01 already derives from wheel speed and the 44/17 gear. Cadence therefore follows speed and gearing.
- **Coasting:** the freewheel holds the crank, so the legs hold still.
- **Ankles:** the ball of each foot stays on its pedal platform. The heel drops slightly over the top and front of the stroke, and the toe points down through the bottom and back.

### Hands
- **Grips:** both hands hold the grips, which turn with the steering about the 70° head axis exactly as `bicycleModel.poseMatrices` turns them.

### Lean and look
- **Lean:** the whole rider rolls with the bicycle about the tyre contacts.
- **Head:** stays about a third more level than the body, and looks into turns, following steer and lean.

### Standing
- **Out of the saddle:** standing on the pedals (VEH_01's `standing`: sprinting, or climbing) moves the pelvis forward over the cranks.
- **Height:** solved from the lower pedal.
- **Rocking:** the bicycle rocks ±0.07 rad with the strokes.

### Stopping and getting off
- **Foot down:** below walking pace with no pedalling, the rider slides forward off the saddle to straddle the top tube.
  - The foot on the lower pedal goes down 0.29 m out.
  - The bicycle tilts 0.07 rad onto it.
  - The other foot stays on its pedal.
  - Moving off reverses this over 0.35 s.
- **Mount (0.8 s):**
  1. The rider steps in from the `beside()` point and takes the grips.
  2. The bicycle tips 0.35 rad toward the rider while a nearly straight leg sweeps high behind the saddle and rack.
  3. The rider sits briefly, then slides forward to straddle with the outer foot down.
- **Dismount:** plays the mount backwards, toward the foot on the ground. It is refused unless the rider is stopped astride.

### Pushing
- `pushHold(side)` puts the walker 0.42 m to one side of the frame, with the outer hand on the near grip and the inner hand on the saddle.
- It runs on top of the ordinary walking gait.

### Secondary motion
- **Hair and drawcords (ANIM_07):** follow the moving root, so they sway with riding speed and turns.

### Reduced motion
With reduced motion the following are dropped:
- vibration from the surface;
- the standing pelvis sway and the bicycle's rocking;
- the look into turns.

The mechanical contacts stay: feet on the pedals, hands on the grips and the lean.

## Tests — `tests/riding.test.mjs` (13, all pass)

Run headless in Node: VEH_01's physics on flat ground, this rider, and the real protagonist skeleton.

- **Two-bone IK:** reaches its target exactly (within 1e-6 m) and bends toward the pole.
- **Pedals and grips:** the ball of each foot stays within 1 cm of its pedal platform. This holds at every cadence seen in a ride covering at least 6 cadence bands (start, cruise, sprint, turns), at both 30 and 60 Hz. The hands stay within 1 cm of the grips.
- **Seated pose:** the height, knee bend at the bottom and top of the stroke, and forward lean are checked.
- **No clipping:**
  - **Checked:** body capsules for the torso, thighs, shins, shoes, upper arms and forearms, against the frame tubes, both frame styles, the rack, the stays, the stem, the bars, the grips and the saddle shells.
  - **Rides:** both mount sides, a ride with turns, a sprint, a stop and a dismount.
  - **Sweeps:** the mount and dismount at every 30° of crank. The straddle at a stop is also checked with the bars turned up to ±0.4 rad.
  - **Allowed contacts:**
    - the hands close round the grips;
    - the pelvis sits on the saddle but never sinks through it;
    - the inner thigh may rest up to 8 mm against the saddle nose, as a rider's does (the capsule is already slimmer than the shorts).
- **Mount and dismount:**
  - each takes 0.8 s;
  - each starts and ends standing at the `beside()` offset;
  - the foot down is on the ground and the bicycle tilts onto it;
  - no dismount while moving;
  - walking resumes upright and facing the bicycle's heading.
- **Coasting:** freezes the legs.
- **Standing:** moves the pelvis 0.2 m or more forward and leans further.
- **Head and lean:** the head looks into turns, and tilts less than the bicycle.
- **Reduced motion:** no vibration, rocking or look; the roll equals the bicycle's lean.
- **Hair:** sways with riding, and less under reduced motion.
- **Pushing:** both hands reach their holds while walking.
- **Determinism:** the ride pose never reads earlier walking state.

## Screenshots — `shots/`

`shots.mjs` renders `rider.html`.
- **Setup:** one bicycle and one rider, posed by the shipping code, on a plain floor.
- **Browser:** headless Chrome with SwiftShader, 720 × 540, on both WebGPU (`gpu-*`) and WebGL 2 (`gl-*`).
- **Views:** left side, three-quarter front, and back.
- **Errors:** none on either renderer, apart from the page's missing favicon (404).

| # | State |
|---|---|
| 0 | Mount, t = 0.30: stepped in, hands on the bars |
| 1 | Mount, t = 0.60: leg sweeping over behind the saddle |
| 2 | Mount, t = 0.85: sitting, the bicycle tipped toward the rider |
| 3 | Stopped, foot down, straddling |
| 4 | Cruise, right pedal at the bottom |
| 5 | Cruise, cranks level |
| 6 | Sprint, standing on the pedals |
| 7 | Turning right at about 25° of lean (back view shows the head held more level) |

These are headless software renders of the rig, not device captures. The in-game look on hardware is QA_21's.

## Handoff to CORE_13

### Each frame while attached
1. Call `rider.update(dt, {state: vehicle.state, reduced})`. It returns `null` when off the bicycle.
2. Put `actor.root` on the vehicle's ground point with the vehicle's yaw.
3. Call `actor.ride(dt, pose, reduced)`.
4. Draw the bicycle with `bicycleModel(...).pose({lean: pose.roll, steer, crank, wheel})`. Use `pose.roll`, not `state.lean`: it includes the tilt at a stop and during the mount.

### Mounting
1. Walk the player to `vehicle.beside()`, facing the vehicle's yaw.
2. Hide the parked copy with `showParked`.
3. Call `rider.mount(side, clearance)`.
4. During the 0.8 s clip, send `{drive: 0, brake: 0, steer: 0}`. Holding the brake at a standstill walks the bicycle backwards after 0.6 s, and the clip expects straight bars.

### Dismounting
1. `rider.dismount()` only succeeds once `rider.seated === 0`, that is, stopped and astride.
2. When `rider.phase` returns to `'off'`, the walker stands at `rider.side × besideOffset(clearance)` along the bicycle's right vector.
3. Resume `actor.pose(...)`. It clears the ride's roll and the old foot contacts by itself.

### Pushing
- `pushHold(side)` gives the walker's offset from the bicycle, and the hand targets to pass as `pose(..., hold)`.

### Finding for VEH_01's owner or CORE_13
After the brake-held backward walk, pedalling does not cancel the backward roll. At −0.45 m/s the bicycle takes about 2.5 s to stop rolling back, because the drive only acts forward. Seen while testing the mount with the brake held. Not changed here: `src/vehicles/bicycle.ts` is outside this card.
