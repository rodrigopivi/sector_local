# ENV_07 — Shape horizon

Milestone: A2
Depends on: REF_04, QA_02
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Create the three volcanic silhouettes with terrain or layered scenery, distance haze and appropriate snow coverage.

## Acceptance

- [x] Compare southern arcade, elevated and plaza corner views to documented headings.
- [x] No skyline seams, camera-following peaks or misplaced eruption origin.

## Evidence and handoff

2026-12-14 • [Comparison, limitations and terrain regeneration](../evidence/ENV_07/README.md)

QA_DIR=tasks/evidence/ENV_07 npm run qa matched all 60 pairs after revising terrain shading and inspection poses. An earlier Flores capture differed by one intensity unit at one pixel. No tolerance was added. npm test passed 12/12 including seam closure and summit alignment. Static dist totals 28,379,441 bytes. Preserve the terrain notice. ART_02 should adapt the baked morning shading across moods.
