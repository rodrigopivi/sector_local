# CORE_35 — Store colours and normals compactly

Milestone: A3
Depends on: CORE_34
Priority: optional
Owner: iris
Writes: src/compact.ts, src/plaza.ts, src/residentAssets.ts, src/pedestrians.ts, src/cathedral.ts, src/cities/arequipa/start.ts, tests/core_35.test.mjs, tests/art_30.test.mjs, tasks/evidence/CORE_35
Blocked by: none

## Outcome

The city's geometry holds 373 MB with phone settings. About 139 MB of it are colours and normals kept as 32-bit numbers. Sixteen bits show the same picture. Reduce the memory before the next phone test, without changing anything a player sees.

## Acceptance

- [x] Colours and normals of the static city and the residents use 16 bits. Anything that is changed or read while the game runs keeps working.
- [x] The same views before and after differ no more than two equal runs do, by day and at night on both renderers.
- [x] Report graphics memory before and after on both renderers, and the time to start. State that no phone was used. Run npm test.

## Evidence and handoff

23 December 2026, commit 33ed628. [Report](../evidence/CORE_35/README.md). Geometry takes 46 MB less on WebGPU and 42 MB less on WebGL 2 with phone settings, and the pictures match within the noise of two equal runs. 1,091 tests passed, 7 skipped. Frame time and phones were not measured. When three is upgraded, check that marked triangle lists still stay at 16 bits.
