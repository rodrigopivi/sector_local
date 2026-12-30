# SL_47 — Soften the watched light and put far goals on the rim

Milestone: B1
Depends on: SL_46
Priority: required
Owner: claude
Writes: src/cities/arequipa/express/figures.ts, src/cities/arequipa/minimap.ts, src/cities/arequipa/minimap.css, tests/ui_04.test.mjs, tasks/evidence/SL_47
Blocked by: none

## Outcome

The owner says that the blue light of the police stands out too much, and that a yellow dot beyond the round map looks as if it were inside.

## Acceptance

- [x] The blue light is a little more transparent and its edge can still be seen. The warning and the chase look as before.
- [x] A goal beyond the map sits on its rim and points outwards. A goal inside is a round dot in its place, and it goes from one to the other without a jump.
- [x] Both are right at desktop and phone size. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_47/README.md). Changed tests: 153 passed, 1 skipped. Smoke test: 3 passed. The edge of the warning and the chase is a little softer too, because it is the same edge.
