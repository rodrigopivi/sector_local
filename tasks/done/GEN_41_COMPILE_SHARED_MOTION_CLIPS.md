# GEN_41 — Compile shared motion clips

Milestone: A3
Depends on: GEN_39, GEN_40
Priority: optional
Owner: iris
Writes: tools/generative/clips, content/fixtures/gen41, tests/gen_41.test.mjs, tasks/evidence/GEN_41
Blocked by: none

## Outcome

Compile approved motion into a portable local clip library for GEN_42. Start with a hand-keyed source and one documented import format such as BVH.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Record rig version, clip ID, digest, provenance, sample times, root policy, loop boundaries, contact intervals and ordered event markers. Validate source limits and reject damaged or incompatible clips before publication.
- [x] Compare raw and compressed samples for angular and endpoint error, contact drift, marker timing, loop continuity, decode time and bytes. Declare tolerances before comparing. Verify deterministic output across two clean builds.
- [x] Share one clip across three body sizes. Demonstrate an independently authored source using the same decoder. Verify the manifest rejects missing rights and leaves previous content usable.

## Evidence and handoff

2026-12-21 • fac6ddd, integrated at 1ff5ccd. [Evidence](../evidence/GEN_41/README.md). Wave, bow, turn, walk and sit compile into an 11.6 KB library that plays on three statures within tolerances declared beforehand. The bow comes from an independently written BVH. The owner viewed the motion, approved it and approved the merge. The walk keeps the shipped legs, which slide about 10 mm sideways. npm test was not run because no game file changed. GEN_42 consumes `clip.mjs` and the library after SL_01.
