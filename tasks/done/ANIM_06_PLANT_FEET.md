# ANIM_06 — Plant feet

Milestone: A3
Depends on: ANIM_04
Priority: required
Owner: iris
Writes: src/traversal.ts, src/protagonist.ts, src/footPlant.ts, src/gait.ts, tests/footPlant.test.mjs, tests/gait.test.mjs, tasks/evidence/ANIM_06
Blocked by: none

## Outcome

Place each foot against sampled stair and pavement heights. Recheck the [garden curb overlap](../evidence/ANIM_02/curb.png) by running the ANIM_02 side sequence with D held for 40 frames before release.

## Coordination with ENV_33

Preserve the existing pose call, movement root, camera and collision behaviour. Use read-only geometry for foot contacts. Keep the idle and reduced-motion paths intact. If a new ground sampler interface is necessary, report the exact signature before touching shared files. Record matched side views, per-foot contact error and frame cost in the evidence.

After Iris handed off 10d1e8d, the coordinator reserved traversal.ts for the combined build. Share the ground calculation with feet, including the ENV_33 extension. Leave floor selection and stair braking with movement.

## Acceptance

- [x] Review both feet ascending and descending central and lateral Cathedral steps.
- [x] Check knee limits, flat-ground regression and landing on a step.

## Evidence and handoff

17 December 2026 • Iris 10d1e8d, integration eeb685d, merged b5c9ea5. [Contact data and views](../evidence/ANIM_06/README.md). Reviewed central and lateral steps in both directions, jump and curb. Walking penetration fell to 1.2 mm or less. Downward walking still has up to 19.5 mm of hover on 1.5% of frames. Headless only. The integrated entry grew 1,414 gzip bytes relative to 311e908.

Resolved the 95 mm mismatch at X 71.8, Z −130 using shared district and plaza heights. Foot tests 13/13, contact measurements identical to Iris’s branch. Worker npm test 352/354 with two browser timing failures, followed by 16/16 on the affected files. Combined npm run build and node --test --test-concurrency=2 tests/*.test.mjs passed 354/354. Scope and board checks passed.
