# ENV_92 — Natural plaza grass at low cost

Milestone: A3
Depends on: ENV_20
Priority: optional
Owner: codex
Writes: src/gardens.ts, src/vegetation.ts, src/turf.ts, src/plaza.ts, tests/env_92.test.mjs, tasks/evidence/ENV_92
Blocked by: none

## Outcome

Improve the fountain lawn and plaza beds with low-cost natural detail. Keep paths and planting fixed.

## Acceptance

- [x] Add short blades, uneven turf and soil variation, restrained wind and rain response.
- [x] Keep existing draw count and texture files. Check geometry cost and reduced motion.
- [x] Compare matched views on both renderers and check the build, affected tests and smoke.

## Evidence and handoff

26 December 2026 • [Evidence](../evidence/ENV_92/README.md) • Merged 2ccff5fe in 4bfb6687. The production build passed on main, 335 affected checks passed with one optional skip and both renderer smoke checks passed. The gardens use 64,368 fewer triangles with unchanged draw counts in all five sampled views.
