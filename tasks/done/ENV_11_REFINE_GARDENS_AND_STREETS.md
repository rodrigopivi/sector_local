# ENV_11 — Refine gardens and streets

Milestone: A2P
Depends on: ART_05
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Match the varied canopy height, planting density, turf margins, bollards, chains, benches and lamp bases in 033, 48 and 411.

## Acceptance

- [x] Compare Jardines, Alameda, Galería and Misti. Check the skyline, fountain sightline and the palm silhouettes against the sky.
- [x] Vary trunks, frond clusters and leaf translucency. Check for obvious clones, floating props, intersecting chains and edge shimmer on a moving camera.
- [x] Run path clearance checks. Record costs for near foliage and distant canopy separately. Hand off wind animation to ART_04.

## Evidence and handoff

14 December 2026 · [Before and after](../evidence/ENV_11/index.html) · [Review, costs and ART_04 handoff](../evidence/ENV_11/README.md)

Updated src/gardens.ts, gardenLayout.ts, vegetation.ts and lighting.ts. Added garden coverage in tests/gardens.test.mjs and both route and viewer tools. Corrected a nonfinite palm base from cylinder rounding and a blocked tower sightline.

npm run build and node --test tests/*.test.mjs passed all 17 tests. Seven poses and four moving views per renderer were inspected. Both gallery widths passed. Measured transfer grew 1,655 bytes and each view added five calls. ART_03 should target canopy and chain costs. Continue with ENV_12.
