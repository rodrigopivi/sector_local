# ANIM_09 — Rider animation

Milestone: A3
Depends on: VEH_01, ART_20
Priority: required
Owner: unassigned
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

- [ ] Feet stay on the pedals within 1 cm at every cadence, at 30 and 60 Hz.
- [ ] No body part clips the frame, the saddle or the handlebar during the ride, mount or dismount.
- [ ] Reduced motion is respected.

## Evidence and handoff

Pending
