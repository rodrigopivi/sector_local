# GEN_18 — Support first person inspection

Milestone: A3
Depends on: GEN_17
Priority: optional
Owner: unassigned
Writes: src/generative/camera/firstPerson.ts, src/follow.ts, src/walk.ts, src/protagonist.ts, src/input.ts, content/cameras/firstPerson.json, tests/gen_18.test.mjs, tasks/evidence/GEN_18
Blocked by: none

## Outcome

Reuse SL_02 if present. Campaign aiming is delivered by SL_02 and the relevant mission gates. Offer an opt-in first-person investigation profile and separate aiming capability. Keep third person as default and reject unsupported FPS combat requests.

[Generative Framework](../GENERATIVE.md) · Camera and cinematics · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Verify near-plane, head and hair occlusion, hands, crosshair targeting and doorway clearance at standing and moving heights. Match interactions on mouse and touch.
- [ ] Restore body visibility and movement on exit, mounting and interruption. Check exploration and authorized encounters separately. Route combat controls through SL_02 and the campaign cards.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_18/README.md`. Next consumer — GEN_21.
