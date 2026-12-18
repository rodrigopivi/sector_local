# ENV_37 — Build the walkable park beside the church

Milestone: A3
Depends on: ENV_33, ENV_39, ENV_40
Priority: required
Owner: codex
Writes: src/sanFrancisco/park.ts, tests/sanFranciscoPark.test.mjs, tasks/evidence/ENV_37
Blocked by: none

## Outcome

Create the park to the left when facing the church. Connect its paths to Zela and the forecourt using REF_06 evidence. Return paths, solid objects, benches and light anchors to ENV_38.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Match the raised edge, steps, ironwork, mature shade trees and monument visible in 02. Use additional park views for the path plan, seating, planting and entrances. Label uncertain details.
- [x] Provide a walkable circuit from the street to shaded seating and back. Test step and ramp contact, bench heights, camera clearance under trees and containment at unsupported exits.
- [x] Compare arrival, inside-park and reverse views. Preserve visibility of the bell tower and verify distant foliage cost.

## Evidence and handoff

18 December 2026 • 38b03b4. Six beds, twelve trees, six benches, six fixtures, basin, memorial and clear circuit. Park tests 3/3. npm test 376/377 with the startup timing suite passing 2/2 on isolated retry. Headless only. ENV_38 connects the builder. [Evidence and limits](../evidence/ENV_37/README.md).
