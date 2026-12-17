# ART_15 — Terrace diners

Milestone: A3
Depends on: ART_14, ENV_29
Priority: required
Owner: codex
Writes: src/passageLayout.ts, src/passageDining.ts, src/pedestrians.ts, tests/pedestrians.test.mjs, tasks/evidence/ART_15
Blocked by: none

## Outcome

Bring café terraces on both sides of the passage to life with seated customers, table settings and conversation.

## Acceptance

- [x] Place distinct residents in actual chairs facing the table, with paired and solo behaviour and no impact on the walkable lane.
- [x] Check reduced motion, still tour, evacuation and restoration. Compare daylight and wet night views on both renderers, record costs and verify the suite.

## Evidence and handoff

17 December 2026 • 1f75688 integrated at 8983dea. [Matched views and frame costs](../evidence/ART_15/README.md). Nine diners, five sheltered tables, all 40 faces distinct. Paired gestures, solo guest, settings and evacuation. Focused 51/51, production build passed. Serial suite 294/295, with the plaza WebGL 2 reload timing out at 30 s and passing alone in 22 s. Board and scope checks passed. Headless WebGPU, WebGL 2 and emulated touch. Fixed expressions and open fingers remain. No physical phone measurement.
