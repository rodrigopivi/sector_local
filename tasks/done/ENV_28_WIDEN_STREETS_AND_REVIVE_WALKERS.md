# ENV_28 — Widen streets and revive walkers

Milestone: A3
Depends on: ENV_27, ART_13
Priority: required
Owner: codex
Writes: src/passageLayout.ts, src/passageDining.ts, src/streets.ts, src/barriers.ts, src/traversal.ts, src/rain.ts, src/pedestrians.ts, src/residentLooks.ts, tests/traversal.test.mjs, tests/streets.test.mjs, tests/passage.test.mjs, tests/pedestrians.test.mjs, tasks/evidence/ENV_28
Blocked by: none

## Outcome

Prioritize map expansion and pedestrian quality. Widen the two approaches, open the passage through iron gates and connect pedestrian journeys to the expanded map.

## Acceptance

- [x] Roughly 1.7 times the previous street widths with broader sidewalks, matching closures, paving, weather and two open gates. Preserve the rear door and central path.
- [x] Improve facial anatomy, walking rhythm, corners and destinations. Check ground contact, collisions, evacuation and still tour views.
- [x] Compare rendered views and costs. Run focused checks and the integrated suite. Keep QA_19 evidence independent.

## Evidence and handoff

16 December 2026 • 38467fb integrated at af1ee35 • [Views, gait and measurements](../evidence/ENV_28/README.md) at 3f715fe. Both approaches widened by about 70%, four broader sidewalks, two open gates, 23 residents and 12 walkers. Production build, 49 focused checks, scope and board passed. npm test passed 273/275 in parallel with two canvas startup timeouts. All 275 passed on the same build with node --test --test-concurrency=1 tests/*.test.mjs. Headless WebGPU, WebGL 2 and touch traversals passed. Faces remain stylized and measurements provisional. Recheck QA_19 against the revised map when integrating Iris’s work.
