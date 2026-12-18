# ART_19 — Add one-way cross traffic on Calle Moral

Milestone: A3
Depends on: ART_18
Priority: required
Owner: codex
Writes: src/barriers.ts, src/walk.ts, src/sanFrancisco/traffic.ts, src/main.ts, tests/sanFranciscoTraffic.test.mjs, tasks/evidence/ART_19
Blocked by: none

## Outcome

Show occasional background cars crossing San Francisco on Moral in the direction verified by REF_06. Limit the route to the transverse street and yield to people. No driving controls or citywide traffic simulation.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Use local assets and deterministic spacing. Spawn and retire cars out of view. Keep the crossing clear when the player or residents enter and resume smoothly after they leave.
- [x] Test that no vehicle turns onto, parks on or travels along San Francisco. Verify one-way travel, stroller clearance, player sprint, pause, restart, reduced motion and guided-tour repeatability.
- [x] Check the intersection in daylight and rain on both renderers. Document direction evidence and added frame cost.

## Evidence and handoff

18 December 2026 • Runtime 8cc6e4c, evidence c514876, integrated b81e9ec. One-way Moral traffic yields to residents and the player. Both rail openings and the walking collider checked. Production build and 42/42 combined checks passed. Parallel suite 403/404, then 15/15 isolated traversal checks passed including Caminar. Live pause, resume and tour reset passed in Chrome. Matched daylight and wet night on both renderers, +7 draws (+14 wet WebGPU), +7,964 entry bytes. Headless only. [Evidence and QA_20 handoff](../evidence/ART_19/README.md).
