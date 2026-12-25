# GEN_56 — Let the route search climb steps and go further

Milestone: A3
Depends on: ENG_04
Priority: optional
Owner: unassigned
Writes: src/residents/navigation.ts, tests/gen_56.test.mjs, tasks/evidence/GEN_56
Blocked by: none

## Outcome

[ENG_04](../evidence/ENG_04/README.md): the search of GEN_51 refuses steps above 9 cm and gives up after 20,000 squares, so it finds neither the door of the church nor a bench half a kilometre away. Give `createNavigation` both numbers as options, with the values of today as defaults. Streets should cost more and paths of the park less, so that nobody cuts across the lawn. ENG_13 and the escort of SZ_06 can use it.

## Acceptance

- [ ] The four residents of the plaza walk as before.
- [ ] The church door and the far bench of ENG_04 are found, and unreachable places are refused.
- [ ] Time of a search before and after.
- [ ] Run npm test.

## Evidence and handoff

Pending.
