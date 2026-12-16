# ART_04 — Animate pigeons

Milestone: A3
Depends on: QA_03
Priority: required
Owner: unassigned
Writes: src/pigeons.ts, src/main.ts, src/walk.ts, tests/pigeons.test.mjs, tasks/evidence/ART_04
Blocked by: none

## Outcome

Add small instanced pigeon flocks on the paving around the fountain and gardens. They peck, hop and turn, scatter when the player approaches or sprints through, and return to land later. Expose a scatter call for tremors so STORY_01 and FX_02 can trigger one bird reaction. This is the first slice of city life, split from the original city card into ART_10 pedestrians, ART_11 vegetation sway and ART_12 ambient audio. Keep birds out of the nave, respect reduced motion and keep the dry path unchanged.

## Acceptance

- [ ] Birds scatter on approach, on a sprint and on a scripted tremor, then resettle on walkable paving.
- [ ] Record bytes, draw calls and frame cost on Low and High with both renderers. Check reduced motion and the closed debug tools.

## Evidence and handoff

Pending
