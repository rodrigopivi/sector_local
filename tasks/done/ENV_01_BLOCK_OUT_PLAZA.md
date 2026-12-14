# ENV_01 — Block out plaza

Milestone: A1
Depends on: REF_01, CORE_02
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Block out the full square at player height with modular bays, towers, gardens and fountain. Keep uncertain values configurable.

## Acceptance

- [x] Walk a camera from each portal to the fountain and inspect proportions against the plan.
- [x] Save named camera poses for all sides, the fountain and the opening shot.

## Evidence and handoff

2026-12-14 • [Opening](../evidence/ENV_01/0-0.png) · [West](../evidence/ENV_01/2-0.png) · [East](../evidence/ENV_01/3-0.png) · [Municipal view](../evidence/ENV_01/4-0.png) · [Basin](../evidence/ENV_01/5-0.png) · [Elevated](../evidence/ENV_01/6-0.png)

PLAZA_DIR=tasks/evidence/ENV_01 npm test passed twice. Strict build and both Chrome suites passed. 28 captures cover eight poses and five slider routes. Compared framing with 033, 37, 14, 21 and 411. Moved palm masses off the curbs to clear the left tower and corrected pavement shadow artifacts. Sampled each route segment at 101 points against REF_01 lawn, basin and building polygons with no intersections. Routes in src/tour.ts measure approximately 39.6, 24.0, 77.5, 78.3 and 72.2 m in menu order.

Provisional bay counts, tower scale and simplified basin require later detailing. No Misti until REF_04 and ENV_07. Camera paths only, no player collision. Maintain the calibration test via ?calibration. Vite reports a 703 kB JS chunk before gzip.
