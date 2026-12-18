# ENV_32 — Define the three blocks in plaza coordinates

Milestone: A3
Depends on: REF_06
Priority: required
Owner: unassigned
Writes: src/sanFrancisco/layout.ts, tests/sanFranciscoLayout.test.mjs, tasks/evidence/ENV_32
Blocked by: none

## Outcome

Create the shared layout for the route, intersections, church and park. Read the existing lane and approach anchors. Keep the layout independent of rendering.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [ ] Publish typed stations, cross sections, heights, property boundaries, safe paths, furniture and crossing zones, camera targets and closure IDs. Document units, orientation and provisional parameters.
- [ ] Test ordered intersections and both directions of travel. Check continuity at the passage, widths at corners and clear church sightlines against REF_06. Vary one width and confirm dependent positions move together.
- [ ] Inventory world limits, background geometry, camera range, rain coverage and QA_19 assumptions that ENV_33 must change.

## Evidence and handoff

Pending

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_32/README.md`.
