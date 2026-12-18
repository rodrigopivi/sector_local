# ENV_31 — Repair end joints and column bases

Milestone: A3
Depends on: ENV_30
Priority: required
Owner: codex
Writes: src/arcadeBuilding.ts, src/portales.ts, src/cathedral.ts, src/passage.ts, src/streets.ts, index.html, src/walk.ts, src/style.css, tests/facades.test.mjs, tasks/evidence/ENV_31
Blocked by: none

## Outcome

Repair the screenshot locations across all three arcades and the Cathedral loop. Move source credits off the play view.

## Acceptance

- [x] Check arcade ends, shop headers, passage corners and closed door under camera motion.
- [x] Support both side arches, keep gates closed and check the clear HUD.

## Evidence and handoff

17 December 2026 • 790d19c • [Matched views and costs](../evidence/ENV_31/README.md). Both backends show fewer changes at the arcade ends and rear gate. The header joint passed the ray test but its view changed little. Headless desktop and touch checks confirmed that plain-text attribution appears only in pause. Combined build and 75 focused tests passed. npm test 307/308 with one startup timeout, then 15/15 in that file in isolation.
