# ART_11 — Sway vegetation

Milestone: A3
Depends on: QA_03
Priority: required
Owner: codex
Writes: src/vegetation.ts, src/main.ts, tests/vegetationWind.test.mjs, tasks/evidence/ART_11
Blocked by: none

## Outcome

Add gentle wind motion to palms, trees and garden foliage, as handed off by ENV_11. Keep trunks rooted, stay within the existing collider footprints and preserve the ENV_21 foliage stability across renderers.

## Acceptance

- [x] Review slow motion views at sunrise and night with both renderers and reduced motion.
- [x] Record frame cost and confirm stable captures with motion paused.

## Evidence and handoff

18 December 2026 • 4796b4f • Shared wind for both plazas and street planters. Trunks and collision footprints unchanged. [Matched views, slow motion and limits](../evidence/ART_11/README.md). All eight headless views showed stable paused and reduced frames after settling. Median 16.7 ms, unchanged draws, +0.18 kB gzip. Leaf texture verified. npm test 436/436. Stationary shadows remain cached. No physical phone measured.
