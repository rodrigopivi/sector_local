# GEN_20 — Bridge missions to progression

Milestone: A3
Depends on: GEN_17, GEN_19
Priority: optional
Owner: unassigned
Writes: src/generative/mission/bridge.ts, src/generative/mission/graph.ts, src/progression/config.ts, content/scenarios, tests/gen_20.test.mjs, tasks/evidence/GEN_20
Blocked by: none

## Outcome

Add objective graphs, branches, conditions, retries and declared actions. Feed validated events into CORE_04 using an isolated equivalent of the manuscript opening.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Cover unreachable nodes, bounded loops, skip, replay, denied saves and content-version migration. Restore from a safe checkpoint with no duplicated rewards or premature seals.
- [ ] Compare event traces against CORE_04. Keep STORY_01 authoring, UI_01 localization and on-site evidence dependencies intact. Never replace canonical saves with pilot state.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_20/README.md`. Next consumer — GEN_21 and STORY_01.
