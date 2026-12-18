# ENV_32 — Define the three blocks in plaza coordinates

Milestone: A3
Depends on: REF_06
Priority: required
Owner: iris
Writes: src/sanFrancisco/layout.ts, tests/sanFranciscoLayout.test.mjs, tasks/evidence/ENV_32
Blocked by: none

## Outcome

Create the shared layout for the route, intersections, church and park. Read the existing lane and approach anchors. Keep the layout independent of rendering.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Iris · work sequence

Use [REF_06](../evidence/REF_06/README.md) and its [frozen coordinates](../evidence/REF_06/layout.json). Work from the committed local claim in an isolated checkout. Keep each checkpoint testable if interrupted.

1. Define a pure typed layout factory in metres. Read the existing east approach, lane and curbs. Return stations and interpolated sections from one configurable profile. Preserve the existing join and blend toward C beyond the east rail. Keep unknown grades adjustable. Carry map attribution into the evidence.
2. Derive frontage limits, rounded corner clearances, walkable paths, planter zones and cross-street end closures. Include the church exterior, park access, memorial and provisional cameras. Only Moral carries cross traffic toward decreasing X. Keep the plaza and Santa Catalina unchanged.
3. Exercise both directions, grade and curb continuity, corner clearance, the view from the gate to the portal and tower, and a width perturbation. Report the narrowest clear strip and any assumed dimensions. Separate geometric sightline checks from future in-game verification.
4. Document exports and consumers, then inventory ENV_33 changes including east rail removal, traversal bounds, QA_19, distant scenery, camera clipping, rain and shadows. Flag missing reservations for the coordinator. Run focused tests, npm test and board checks. Check scope before and after committing. Return the tested SHA, evidence and risks. Stop at review without merging or starting ENV_33.

## Acceptance

- [x] Publish typed stations, cross sections, heights, property boundaries, safe paths, furniture and crossing zones, camera targets and closure IDs. Document units, orientation and provisional parameters.
- [x] Test ordered intersections and both directions of travel. Check continuity at the passage, widths at corners and clear church sightlines against REF_06. Vary one width and confirm dependent positions move together.
- [x] Inventory world limits, background geometry, camera range, rain coverage and QA_19 assumptions that ENV_33 must change.

## Evidence and handoff

17 December 2026 • Reviewed f2ed5bb and 104bef1, merged at 1183ff3. [Evidence and integration inventory](../evidence/ENV_32/README.md). The route now passes through the fence to the portal with a connected park path. Zela spans a provisional 8.6 m. All 12 corner scans passed at 5 mm spacing. The reported height difference is below 1 µm. Narrowest new corner clearance is 1.51 m. The provisional tower clears the roof by 0.11 m. Verify visually in ENV_33.

Scope and board checks passed. Layout tests passed 13/13. The first npm test run passed 328/329 with a browser transfer timing failure. Both startup tests passed separately and the full rerun passed 329/329. All 31 dist files matched the prior build by SHA-256. No playable route or device measurements yet.
