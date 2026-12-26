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

- [x] `npm run test:changed` picks tests from the changed files, says what it leaves out, and never passes silently when it finds none.
- [x] `npm run test:smoke` starts the game, walks and rides in a browser, and fails on a broken game.
- [x] Times of both and of the full suite are measured.
- [x] The rules are in AGENTS.md and no waiting card asks for the full suite by itself.
- [x] Run npm test once.

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/QA_36/README.md) • One card now takes about 50 s of quick tests and 19 s in the browser, against 4 to 6.5 minutes for the full suite. The choice missed none of 7,616 recorded pairs of test and source file. Two broken games were found. Full suite once: 1,406 passed, 7 skipped. Rules in AGENTS.md, 46 waiting cards updated. Next consumer: every card.
