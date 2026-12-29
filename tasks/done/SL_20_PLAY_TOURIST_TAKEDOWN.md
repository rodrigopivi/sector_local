# SL_20 — Play Tourist Takedown

Milestone: A3
Depends on: SL_17, SL_19, SL_22, SL_23
Priority: required
Owner: claude
Writes: src/cities/arequipa/takedown.ts, src/cities/arequipa/runner.ts, src/cities/arequipa/pursuit.ts, src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, tests/sl_20.test.mjs, tasks/evidence/SL_20
Blocked by: none

## Outcome

Stage the Sunny Afternoon theft, chase and recovery with live actors for M02. Follow [SL_14](../evidence/SL_14/README.md) and the [campaign rules](../SECTORLOCAL.md#campaign-rules). SL_03 owns combined acceptance.

On 29 December 2026 Rodrigo asked for missions that other players understand and can finish. So M02 begins with a clear card, like M01. The thief gets tired and stays on the map, and a player who does not sprint can catch him too. If he gets away, the player is back at the start and can try again at once.

## Acceptance

- [x] Match skip and normal lead, test ground and moving crowd clearance, check camera and interaction through the Portales.
- [x] The card says who asks, why, what to do and what it pays. A new player can finish the chase, also without sprinting. No outcome leaves the player stuck.
- [x] Complete each stop with keyboard and landscape touch. Verify failure, retry, gear recovery and a single settlement on both backends.

## Evidence and handoff

Played from the offer to the reward with keyboard on WebGPU and with touch at the size of a phone on WebGL 2, with and without sprint. Losing him, trying again, quitting, pausing and playing again work. [Evidence](../evidence/SL_20/README.md).

There is no filmed theft to skip: the thief comes and takes the bag while the player keeps control. The camera does not turn towards him. No later mission uses the tackle and the stamina yet.

Changed tests: 154 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push. A real phone was not used.
