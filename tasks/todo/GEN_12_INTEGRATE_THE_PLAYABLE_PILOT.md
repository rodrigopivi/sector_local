# GEN_12 — Integrate the playable pilot

Milestone: A3
Depends on: GEN_05, GEN_06, GEN_07, GEN_08, GEN_09, GEN_10, GEN_11
Priority: required
Owner: unassigned
Writes: src/generative/pilot.ts, src/main.ts, src/plaza.ts, src/traversal.ts, src/walk.ts, src/input.ts, src/pedestrians.ts, src/ambience.ts, src/style.css, content/pilot/index.json, content/pilot/catalog.json, content/pilot/variants, tools/generative/packagePilot.mjs, tests/gen_12.test.mjs, tasks/evidence/GEN_12
Blocked by: none

## Outcome

Wire the six existing records into one opt-in local pilot from a single entry point. Validate before construction, prepare ahead of interaction and return cleanly to exploration. Keep normal startup unchanged.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Walk and use touch to approach, speak, switch view, skip or finish and reload. Cancel at each stage, revisit ten times and prove one shopkeeper, one obstacle and one reward. Preserve free walking and riding outside.
- [ ] Run a second valid pack using only data changes. Test invalid pack fallback, actor and camera cleanup, no debug hooks in production and no unrequested pilot resources on the ordinary route.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_12/README.md`. Next consumer — QA_28.
