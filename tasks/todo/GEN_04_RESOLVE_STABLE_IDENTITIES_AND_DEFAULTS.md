# GEN_04 — Resolve stable identities and defaults

Milestone: A3
Depends on: GEN_01
Priority: required
Owner: unassigned
Writes: src/generative/identity.ts, src/generative/resolve.ts, content/fixtures/gen04, tests/gen_04.test.mjs, tasks/evidence/GEN_04
Blocked by: none

## Outcome

Implement a pure resolver for family defaults, instance parameters and allowlisted scenario overrides with a deterministic per-ID random stream.

[Generative Framework](../GENERATIVE.md) · Determinism and resource ownership · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Publish fixed vectors. Reorder entities and insert an unrelated NPC without changing existing results. Apply explicit zero and false values, validate unknown variants and preserve authored landmarks.
- [ ] Reject recursive inheritance and incompatible versions. Test local-to-world transforms, yaw, child anchors and ground height on a graded example. Keep renderer and global random state untouched.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_04/README.md`. Next consumer — GEN_06 through GEN_11.
