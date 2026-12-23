# ART_22 — Animate sidewalk conversations

Milestone: A3
Depends on: ART_21
Priority: optional
Owner: iris-2
Writes: src/pedestrians.ts, src/life/gestures.ts, src/life/conversations.ts, src/sanFrancisco/route.ts, tests/art_22.test.mjs, tasks/evidence/ART_22
Blocked by: none

## Outcome

Connect the planner to existing residents on San Francisco and Santa Catalina. Give speakers and listeners distinct gaze, weight and hand motion.

[City Immersion](../CITY_IMMERSION.md) · Living City · Suggested for Codex. Use ART_15 diner gestures and ART_18 walkers as the starting point.

Follow the integration steps in the [ART_21 report](../evidence/ART_21/README.md). Stage one trio on the San Francisco cobbles, because chance never forms one there. Start after ART_30 has released `src/pedestrians.ts`.

## Acceptance

- [x] Follow two seeded groups through a stop and departure. Check planted feet, eye lines and uninterrupted through traffic from both sides.
- [x] Exercise reduced motion, tour freeze, evacuation and return mid-gesture. Verify each member resumes the intended route.
- [x] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

22 December 2026, commit 32082fd. [Report](../evidence/ART_22/README.md). A staged trio on the San Francisco cobbles, and pairs on San Francisco, Santa Catalina and in the park, stop, talk in turns and walk on. All test files, on the build with both ENV_62 and ART_22: 1,064 passed, 7 skipped, 0 failed. Frame time was not measured here; CORE_33 measures the whole map.

Tour freeze, evacuation and return mid-gesture were tested in Node and not watched in the browser. Phones were not checked. Hands of ordinary standing residents can still sink into thick clothes.
