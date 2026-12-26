# GEN_47 — Vary emotional character performances

Milestone: A3
Depends on: GEN_42, GEN_36, GEN_29
Priority: optional
Owner: unassigned
Writes: src/generative/motion/performance, content/fixtures/gen47, tests/gen_47.test.mjs, tasks/evidence/GEN_47
Blocked by: none

## Outcome

Map authored mood and intensity to bounded posture, gesture and gaze changes. GEN_36 owns line cues, GEN_29 owns facial channels and GEN_30 retains lip timing.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Play one greeting with calm, hurried and friendly deliveries using the same actor and dialogue. Verify seeded repeatability, readable distinctions, a neutral fallback and no dependency on recorded speech.
- [ ] Exercise simultaneous cues, unsupported speakers, rapid advance, cancellation and skip. Preserve GEN_36 once-only triggers, interruption limits and reduced-motion scales. Avoid overriding feet, jaw or camera control.
- [ ] Test near and distant rigs, absent facial channels and return to neutral. Confirm dialogue outcomes and rewards are identical across styles. Submit matched clips for QA_31.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_47/README.md`. Run focused checks and the board and scope checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests). For visible changes include matched views and a human critique.
