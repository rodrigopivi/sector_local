# CORE_29 — Smooth slow stretches on phones

Milestone: A3
Depends on: CORE_27
Priority: optional
Owner: iris
Writes: src/lighting.ts, src/gradualDraws.ts, src/shadowHold.ts, src/cities/arequipa/start.ts, src/pedestrians.ts, tests/core_29.test.mjs, tasks/evidence/CORE_29
Blocked by: none

## Outcome

After CORE_27 the owner's iPhone 14 still averages 18 to 26 fps in free play, with short freezes and one frame of 2.8 s near the start of Mercaderes. A frame that shows a new material for the first time is also drawn without shadows, on every device.

## Acceptance

- [ ] Find what the long frames do, with the player walking from the plaza through Mercaderes, before changing anything.
- [ ] Free play on the phone holds 30 fps most of the time, without freezes longer than a quarter of a second.
- [ ] No frame lacks its shadows.
- [ ] Desktop results do not get worse. The owner repeats the phone test.

## Evidence and handoff

Pending.
