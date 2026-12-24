# CORE_39 — Release every street the player leaves

Milestone: A3
Depends on: CORE_38
Priority: optional
Owner: iris
Writes: src/sectors.ts, src/blocks.ts, src/cities/arequipa/start.ts, tests/core_39.test.mjs, tests/geo_09.test.mjs, tests/core_34.test.mjs, tasks/evidence/CORE_39
Blocked by: none

## Outcome

Only the five oldest streets give their graphics memory back, and only with `?sectors`. Cover every piece of the city and make it part of the ordinary game, with `?sectors=off` to compare. A trial on 23 December 2026 with every piece covered ended the long lap at 376 MB instead of 543 MB, before CORE_38.

## Acceptance

- [x] Nothing is missing or arrives late in view while walking, cycling, turning round or jumping, on both renderers.
- [x] Report graphics memory at the start, at the peak and at the end of the long lap, with and without it, and the longest frames.
- [x] If it fails, the city is drawn as before. State that no phone was used. Run npm test.

## Evidence and handoff

Tested revision `8d9bcac`. See [the evidence](../evidence/CORE_39/README.md). No phone was used.
