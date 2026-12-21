# Sector Zone: Arequipa • Instructions for agents

Build a playable, photorealistic browser game set in Arequipa. Preserve the plaza's geography and the character of an active Cathedral. The user's current instructions take priority. Treat the [master design](GAME_DESIGN_PLAN.md) as authoritative for gameplay, locations, mission order, climate and rewards. It supersedes conflicting project rules, prototype cards and historical reviews. Use [campaign rules](tasks/SECTOR_ZONE.md#campaign-rules) for mission transitions and [engine delivery](tasks/SECTOR_ZONE.md) for integration gates. Read the relevant section of [TASK.md](TASK.md), the [board](tasks/README.md), the [roadmap](tasks/ROADMAP.md) and the assigned card before editing.

## Start every session

Run from the repository root.

```sh
git status --short --branch
git worktree list
python3 tasks/check.py
```

1. Identify your role, card ID, owner slug and checkout. Preserve existing work. Resume only your own assignment. An empty local checkout or a stale branch cannot establish availability.
2. **Coordinator or solo agent** — use the canonical local `main` checkout for the board. Select ready work, reserve paths and commit the claim before dispatch. Only one coordinator updates the board. A solo agent can implement its own claimed card on main when working alone.
3. **Worker** — use the assigned branch and isolated worktree. Verify the committed card, owner and `Writes` against main. If unassigned or the claim is stale, stay read-only and report the mismatch. Never take over another agent's work because a session appears idle.
4. **Reviewer** — inspect the assigned diff, evidence and risks. Return findings with paths and reproduction steps. Leave edits and status changes to the assigned owner and coordinator.

Use the [parallel work guide](tasks/PARALLEL.md) for commands, assignments, scope changes, handoffs and recovery. These instructions do not authorize spawning agents, publishing branches or contacting others.

## Boundaries

- One active card per owner. A worker may read broadly and edit only the reserved files and directories. This includes generated files, tests, snapshots and documentation. Keep scratch output in ignored `qa-output/<ID>/` inside your own worktree. Save review evidence in the reserved `tasks/evidence/<ID>/`.
- Only the coordinator changes task states, dependencies, shared instructions, the roadmap or the [ideas list](tasks/IDEAS.md). A worker returns the proposed card update in its handoff. Keep unrelated fixes out of the assignment.
- Separate files can still share runtime contracts. Agree on data shapes, exported names, units, event order and who wires the feature before parallel edits. If a change affects a shared interface, another claim or a baseline, pause that change and report the exact need. Continue independent work.
- Keep runtime assets local and review licensing and attribution. Keep provisional geometry and puzzle facts configurable. REF_02 and REF_03 require on-site evidence. Never invent a survey result. Keep rain outside the Cathedral. Implement the designated Cathedral encounters, including the M27 main-door breach and M29 indoor FPS siege. Scope combat to the active encounter and restore ordinary exploration on exit.
- Follow the current TypeScript, Three.js and Vite patterns. Preserve WebGL 2 fallback, reduced motion and the dry path. Keep Spanish labels consistent. Avoid dependency and lockfile changes unless explicitly in scope.

## Verify and hand off

- Run the smallest relevant checks, then `npm test` for runtime changes. Follow [README.md](README.md) for setup and capture commands. Run `python3 tasks/check.py` for board changes and `python3 tests/test_dispatch.py` for workflow changes.
- Visual changes need matched camera, lighting, renderer and viewport evidence, plus a human-readable critique against the reference. Record bytes and frame cost. Preserve previous captures and exact comparisons. Distinguish headless results from physical hardware measurements.
- Workers run `python3 tasks/dispatch.py scope ID` with their card ID before and after committing. Stage explicit paths, review `git diff --cached --check` and use a commit title beginning with the ID. Return the tested commit, checks, limitations and evidence. Do not merge your own parallel assignment.
- The coordinator reviews and integrates one branch at a time. Close the card only after acceptance passes on the combined build. Report unresolved checks honestly. A green automated comparison alone cannot approve visual quality.
