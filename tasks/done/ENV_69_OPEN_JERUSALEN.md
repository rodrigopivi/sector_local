# ENV_69 — Open Jerusalén

Milestone: A3
Depends on: REF_15
Priority: optional
Owner: iris
Writes: src/jerusalen, src/streets.ts, src/barriers.ts, src/plaza.ts, src/traversal.ts, src/rainVisibility.ts, src/pedestrians.ts, src/mercaderes/layout.ts, src/mercaderes/route.ts, src/mercaderes/build.ts, src/mercaderes/frontages.ts, src/rain.ts, src/sanFrancisco/layout.ts, src/sanFrancisco/route.ts, src/sanFrancisco/traffic.ts, src/sanFrancisco/frontages.ts, tests/env_69.test.mjs, tasks/evidence/ENV_69
Blocked by: none

## Outcome

Build the first connected Jerusalén segment from the approved study. Reuse shared street parts, measured grades, existing routes and provisional dimensions. Keep unsupported ends bounded.

Rodrigo decided on 22 December 2026: open Mercaderes to Moral and the east end of Moral, and move the game's corner beside SUNAT out to the mapped line. Use the [photo walk](../evidence/REF_15/PHOTOS.md) when its pictures exist. Until then façades are invented and must be labelled so.

Coordinator, 22 December 2026: the review of interiors (QA_24) was only a place in the queue, so it no longer blocks this card. Build behind a switch. The ordinary map keeps its closed ends until Rodrigo has seen the result.

[City Immersion](../CITY_IMMERSION.md) · Geographic Expansion · Suggested for Codex. Use REF_15 catalogue and QA_22 route protocol as the starting point.

## Acceptance

- [x] Test data and collision against the approved overlay before opening the rail. Walk both sidewalks and ride the allowed route in both directions. Check corner widths, ramps, door clearance and boundaries.
- [x] Compare both street faces and the terminating sightline by day and night. Test rain, residents, signage, lighting, return and disconnected edges. Add a follow-up card for any unmapped block.
- [x] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

22 December 2026, commit 551b722. [Report](../evidence/ENV_69/README.md). `?play&jerusalen` opens Jerusalén from Mercaderes to Moral and Moral east to San Francisco, on the mapped wall lines. The ordinary map is unchanged.

Accepted with limits. All fronts are invented until the photographs exist. Heights are not measured. Frame times were inconclusive, no physical phone was used, and the street was not tried with `?sectors`. Follow-up: ENV_71 for the fronts, ENV_70 for the blocks beyond the rails.
