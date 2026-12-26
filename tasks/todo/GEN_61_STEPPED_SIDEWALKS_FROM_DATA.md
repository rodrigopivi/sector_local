# GEN_61 — Stepped sidewalks from data

Milestone: A3
Depends on: GEN_60, ENV_88
Priority: optional
Owner: unassigned
Writes: content/streets, src/dataStreets, src/marina/plan.ts, src/paving/steps.ts, tests, tasks/evidence/GEN_61
Blocked by: none

## Outcome

Rodrigo asked on 26 December 2026 that the slope of Calle Palacio Viejo has steps like the other ways down to La Marina. Its sidewalks climb in flights of three steps with gentle ramps between them, as on San Agustín. The road stays a ramp for bicycles. A record in the data says on which side and between which metres, so another street needs no code. No picture of the real street was at hand, so the steps are a guess.

## Acceptance

- [ ] Decide with Rodrigo how the street joins La Marina. Today it ends at a rail above the avenue, which is closed at Z 88.
- [ ] Both sidewalks are walked up and down without a stop, by the player and by people. The road is ridden both ways.
- [ ] The drawn steps lie where feet stand, and no flight blocks a door.
- [ ] Ugarte, Moral and San Agustín are unchanged.
- [ ] Mistakes in the record are named with their file and place.
- [ ] Looks right by day, at night and in rain, on WebGPU and WebGL 2.
- [ ] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

2026-12-26 • Shelved by Rodrigo: the street is good for now, and its steps and its joint with La Marina come later. Nothing of this card is in the game.

The branch `agent/gen_61-claude` (ab8c6048, only on this computer) holds the first part: the step maths of the three older climbs moved to `src/paving/steps.ts`, with `tests/env_88.test.mjs` passing. Still to do: a `steps` record (street, side, from, to) as a kind of the game's own beside `worldKinds`, the height in `src/dataStreets/layout.ts`, and drawn slabs, risers and kerbs in place of the paving there.
