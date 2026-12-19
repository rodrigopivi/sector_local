# ENV_53 — Map the Mercaderes walking surface

Milestone: A3
Depends on: REF_09
Priority: required
Owner: codex
Writes: src/mercaderes/layout.ts, tests/mercaderesLayout.test.mjs, tasks/evidence/ENV_53
Blocked by: none

## Outcome

Build the pure typed layout with no game imports of the reference pack. Follow the [Mercaderes plan](../MERCADERES.md).

## Acceptance

- [x] Reproduce nine stations, three through crossings, cycle line, side thresholds and terminal limits.
- [x] Test adjustable widths, clear strips, lots and collision envelopes including block three.
- [x] Probe the seam, both directions and a synthetic grade. Export matched review poses.
- [x] Keep all three corridors south, the first layer provisional, and the 1.5 m cycle band inside the first junction. Test asymmetric rail offsets and both end limits.

## Evidence and handoff

2026-12-19 • b494e40 • [Layout and handoff](../evidence/ENV_53/README.md). Eight focused tests and npm test 494/494 passed. All 31 production files matched the baseline. ENV_54 opens the first block.
