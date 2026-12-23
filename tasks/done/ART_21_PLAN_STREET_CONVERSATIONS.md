# ART_21 — Plan street conversations

Milestone: A3
Depends on: ART_15, ART_17, ART_18, ENV_50, ENV_57, QA_28
Priority: optional
Owner: iris-3
Writes: src/life/conversations.ts, tests/art_21.test.mjs, tasks/evidence/ART_21
Blocked by: none

## Outcome

Model pairs and trios stopping to talk, listening and rejoining their original routes. Export a pure seeded planner for ART_22 using stable resident IDs, route progress and available gathering spots.

[City Immersion](../CITY_IMMERSION.md) · Living City · Suggested for Codex. Use ART_15 and ENV_57 route and seating evidence as the starting point.

## Acceptance

- [x] Replay approach, turn-taking, separation and cooldown at 30 and 60 Hz. Keep an adult with each child and preserve seated and shopping states.
- [x] Reject occupied benches, crossings, thresholds and narrow paths. Cancel on evacuation, restore without stale reservations and never consume global randomness.
- [x] Run deterministic fixtures, the production build and tests. Confirm the unused module changes no shipped assets.

## Evidence and handoff

22 December 2026, commit d64d725. [Report](../evidence/ART_21/README.md). A pure seeded planner for pairs and trios, driven against the real crowd and streets in 80 simulated minutes. The game does not load it until ART_22.

Accepted with limits. Trios almost never form by chance on the real sidewalks and must be staged. Nothing was viewed in the game, and the cost was not measured on a phone.
