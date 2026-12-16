# ENV_27 — Light restaurant lane

Milestone: A3
Depends on: ENV_26
Priority: required
Owner: codex
Writes: src/passageLayout.ts, src/passageDining.ts, src/plaza.ts, src/lighting.ts, src/fixtureLight.ts, src/rain.ts, src/rainVisibility.ts, src/traversal.ts, tests/rain.test.mjs, tasks/evidence/ENV_27
Blocked by: none

## Outcome

Add twin iron lanterns, warm evening lights, exterior rain and wet stone to the lane and sidewalks. Use the ENV_26 canopy positions for shelter. Preserve the dry plaza.

## Acceptance

- [x] Check daylight, dusk, night and eruption dry and wet. Show visible drops north of the old cutoff, warm lamp reflections and dry table centres under canvas. Keep the closed gate recess, nave and covered arcades sheltered.
- [x] Compare photos 1, 2, 4 and 7 in the [study](../../references/pasaje/README.md). Check rooftop shadows, both renderers, touch, reduced motion and frame cost.

## Evidence and handoff

16 December 2026 • 64ba0c7 integrated at 760ffaf. [Matched captures, critique, timings and reproduction](../evidence/ENV_27/README.md). Eight twin posts and six bracket pairs, warm umbrella bulbs, rain exposure and shelter. Headless dry and wet checks passed for WebGPU and WebGL 2, including reduced-motion touch. Scope, board, build and 25 focused checks passed. Full suite at two concurrent files passed 271/273 initially, with two 30-second canvas startup timeouts. Unchanged serial rerun of plaza.test.mjs and traversal.test.mjs passed 16/16. All tests passed across the runs. QA_19 should check cold WebGL 2 launch variability and physical device performance. The roof parapet limits visibility of the dining areas from above. Rear entrance stays closed.
