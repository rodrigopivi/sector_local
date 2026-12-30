# SL_52 — One shot, one pigeon

Milestone: B1
Depends on: SL_51
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/pellets.ts, src/cities/arequipa/flock.ts, src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, src/walk.ts, tests, tasks/evidence/SL_24, tasks/evidence/SL_26, tasks/evidence/SL_29, tasks/evidence/SL_52
Blocked by: none

## Outcome

The owner asks that in the mission of the pigeons a shot that misses, or that hits a person, loses the mission at once. Today nothing happens when somebody is hit. The marks «Palomas» over the flocks are wrong: there must be no mark.

## Acceptance

- [x] A miss loses the mission. Hitting a person loses it and says so, and the person reacts.
- [x] The card tells the rule before the job begins. After a loss the player tries again on the gallery, without the way up.
- [x] No mark stands over the pigeons, and no text speaks of one.
- [x] The mission can still be won with real aiming, with keys and by touch.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Tests that depend on the change: 171 passed, smoke 3/3. Lost both ways and won with keys and by touch. Not checked: a real phone. [Notes and pictures](../evidence/SL_52/README.md)
