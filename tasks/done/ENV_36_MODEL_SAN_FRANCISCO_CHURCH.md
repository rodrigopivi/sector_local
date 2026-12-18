# ENV_36 — Model Iglesia de San Francisco from the street

Milestone: A3
Depends on: ENV_33, ENV_39
Priority: required
Owner: codex
Writes: src/sanFrancisco/church.ts, tests/sanFranciscoChurch.test.mjs, tasks/evidence/ENV_36
Blocked by: none

## Outcome

Build an exterior landmark facing the street across Zela. Include the forecourt, defined fence openings and adjoining visible masonry. No church interior or portal into the building.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Match 02–06 from near and far. Model the single left bell tower, open belfry and bell, cap and cross, shaped parapet, oculus, two barred windows, pale stone and warm brick portal with niches and recessed timber doors.
- [x] Provide grounded steps, ramp, iron railings, closed doorway and side returns with collision and walkable height data. Agree the park seam with ENV_37 through the layout.
- [x] Compare the silhouette from each crossing and the facade at eye level. Verify readable distant detail, stable edges and no camera access through the door.

## Evidence and handoff

18 December 2026 • a8648c3 integrated at 15f0689. Closed exterior, belfry, forecourt, ramp, 17 solids and shared stone and timber. Matched crossing and door previews in WebGPU and WebGL 2. References 02–03 via ledger only. Dimensions provisional, lower bell partly hidden at Zela. Full suite 363/363, combined build identical to worker and focused tests 54/54. [Measurements and handoff](../evidence/ENV_36/README.md). Isolated preview only, pending ENV_38 scene wiring. Headless Chrome only.
