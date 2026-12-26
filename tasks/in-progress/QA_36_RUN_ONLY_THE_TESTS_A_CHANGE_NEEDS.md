# QA_36 — Run only the tests a change needs

Milestone: A3
Depends on: CORE_58
Priority: optional
Owner: claude
Writes: package.json, tools/tests.mjs, tests, README.md, AGENTS.md, tasks/TEMPLATE.md, tasks/PARALLEL.md, tasks/CITY_IMMERSION.md, tasks/GEOGRAPHY.md, tasks/ENGINE_IMPROVEMENTS.md, tasks/MERCADERES.md, tasks/LOCAL_FILES.md, tasks/todo, tasks/evidence/QA_36
Blocked by: none

## Outcome

Rodrigo asked for less waiting on tests. Every card runs the full suite, often several times, and speed measurements repeat without a limit. Add one command for the tests that a change can break and one for a short check of the game in the browser. The full suite runs once for a batch of cards on main. Write the rules, with limits for speed measurements, and bring the waiting cards in line. No test is removed and the game does not change.

## Acceptance

- [ ] `npm run test:changed` picks tests from the changed files, says what it leaves out, and never passes silently when it finds none.
- [ ] `npm run test:smoke` starts the game, walks and rides in a browser, and fails on a broken game.
- [ ] Times of both and of the full suite are measured.
- [ ] The rules are in AGENTS.md and no waiting card asks for the full suite by itself.
- [ ] Run npm test once.

## Evidence and handoff

Pending
