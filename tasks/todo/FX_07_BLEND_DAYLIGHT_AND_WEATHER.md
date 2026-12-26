# FX_07 — Blend daylight and weather

Milestone: A3
Depends on: CORE_20, FX_04, CORE_11
Priority: optional
Owner: unassigned
Writes: src/world/weather.ts, src/main.ts, src/lighting.ts, src/rain.ts, src/ambience.ts, src/fixtureLight.ts, tests/fx_07.test.mjs, tasks/evidence/FX_07
Blocked by: none

## Outcome

Connect optional exploration time to sky, lamps, fog, wetness and sound. Reuse gradual rain transitions and honor manual settings.

[City Immersion](../CITY_IMMERSION.md) · Dynamic World · Suggested for Codex. Use ART_02 lighting presets and CORE_11 rain checks as the starting point.

## Acceptance

- [ ] Record a day through sunset, night and dry dawn. Toggle rain during a blend and verify sheltered areas, stable lamps and dry Amanecer.
- [ ] Test story and tour takeover, low preset, reduced motion and pause. Never trigger an eruption from the clock.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/FX_07/README.md`.
