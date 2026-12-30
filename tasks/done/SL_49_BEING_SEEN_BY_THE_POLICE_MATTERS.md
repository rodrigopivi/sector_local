# SL_49 — Being seen by the police matters

Milestone: B1
Depends on: SL_48
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, src/cities/arequipa/runner.ts, src/walk.ts, src/protagonist.ts, tests/sl_49.test.mjs, tests/sl_40.test.mjs, tests/sl_46.test.mjs, tests/sl_48.test.mjs, tasks/evidence/SL_49, tasks/evidence/SL_40, tasks/evidence/SL_42, tasks/evidence/SL_43
Blocked by: none

## Outcome

The owner stood in front of an officer, heard the whistle and nothing happened. The officer froze for two seconds, and being caught cost nothing. Being seen must be felt at once, and being caught must cost something.

## Acceptance

- [x] An officer who sees the player reacts in the same moment: an arm up, steps towards the player, then a run. Nobody stands still after the whistle.
- [x] Whoever is caught is arrested where they are: they stop, raise their hands, and the officer stands before them and takes a package. No keys move them.
- [x] The backpack holds the four packages and a few spare ones, fewer when harder. Without spare ones the mission starts again with the courier. The card says so before and after.
- [x] Whoever runs at once can still escape on every difficulty, and it takes longer than before on Normal.
- [x] Won on foot and by bicycle, lost to the end and started again. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

See [the evidence](../evidence/SL_49/README.md). Tests of the changed files 172, smoke 3 and the build pass. Not checked: a real phone.
