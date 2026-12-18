# ENV_35 — Dress the pedestrian street and passage entrance

Milestone: A3
Depends on: ENV_33, ENV_39
Priority: required
Owner: codex
Writes: src/sanFrancisco/furniture.ts, tests/sanFranciscoFurniture.test.mjs, tasks/evidence/ENV_35
Blocked by: none

## Outcome

Build the modern pedestrian treatment from 04–10 and 12–18. Return instanced furniture, solid footprints and lighting anchors to ENV_38.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Place staggered red slatted timber boxes with varied shrubs and trees on the former vehicle surface. Preserve the long view, both sidewalks, crossing gaps and a continuous central walking route.
- [x] Add curb wear, drainage, street lamps and crossing markings. Frame the existing open iron passage entrance with its lantern and small street details without duplicating the gate or terrace furniture.
- [x] Test clearance for the player and stroller routes, ground contact on slopes and movement past grilles and markings. Exclude longitudinal traffic, parked cars and old lane dividers.

## Evidence and handoff

18 December 2026 • f9eecfe integrated at f277c43. 62 boxes, 12 poles, lantern and 13 light anchors. Scope passed. npm test passed 358/358 before adding the movement test. Final builder checks 5/5. Combined build matched, route and regression checks 50/50. [Measurements and handoff](../evidence/ENV_35/README.md). Isolated preview only, pending ENV_38 scene wiring. Headless Chrome only.
