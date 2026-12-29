# SectorLocal: Arequipa • Instructions for agents

Build a playable, photorealistic browser game set in Arequipa. Preserve the plaza's geography and the character of an active Cathedral. The user's current instructions take priority.

## Architecture and game design

Before editing, Codex and Claude must read and follow both documents.

- [WORLD_CITIES_ENGINE.md](WORLD_CITIES_ENGINE.md) governs architecture and ownership. Put reusable mechanisms in the engine, local geography and assets in the city, gameplay rules in the game, and the bindings between a game and a city in the instance. Keep shared libraries independent of Arequipa and SectorLocal. Treat proposed formats and migration steps as plans until implemented.
- [GAME_DESIGN_PLAN.md](GAME_DESIGN_PLAN.md) governs gameplay, locations, mission order, climate and rewards. It supersedes conflicting project rules, prototype cards and historical reviews.

For work spanning both documents, use the game design to determine what the player experiences and the architecture to decide where each part belongs. Use [campaign rules](tasks/SECTORLOCAL.md#campaign-rules) for mission transitions and [engine delivery](tasks/SECTORLOCAL.md) for integration gates. Read the relevant section of [TASK.md](TASK.md), the [board](tasks/README.md), the [roadmap](tasks/ROADMAP.md) and the assigned card before editing.

## One task, one folder

These rules hold for every agent, Codex and Claude alike.

1. The main checkout, first in `git worktree list`, is the only permanent copy. It stays on `main`. The coordinator keeps the board and merges there.
2. A card is worked on in `qa-output/<ID>/work` inside it, and nowhere else. After the claim is committed, run `python3 tasks/dispatch.py start <ID>`. Never clone the repository again or make copies beside it, in `~/.codex`, `~/.claude` or `/tmp`.
3. Scratch files, builds and logs stay in the ignored `qa-output/` of that folder. They disappear with it. Commit what matters to `tasks/evidence/<ID>/`. A file that cannot be made again and may not be committed goes to `qa-output/KEPT/` of the main copy, with a line in [LOCAL_FILES.md](tasks/LOCAL_FILES.md).
4. The card is complete only when its folder is gone. Stop its servers, close or shelve the card on main, then run `python3 tasks/dispatch.py finish <ID>`. It refuses unsaved work and running processes, removes a merged branch and keeps an unmerged one. Never force it or delete the folder by hand.
5. Stop every server that you started. To show the finished game, build and preview from the main copy when Rodrigo asks, and stop it afterwards.
6. `python3 tasks/dispatch.py folders` lists leftovers. Check it at the start and end of a session. Clean up your own. Report another agent's.

## Start every session

Run from the repository root.

```sh
git status --short --branch
python3 tasks/dispatch.py folders
python3 tasks/check.py
```

1. Identify your role, card ID, owner slug and checkout. Preserve existing work. Resume only your own assignment. An empty local checkout or a stale branch cannot establish availability.
2. **Coordinator or solo agent** — use the canonical local `main` checkout for the board. Select ready work, reserve paths and commit the claim before dispatch. Only one coordinator updates the board. A solo agent claims its own card the same way and also works in its folder.
3. **Worker** — use the assigned branch and isolated worktree. Verify the committed card, owner and `Writes` against main. If unassigned or the claim is stale, stay read-only and report the mismatch. Never take over another agent's work because a session appears idle.
4. **Reviewer** — inspect the assigned diff, evidence and risks. Return findings with paths and reproduction steps. Leave edits and status changes to the assigned owner and coordinator.

Use the [parallel work guide](tasks/PARALLEL.md) for commands, assignments, scope changes, handoffs and recovery. These instructions do not authorize spawning agents, publishing branches or contacting others.

## Boundaries

- One active card per owner. A worker may read broadly and edit only the reserved files and directories. This includes generated files, tests, snapshots and documentation. Keep scratch output in ignored `qa-output/<ID>/` inside your own worktree. Save review evidence in the reserved `tasks/evidence/<ID>/`.
- Only the coordinator changes task states, dependencies, shared instructions, the roadmap or the [ideas list](tasks/IDEAS.md). A worker returns the proposed card update in its handoff. Keep unrelated fixes out of the assignment.
- Separate files can still share runtime contracts. Agree on data shapes, exported names, units, event order and who wires the feature before parallel edits. If a change affects a shared interface, another claim or a baseline, pause that change and report the exact need. Continue independent work.
- Keep runtime assets local and review licensing and attribution. Keep provisional geometry and puzzle facts configurable. REF_02 and REF_03 require on-site evidence. Never invent a survey result. Keep rain outside the Cathedral. Implement the designated Cathedral encounters, including the M27 main-door breach and M29 indoor FPS siege. Scope combat to the active encounter and restore ordinary exploration on exit.
- Follow the current TypeScript, Three.js and Vite patterns. Preserve WebGL 2 fallback, reduced motion and the dry path. Keep Spanish labels consistent. Avoid dependency and lockfile changes unless explicitly in scope.

## Streets and houses

Rodrigo adopted `world-builder` on 26 December 2026 for everything new.

- **New streets and their houses are data.** Write records in [content/streets](content/streets/README.md). `packages/world-builder` plans them and `src/dataStreets` connects them to the game. When a street needs something the data cannot say, add it once for every data street. Do not write a module for one street.
- **The older method is legacy.** It covers the street plans and house rules in `src/bolivar`, `src/villalba`, `src/marina`, `src/chili`, `src/jerusalen`, `src/moran`, `src/grau`, `src/crossStreets` and `src/northPilot`. Fix defects there and open a rail for a data street. Add no streets or houses to it. Move a legacy street to data only with a card of its own, when it needs a large change anyway.
- **Shared drawing is not legacy.** Data streets use `drawStreets` in `src/jerusalen/street.ts`, the house types in `src/northPilot/houses.ts`, the ground in `src/bolivar/net.ts`, `src/paving` and `src/houseKit`. Keep them working for both.
- Landmarks, bridges, the river and interiors stay modelled in code or Blender.

## Tests

Waiting for tests was the slowest part of the work, so each check has its moment.

| When | Run |
| --- | --- |
| While coding | The test file of what you change, or `npm run test:changed` |
| **Checks for one card**, before the handoff of a runtime change | `npm run test:changed`, then `npm run test:smoke` |
| A batch: before every push, or after about five merged cards | `npm test` once, on main, by the coordinator |
| End of a roadmap | `npm test`, the full comparison of speed, and pictures |

1. `test:changed` lists what it leaves out. Run a slow or browser test from that list by name when your card changes what it checks. When it finds no test for a file, name the check that you did instead.
2. Never run the full suite for a variant, for a document or a second time for the same code. A card asks for it only when it changes the build, the lockfile, the renderer's start or the test tools, and says so in its acceptance.
3. When the full suite fails, run the failed file alone. If it fails again, find the card of the batch with `git bisect` and that one file. If it passes, record it as unsteady and open a card for it. Do not repeat the suite until it is green.
4. Measure speed only when the card is about speed, or when a check or a player notices that something is slower. Compare ideas with one quick round each. Run five rounds only for the version that you hand off, and one control.
5. Stop measuring after three ideas or 30 minutes without a clear gain. Hand off the best version so far and ask Rodrigo if it is worth more. Leave a pause alone when a player will not notice it.
6. Browser tests, pictures and timings wait in [one queue](tasks/PARALLEL.md#1-reserve-work-on-main). The quick tests need no turn.

## Verify and hand off

- Run the [checks for one card](#tests). Follow [README.md](README.md) for setup and capture commands. Run `python3 tasks/check.py` for board changes and `python3 tests/test_dispatch.py` for workflow changes.
- Visual changes need matched camera, lighting, renderer and viewport evidence, plus a human-readable critique against the reference. Record bytes and frame cost. Preserve previous captures and exact comparisons. Distinguish headless results from physical hardware measurements.
- Workers run `python3 tasks/dispatch.py scope ID` with their card ID before and after committing. Stage explicit paths, review `git diff --cached --check` and use a commit title beginning with the ID. Return the tested commit, checks, limitations and evidence. Do not merge your own parallel assignment.
- The coordinator reviews and integrates one branch at a time. Close the card only after acceptance passes on the combined build. Report unresolved checks honestly. A green automated comparison alone cannot approve visual quality.
