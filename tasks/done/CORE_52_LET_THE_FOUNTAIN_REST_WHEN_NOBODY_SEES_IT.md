# CORE_52 — Let the fountain rest when nobody sees it

Milestone: A3
Depends on: MOD_22
Priority: optional
Owner: mason
Writes: src/fountain.ts, src/fountainSpray.ts, tests/core_52.test.mjs, tasks/evidence/CORE_52
Blocked by: none

## Outcome

The spray of the fountain is the largest single function of the game's own code: 0.2 ms in every frame, also on Jerusalén where nobody can see it. It moves every drop on the processor and sends all of them to the graphics chip again. Skip it while it is out of view or too far away to see, or let the graphics chip place the drops, whichever is simpler.

## Acceptance

- [x] The same picture of the fountain at the same time, on both renderers, also right after turning towards it.
- [x] Work per frame before and after, in the plaza and on Jerusalén.
- [x] Reduced motion stays as it is.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `dbc8c9e9`: npm test 1385 pass, 7 skipped, 0 failed. [Evidence](../evidence/CORE_52/README.md). The drops are placed only when a camera is about to draw them: 0.23 ms and 292 kB less in every frame without the fountain in view. The pictures are equal, also right after turning. From below 8 m and beyond 150 m the drops stand still, because houses hide them. Phones were not measured.
