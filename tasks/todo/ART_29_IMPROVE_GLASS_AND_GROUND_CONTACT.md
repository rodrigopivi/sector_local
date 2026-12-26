# ART_29 — Improve glass and ground contact

Milestone: A3
Depends on: ART_06, ENV_62, ART_28
Priority: optional
Owner: unassigned
Writes: src/streetFacade.ts, src/lighting.ts, src/fixtureLight.ts, src/surface.ts, tests/art_29.test.mjs, tasks/evidence/ART_29
Blocked by: none

## Outcome

Tune window transmission cues and contact shadows for merchandise, people and furniture without losing nighttime interiors.

[City Immersion](../CITY_IMMERSION.md) · Visual Fidelity · Suggested for Codex. Use ART_06, ENV_58 and ENV_62 as the starting point.

## Acceptance

- [ ] Compare the pilot shop, shaded terrace and lit street in day and rain. Check doubled highlights, halos and foot grounding while moving.
- [ ] Verify WebGL fallback and reflection-off views remain readable. Check rain toggles, dry paving and indoor occlusion.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_29/README.md`.
