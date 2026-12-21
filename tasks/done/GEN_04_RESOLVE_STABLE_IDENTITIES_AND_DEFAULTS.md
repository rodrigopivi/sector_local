# GEN_04 — Resolve stable identities and defaults

Milestone: A3
Depends on: GEN_01
Priority: required
Owner: iris
Writes: src/generative/identity.ts, src/generative/resolve.ts, content/fixtures/gen04, tests/gen_04.test.mjs, tasks/evidence/GEN_04
Blocked by: none

## Outcome

Implement a pure resolver for family defaults, instance parameters and allowlisted scenario overrides with a deterministic per-ID random stream.

[Generative Framework](../GENERATIVE.md) · Determinism and resource ownership · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Publish fixed vectors. Reorder entities and insert an unrelated NPC without changing existing results. Apply explicit zero and false values, validate unknown variants and preserve authored landmarks.
- [x] Reject recursive inheritance and incompatible versions. Test local-to-world transforms, yaw, child anchors and ground height on a graded example. Keep renderer and global random state untouched.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • c2c34f8 and 05d647b merged 36d1705 • [Resolver evidence](../evidence/GEN_04/README.md). All four corrections independently verified. 14 resolver tests and 86/86 combined framework tests including GEN_32, 12 vectors and 3 hashes passed. Production build passed. Parallel suite 625/629. All 16 tests in the three affected files passed serially. See GEN_06 evidence. Next consumers — GEN_06 through GEN_11.
