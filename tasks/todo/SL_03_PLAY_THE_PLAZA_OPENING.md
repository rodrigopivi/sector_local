# SL_03 — Play the plaza opening

Milestone: A3
Depends on: UI_03, GEN_20, SL_02, CORE_05, SL_14, SL_20, SL_24, SL_25, SL_26, MOD_28, VEH_05, UI_04, UI_05, SL_27, SL_28, SL_29, SL_31
Priority: required
Owner: unassigned
Writes: unplanned
Blocked by: none

## Outcome

M01–02 · Count distinct flock events, civilian panic and cash, then run the theft, pursuit and recovery through the portales. Integrate UI and input on both renderers.

Follow the [engine plan](../SECTORLOCAL.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

Use the [SL_14 opening study](../evidence/SL_14/README.md) for scenario examples, trial route and test cases. Recheck the chase with live actors before locking its timing.

SL_16 and SL_17 cover flock and pursuit rules. SL_18 binds the session. SL_19 and SL_20 stage each mission before this combined review.

## Acceptance

- [ ] Fail and retry a chase, lose and reacquire a runner, reload between missions and replay both. Verify one grant per outcome, tutorial access and no rewards on cancellation.
- [ ] Verify every applicable objective, location, climate and payoff against the product table. Run the [checks for one card](../../AGENTS.md#tests). Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

Pending. Attach build, fixture IDs, checks, measurements, known limits and downstream contracts in tasks/evidence/SL_03/.
