# CORE_58 — Count only the shapes of the mission

Milestone: A3
Depends on: ENG_10, CORE_57
Priority: optional
Owner: unassigned
Writes: tests/eng_10.test.mjs, tasks/evidence/ENG_10/mounts.mjs, tasks/evidence/CORE_58
Blocked by: none

## Outcome

The test that missions leave nothing behind fails now and then with one shape too many. It probably counts a passer-by of the crowd who is drawn for the first time during the count. See the evidence of CORE_57.

## Acceptance

- [ ] A failing run shows which shape is the extra one.
- [ ] The test waits for the game's own shapes, or leaves them out, and still finds a mission that keeps one.
- [ ] 20 repeats on a busy computer pass.

## Evidence and handoff

Pending.
