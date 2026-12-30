# SL_55 — Private parcels

Milestone: B1
Depends on: SL_54
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, content/scenarios/arequipa.json, GAME_DESIGN_PLAN.md, tests, tasks/evidence/SL_55
Blocked by: none

## Outcome

The owner asks that mission 4 never names marijuana. The parcels are private, the player does not know that they are illegal, and the instructions still say to avoid the police.

## Acceptance

- [x] No text of the mission names a drug, in either language. The courier asks for no questions and says to avoid the police.
- [x] The design plan and the scenario say the same. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- Changed tests: 211 pass, 0 fail, 1 skipped. Smoke 3/3.
- The offer fits on a desk and on a simulated phone, in Spanish and English: `tasks/evidence/SL_55/offer.mjs`.
- The name «Express Verde» stays.
