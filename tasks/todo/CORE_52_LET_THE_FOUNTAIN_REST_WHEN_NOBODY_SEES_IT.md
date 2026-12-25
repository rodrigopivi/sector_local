# CORE_52 — Let the fountain rest when nobody sees it

Milestone: A3
Depends on: MOD_22
Priority: optional
Owner: unassigned
Writes: src/fountain.ts, src/fountainSpray.ts, tests/core_52.test.mjs, tasks/evidence/CORE_52
Blocked by: none

## Outcome

The spray of the fountain is the largest single function of the game's own code: 0.2 ms in every frame, also on Jerusalén where nobody can see it. It moves every drop on the processor and sends all of them to the graphics chip again. Skip it while it is out of view or too far away to see, or let the graphics chip place the drops, whichever is simpler.

## Acceptance

- [ ] The same picture of the fountain at the same time, on both renderers, also right after turning towards it.
- [ ] Work per frame before and after, in the plaza and on Jerusalén.
- [ ] Reduced motion stays as it is.
- [ ] Run npm test.

## Evidence and handoff

Pending.
