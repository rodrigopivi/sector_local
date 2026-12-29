# SL_04 — Build the street encounters

Milestone: B1
Depends on: QA_05, SL_39, VEH_06
Priority: required
Owner: unassigned
Writes: unplanned
Blocked by: none

## Outcome

M03–05 · Add the courtyard, counter timing, three rounds, four distinct deliveries, patrol detection, timed routes and the vehicle ambush.

Follow the [engine plan](../SECTORLOCAL.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

## Acceptance

- [ ] Test duplicate delivery events, detection, timeout, cover and street closures. Restore traffic, heat and temporary props after restart.
- [ ] Verify every applicable objective, location, climate and payoff against the product table. Run the [checks for one card](../../AGENTS.md#tests). Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

Pending. Attach build, fixture IDs, checks, measurements, known limits and downstream contracts in tasks/evidence/SL_04/.
