# ANIM_09 — Rider animation

Milestone: A3
Depends on: VEH_01, ART_20
Priority: required
Owner: iris
Writes: src/riding.ts, src/protagonist.ts, tests/riding.test.mjs, tasks/evidence/ANIM_09
Blocked by: none

## Outcome

Pose the protagonist on the bike:
- **Contact:** hands on the grips and hips on the saddle.
- **Pedalling:** two-bone foot IK on the crank angle. Cadence follows wheel speed and gearing. Coasting freezes the cranks.
- **Body:** the torso leans with the bike, the rider stands on the pedals to sprint or climb, and the head looks into turns.
- **Transitions:** mount and dismount clips of about 0.8 s, a foot put down at a stop, and walking pace when pushing the bike.
- **Secondary motion:** hair and drawcord sway (ANIM_07) follow riding speed.

## Acceptance

- [x] Feet stay on the pedals within 1 cm at every cadence, at 30 and 60 Hz.
- [x] No body part clips the frame, the saddle or the handlebar during the ride, mount or dismount.
- [x] Reduced motion is respected.

## Evidence and handoff

Done by Iris; merged in 767c954. See `tasks/evidence/ANIM_09/README.md`.

`src/riding.ts` turns VEH_01's vehicle state into body targets, and the new `protagonist.ride()` solves them with two-bone IK. The pose covers:
- seated pedalling with ankling;
- hands on the steered grips;
- leaning with the bicycle, with the head held a little more level and looking into turns;
- standing on the pedals;
- a foot down astride the top tube at a stop;
- 0.8 s mount and dismount clips that sweep the leg over the back while the bicycle tips toward the rider;
- a push hold on `pose()`.

`tests/riding.test.mjs` has 13 tests, all passing:
- the ball of each foot stays within 1 cm of its pedal, and each hand within 1 cm of its grip, at 30 and 60 Hz across at least 6 cadence bands;
- capsule clip checks against the frame, saddle and bars through rides, stops and every 30° of crank in the clips, with the straddle also checked at bars turned up to ±0.4 rad;
- reduced motion drops vibration, rocking and the look into turns;
- hair sway follows the ride.

The full serial suite passed 499/499 after the build.

Renders of eight states on WebGPU and WebGL are in `shots/`. They are headless SwiftShader renders, not device captures.

Handoff to CORE_13:
- Draw the bicycle with `pose.roll`, not `state.lean`.
- Mount from `beside()` with zero controls, because a held brake walks the bicycle backwards.
- Dismount only from the stopped straddle.
- Pushing uses `pushHold`.

Finding for VEH_01: pedalling does not cancel the brake-walk's backward roll quickly; it takes about 2.5 s from −0.45 m/s.
