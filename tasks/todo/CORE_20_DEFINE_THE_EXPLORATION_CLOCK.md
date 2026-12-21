# CORE_20 — Define the exploration clock

Milestone: A3
Depends on: CORE_04, ART_02, QA_28
Priority: optional
Owner: unassigned
Writes: src/world/clock.ts, tests/core_20.test.mjs, tasks/evidence/CORE_20
Blocked by: none

## Outcome

Implement a pure opt-in exploration clock with time bands, pause and explicit overrides. Keep scripted story phases and tour presets authoritative.

[City Immersion](../CITY_IMMERSION.md) · Dynamic World · Suggested for Iris. Use TASK.md story sequence and CORE_04 as the starting point.

## Acceptance

- [ ] Replay one full day at two update rates. Test midnight, pause, background resume, save recovery and preset override without time jumps.
- [ ] Prove no automatic progression events, puzzle solutions or disaster triggers. Expose time and phase to FX_07 and ART_31 without browser hooks.
- [ ] Run deterministic fixtures, the production build and tests. Confirm the unused module changes no shipped assets.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_20/README.md`.
