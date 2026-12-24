# CORE_38 — Keep only the people near the player

Milestone: A3
Depends on: CORE_37
Priority: optional
Owner: iris
Writes: src/pedestrians.ts, src/cities/arequipa/start.ts, src/residents, tests/core_38.test.mjs, tests/pedestrians.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tasks/evidence/CORE_38
Blocked by: none

## Outcome

All 271 residents have a body of their own from the start, 188 MB of shapes in ordinary memory, and those that were seen stay on the graphics card as well. About 20 are in view at a time. Give a body to those near the player and take it back when they are far. Everybody keeps walking their route meanwhile.

## Acceptance

- [x] Nobody appears or vanishes in view while walking, cycling at full speed or looking round. A jump fills the new place in a moment.
- [x] Report memory in the page and on the graphics card at the start and after the long lap, before and after, and the longest frames while bodies are made.
- [x] A person who comes back looks the same. The visitors, traffic, conversations and the evacuation work as before.
- [x] State that no phone was used. Run npm test.

## Evidence and handoff

Tested revision `1c03595`. See [the evidence](../evidence/CORE_38/README.md). No phone was used.
