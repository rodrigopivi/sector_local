# SL_70 — See through the signs on phones

Milestone: B1
Depends on: SL_69
Priority: required
Owner: claude
Writes: src, tests, tasks/evidence
Blocked by: none

## Outcome

On a phone the sign of a place, such as «Repartidor · 141 m», covers the middle of the view while riding. The owner asked for half transparency and a smaller sign.

## Acceptance

- [x] By touch the sign is smaller, its ground is 50 % transparent, and its words can still be read. Nothing changes with a mouse.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pictures at 750 × 326 in `tasks/evidence/SL_70`: before the pale Cathedral by day and at dusk. Making the whole sign transparent made its words hard to read there, so only the ground and the border are. The rule is limited to touch screens. No picture was taken at night or with a mouse.

Changed tests: 160 pass, 0 fail. Smoke tests pass.
