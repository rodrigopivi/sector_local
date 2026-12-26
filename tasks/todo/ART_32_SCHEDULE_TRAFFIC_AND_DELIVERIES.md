# ART_32 — Schedule traffic and deliveries

Milestone: A3
Depends on: ART_31, ART_19
Priority: optional
Owner: unassigned
Writes: src/world/deliveries.ts, src/sanFrancisco/traffic.ts, src/pedestrians.ts, tests/art_32.test.mjs, tasks/evidence/ART_32
Blocked by: none

## Outcome

Vary permitted Moral traffic and stage timed deliveries with hand carts in pedestrian areas. Keep existing traffic directions and route closures.

[City Immersion](../CITY_IMMERSION.md) · Dynamic World · Suggested for Codex. Use ART_19 traffic and ENV_57 routes as the starting point.

## Acceptance

- [ ] Compare quiet and busy windows. Track a delivery from unloading to a shop without motor vehicles entering pedestrian streets.
- [ ] Test player and bicycle yielding, queues, mid-delivery closing and evacuation. Preserve access to all objectives.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_32/README.md`.
