# ENV_70 — Complete connecting routes

Milestone: A3
Depends on: ENV_67, ENV_68, ENV_69, ENV_84, GEN_55, QA_26
Priority: optional
Owner: unassigned
Writes: content/streets, src/dataStreets, src/crossStreets, src/streets.ts, src/world/schedules.ts, tests, tasks/evidence/ENV_70
Blocked by: none

## Outcome

Close verified gaps between expanded streets and the existing district, including the review of Plaza San Francisco approaches. Join schedules and pedestrian routes across seams.

[City Immersion](../CITY_IMMERSION.md) · Geographic Expansion · Suggested for Codex. Use REF_11 and REF_12–15 junction overlays as the starting point.

ENV_69 left rails at z −202 on Jerusalén and x 208 on San José. The blocks beyond them are unmapped here and belong to this card.

New links are records for `world-builder` in [content/streets](../../content/streets/README.md). Change the older street only where the new one joins it.

## Acceptance

- [ ] Trace at least one new continuous circuit from the plaza in both directions. Demonstrate all four branch connections and explain every retained barrier.
- [ ] Check seams for steps, duplicate walls, camera clipping, gaps, traffic direction and schedule continuity. Leave unsupported connections closed and record missing surveys.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_70/README.md`.
