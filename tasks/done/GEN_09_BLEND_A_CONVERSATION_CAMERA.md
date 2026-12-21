# GEN_09 — Blend a conversation camera

Milestone: A3
Depends on: GEN_03, GEN_04, CORE_07, GEN_31
Priority: required
Owner: codex
Writes: src/generative/camera/pilot.ts, content/pilot/camera.json, tests/gen_09.test.mjs, tasks/evidence/GEN_09
Blocked by: none

## Outcome

Create a reversible camera adapter for third-person exploration to an over-the-shoulder conversation shot. Use named anchors and the existing clearance query.

[Generative Framework](../GENERATIVE.md) · Camera and cinematics · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Compare the keeper against the GEN_02 rainy night shot on both renderers. Check facial readability and evaluate local fill if clothing and framing are insufficient.

## Acceptance

- [x] Test left and right obstruction, target loss, a moving actor and fallback to the normal follow camera. Check pitch, field of view and clipping at both aspect ratios.
- [x] Restore prior camera and input exactly on skip, pause/resume, abort and normal completion. Reduced motion uses a stable cut. Do not add first-person controls here.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • 3417fca • [Camera evidence](../evidence/GEN_09/README.md). Seven camera tests passed in isolation and on combined main, build byte-identical, scope and board clean. Both renderers tested with two residents and trial fill. Confirm GEN_07 outfits and real input bridge in GEN_12. Full serial suite passed 639/639, including the previously intermittent browser checks. Next consumers — GEN_12 and GEN_17.
