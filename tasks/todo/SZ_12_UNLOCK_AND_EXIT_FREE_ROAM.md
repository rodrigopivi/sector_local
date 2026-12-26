# SZ_12 — Unlock and exit free roam

Milestone: B2
Depends on: SZ_11
Priority: required
Owner: unassigned
Writes: unplanned
Blocked by: none

## Outcome

Postgame · Gate climate selection and endless Plaza survival on M31 completion. Separate session state, spawn budgets and pooled resources from campaign state.

Follow the [engine plan](../SECTOR_ZONE.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

## Acceptance

- [ ] Verify locked access before completion, all climate switches after reload, wave soak with bounded memory, death and explicit exit. Restore free roam without duplicating campaign rewards.
- [ ] Verify every applicable objective, location, climate and payoff against the product table. Run the [checks for one card](../../AGENTS.md#tests). Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

Pending. Attach build, fixture IDs, checks, measurements, known limits and downstream contracts in tasks/evidence/SZ_12/.
