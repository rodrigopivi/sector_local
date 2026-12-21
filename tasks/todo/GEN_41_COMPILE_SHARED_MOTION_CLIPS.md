# GEN_41 — Compile shared motion clips

Milestone: A3
Depends on: GEN_39, GEN_40
Priority: optional
Owner: unassigned
Writes: tools/generative/clips, content/fixtures/gen41, tests/gen_41.test.mjs, tasks/evidence/GEN_41
Blocked by: none

## Outcome

Compile approved motion into a portable local clip library for GEN_42. Start with a hand-keyed source and one documented import format such as BVH.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Record rig version, clip ID, digest, provenance, sample times, root policy, loop boundaries, contact intervals and ordered event markers. Validate source limits and reject damaged or incompatible clips before publication.
- [ ] Compare raw and compressed samples for angular and endpoint error, contact drift, marker timing, loop continuity, decode time and bytes. Declare tolerances before comparing. Verify deterministic output across two clean builds.
- [ ] Share one clip across three body sizes. Demonstrate an independently authored source using the same decoder. Verify the manifest rejects missing rights and leaves previous content usable.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_41/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
