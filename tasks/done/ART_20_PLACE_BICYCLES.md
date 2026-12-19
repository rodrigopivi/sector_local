# ART_20 — Bicycle model and parked bikes

Milestone: A3
Depends on: VEH_01
Priority: required
Owner: iris
Writes: src/vehicles/bicycleModel.ts, src/vehicles/parking.ts, src/vehicles/README.md, src/plaza.ts, src/sanFrancisco/park.ts, src/traversal.ts, tests/bicycleModel.test.mjs, tests/bicycle.test.mjs, tests/traversal.test.mjs, tasks/evidence/ART_20
Blocked by: none

## Outcome

Model an Arequipa city bike procedurally, batched like the garden kit:
- **Parts:** frame, fork, handlebar, saddle, cranks, chain and pedals. Spoked wheels have a rotating hub group. Some bikes carry a basket, in two colourways.
- **Main plaza:** park 6–8 bikes at walkway edges and benches, on kickstands or against lamp posts.
- **Plaza San Francisco:** park 4–6 bikes by the benches and the Zela entry.
- **Clearance:** none stands on a path, crossing or door threshold.

## Acceptance

- [x] Matched views on both renderers, by day and night.
- [x] Each plaza adds no more than 4 draws.
- [x] Parked bikes collide and expose their mount points to VEH_01.

## Evidence and handoff

Done by Iris on e72a0ca. A procedural city bicycle (diamond and step-through frames, five paints, wicker or wire baskets) is drawn with one material. Eight bicycles stand on the main plaza's bench and lamp rows and five in Plaza San Francisco (aisle benches and lamp, the north edge west of the Zela walk), on kickstands or against lamp posts. Each plaza is one merged mesh and adds 1–2 draws on both renderers, day and night. Each bicycle has a collider keyed by id in `collisionLayout().bicycles`, a free mount point through VEH_01, and `showParked()` hides it while it is ridden. The walker and QA_20 loop routes stay clear. npm test serial: 486/486. Headless captures only. See [evidence](../evidence/ART_20/README.md).
