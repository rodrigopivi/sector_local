# ART_24 — Serve the passage terraces

Milestone: A3
Depends on: ART_22, ENV_27
Priority: optional
Owner: unassigned
Writes: src/pedestrians.ts, src/passageDining.ts, src/life/service.ts, tests/art_24.test.mjs, tasks/evidence/ART_24
Blocked by: none

## Outcome

Give an existing café a waiter who moves between a service point and occupied tables, serves and returns. Preserve all nine diners.

[City Immersion](../CITY_IMMERSION.md) · Living City · Suggested for Iris. Use ART_15 table positions and references/pasaje as the starting point.

## Acceptance

- [ ] Show two different deliveries with tray, hand and tabletop alignment from the lane. Check empty tables and a temporarily blocked aisle.
- [ ] Keep the through route clear. Interrupt and restore during service without duplicate props, sliding or floating dishes.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_24/README.md`.
