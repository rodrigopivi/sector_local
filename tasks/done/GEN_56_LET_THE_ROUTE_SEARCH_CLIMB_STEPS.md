# GEN_56 — Let the route search climb steps and go further

Milestone: A3
Depends on: ENG_04
Priority: optional
Owner: mason
Writes: src/residents/navigation.ts, tests/gen_56.test.mjs, tasks/evidence/GEN_56
Blocked by: none

## Outcome

[ENG_04](../evidence/ENG_04/README.md): the search of GEN_51 refuses steps above 9 cm and gives up after 20,000 squares, so it finds neither the door of the church nor a bench half a kilometre away. Give `createNavigation` both numbers as options, with the values of today as defaults. Streets should cost more and paths of the park less, so that nobody cuts across the lawn. ENG_13 and the escort of SL_06 can use it.

## Acceptance

- [x] The four residents of the plaza walk as before.
- [x] The church door and the far bench of ENG_04 are found, and unreachable places are refused.
- [x] Time of a search before and after.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `f8e7a6a`: npm test 1459 pass, 7 skipped, 0 failed. [Evidence](../evidence/GEN_56/README.md). `createNavigation` takes the highest step, the number of squares and a cost of the ground; without them it is as before. Both missed goals of ENG_04 are found, 58 m to the church door and 503 m to the bench. 3,000 searches and three lives of four minutes are identical for the residents. **Nothing in the game uses the options yet**: they are kept because the escort of SL_06 and the later navigation package need them. SL_06 should search by stretches (500 m take about 30 s at 60 squares a frame) and look at the feet on steps. Measured in Node only.
