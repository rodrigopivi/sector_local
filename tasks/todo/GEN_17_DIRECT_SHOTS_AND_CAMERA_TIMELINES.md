# GEN_17 — Direct shots and camera timelines

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Writes: src/generative/camera/timeline.ts, src/tour.ts, src/follow.ts, content/cameras, tests/gen_17.test.mjs, tasks/evidence/GEN_17
Blocked by: none

## Outcome

Extend anchored shots to pan, track, hold, orbit, inspect, follow, OTS and vehicle chase. Use existing camera ownership and authored keyframes.

[Generative Framework](../GENERATIVE.md) · Camera and cinematics · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Replay an arcade-to-Cathedral move at 30 and 60 Hz. Check anchor loss, cuts, collision, skip, pause, takeover, aspect changes and restoring the exact prior rig.
- [ ] Compare fixed time samples within declared tolerances. Avoid forced motion under reduced motion. Leave the existing opening and tour available.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_17/README.md`. Next consumer — GEN_18 and GEN_20.
