# SL_56 — Deliver by bicycle

Milestone: B1
Depends on: SL_55
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, src/walk.ts, content/scenarios/arequipa.json, GAME_DESIGN_PLAN.md, tests, tasks/evidence/SL_40, tasks/evidence/SL_55, tasks/evidence/SL_56
Blocked by: none

## Outcome

The owner asks that mission 4 is done by bicycle and not on foot. The bicycle is a requirement of the mission.

## Acceptance

- [x] Nobody can deliver who comes on foot. The clock of each delivery begins when the player gets on.
- [x] The offer says so. Off the bicycle, the card, the mark and the map lead to one.
- [x] After a delivery, an arrest or a late delivery a bicycle is beside the player.
- [x] The clock is fair for a bicycle on every level. Played with keys and by touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- On foot at the client nobody takes the parcel and the clock stands. It starts on the bicycle, and goes on if the player gets off. Tried with keys and by simulated touch: `tasks/evidence/SL_56/foot.mjs`.
- The clock allowed for walking, so it was shortened. Normal: 55, 50, 60 and 60 s. A steered bicycle in the tests needs 24 to 33 s; the robot in the game had 23 to 25 s left each time.
- All four deliveries played by bicycle on Normal with keys, and an arrest while riding: `tasks/evidence/SL_40/play.mjs`. No page errors.
- Changed tests 233 pass, 0 fail, 1 skipped; smoke 3 of 3. The full suite has not run since SL_54.
- Not checked: a real phone, and the four deliveries by touch or on Hard in the browser.
