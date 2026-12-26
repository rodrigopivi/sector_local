# Parallel work guide

[Agent entry point](../AGENTS.md) · [Board conventions](README.md) · [Roadmap](ROADMAP.md) · [Ideas](IDEAS.md)

## Ready assignments for the A2P review

These are proposed assignments. Check the live board before claiming anything. The examples use fictional owner slugs.

| Card | Deliverable | Exclusive files beyond its own evidence directory | Consumer |
| --- | --- | --- | --- |
| QA_09 | Reproducible image captures and a diagnosis of the drift | `tools/capture.mjs`, `tests/capture.test.mjs` | ART_03 uses the stable route |
| QA_10 | Cold-start byte accounting with a reusable report | `tools/startup-budget.mjs`, `tests/startup-budget.test.mjs` | ART_03 measures the effect of compression |
| QA_11 | Reference and camera index with gaps and discrepancies | `tools/check-photo-index.mjs` | QA_03 checks playability risks and QA_18 reviews the final photos |

All three can start from the same dry and wet night build. QA_11 uses existing artifacts. QA_10 and QA_09 can write code simultaneously, but schedule timed browser runs separately on the same GPU. Never compare results from different revisions without labeling both. ART_03 waits for QA_09, QA_10 and FX_04. QA_03 also needs QA_11. Do not start gameplay until QA_03 passes.

## 1. Reserve work on main

The coordinator manages one canonical local repository. Linked worktrees share Git refs and have separate files, indexes and build outputs. Independent clones need a single shared coordinator and synchronized claims before assignment. Local checks cannot lock another clone.

Run `python3 tasks/check.py` and read the full card. Ready means dependencies are done, blockers are cleared and any proposed paths are currently available. Older cards without `Writes` still need a scope before assignment. Use explicit files or directory roots separated by commas. Directories include descendants. Use repository-relative paths without wildcards, trailing slashes, parent traversal or symlinks. Reserve tests and evidence as well as implementation. Prefer a small file to a whole module.

For example, to assign QA_09 when it is ready and unclaimed, run the following from a clean coordinator checkout.

```sh
python3 tasks/dispatch.py claim QA_09 iris
git add -- tasks/todo/QA_09_STABILIZE_CAPTURES.md tasks/in-progress/QA_09_STABILIZE_CAPTURES.md
git diff --cached --check
git diff --cached
git commit -m "QA_09 Reserve capture stabilization for iris"
```

The claim command uses Python 3.9+ on macOS or Linux. It checks the board, moves the card, assigns the owner and validates the resulting board under a local lock. A rejected claim restores the original card. The coordinator reviews and commits the move. To specify a missing scope or narrow a planned one, pass for example `--writes 'tools/startup-budget.mjs, tests/startup-budget.test.mjs, tasks/evidence/QA_10'` with the corresponding claim. An override replaces the complete list.

Repeat for other assignments. Commit the entire batch of claims before creating worker branches. Then create the folder of each card from the main checkout. In Codex Desktop, attach that folder to the corresponding chat.

```sh
python3 tasks/dispatch.py start QA_09
python3 tasks/dispatch.py folders
git rev-parse main
```

`start` makes `qa-output/QA_09/work` on the branch `agent/qa_09-iris`, or resumes that branch if the card was shelved. This is the only place for a working copy: see [one task, one folder](../AGENTS.md#one-task-one-folder).

Use a unique branch and worktree per assignment. Never force reuse, reset another branch or remove an active checkout. Each worker runs `npm ci` in its own checkout when Node dependencies are needed. Use separate ephemeral ports and the worker's own dist directory. Keep generated QA output in the ignored `qa-output/` of that checkout.

Browser tests, pictures and timings share one graphics chip. Run each through `~/.codex/worktrees/one-at-a-time.sh COMMAND`, which waits its turn, for example with `npm run test:smoke` or `npm test`. It is a tool, not a working copy, and stays there.

## 2. Send an assignment

Copy this into the worker's task description. Replace every placeholder. Include the actual commit hash and the approved paths from the committed claim.

```text
Owner <slug> • Card <ID> • Base <commit> • Branch <branch> • Worktree <absolute path>
Read AGENTS.md and tasks/in-progress/<file>. Deliver <observable result>.
Write only <files and directories>. Read-only inputs <paths and versions>.
Shared interfaces <names, units and assumptions>. Integration owner <slug>.
Run <specific checks>. Save evidence in <directory>. Return findings and commit.
If blocked, report the smallest needed change and continue other in-scope checks.
```

One agent owns each integration point such as `src/main.ts`, the renderer, shared styles, package files and capture routes. When two features need the same edit, give each worker a separate module and test file. Reserve the wiring for a follow-up card or a single named owner. Document the interface before dispatch. Split cards along verifiable outcomes, never by arbitrary line ranges.

## 3. Work and review

Workers check the assignment with `git show main:tasks/in-progress/<file>`. Keep the claim unchanged during development. From the worker checkout, check scope before staging and after committing.

```sh
python3 tasks/dispatch.py scope QA_09
git status --short
git diff --check
```

The default scope check includes committed changes since the common base, staged and unstaged tracked changes and nonignored untracked paths. Renames count as removal plus addition. The checker uses the active claim from local main and rejects changes to that claim or its reserved paths on main since branching. It cannot detect semantic conflicts, ignored outputs, edits still private to other clones or general runtime regressions. It is a review aid, not a sandbox.

Return a compact handoff in the task thread.

```text
<ID> • <owner> • <branch> • <base SHA> → <tested SHA>
Delivered <result and changed paths>
Acceptance <one result per checkbox, commands and evidence paths>
Risks <untested platforms, uncertainties and shared interface changes>
Next <consumer, follow-up, blocker or proposed idea>
```

## 4. Integrate or release

1. The coordinator checks the exact tested commit on clean main. Run `python3 tasks/dispatch.py scope QA_09 <tested-SHA>`, `git diff --stat main...<tested-SHA>` and inspect the full diff and evidence. Confirm the SHA belongs to the assigned branch. An explicit SHA checks committed changes only.
2. Integrate reviewed work one card at a time using `git merge --no-ff <tested-SHA>`. If changes conflict, preserve both histories and resolve with the affected owners. Recheck scope and tests after any revision. Rerun the [checks for one card](../AGENTS.md#tests) on the combined build, and the board validator. Run `npm test` once per batch, before the push.
3. Only after acceptance, move the card to done, keep its owner, check verified boxes, replace Pending with dated results and commit the card move. Run `python3 tasks/check.py` again before assigning newly available work. Then run `python3 tasks/dispatch.py finish QA_09`. The card is complete when its folder is gone.
4. For scope growth, the coordinator first confirms availability, edits the active reservation on main, validates and commits it. The worker must sync that reviewed claim into its branch and recheck before proceeding. If a path is already reserved, queue the change or create a dependency instead.
5. For a blocker or interrupted session, preserve the worker branch and record the last tested SHA and next step. Keep the reservation until the worker has stopped. The coordinator can then return the card to todo, clear the owner, retain the proposed paths and set a concrete blocker where applicable. Name the kept branch in the card. Validate and commit, then run `python3 tasks/dispatch.py finish <ID>`: it removes the folder and keeps the unmerged branch. Reassignment uses a fresh claim. Review prior work before reusing it.
