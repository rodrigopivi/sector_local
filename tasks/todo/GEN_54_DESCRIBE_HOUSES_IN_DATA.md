# GEN_54 — Describe houses in data files

Milestone: A3
Depends on: CORE_40, GEN_60
Priority: optional
Owner: unassigned
Writes: content/streets, src/dataStreets, src/northPilot/houses.ts, src/jerusalen/street.ts, tools/streets, tests, tasks/evidence/GEN_54
Blocked by: none

## Outcome

Put real houses in their places. `world-builder` already takes a `house` record for one lot, with style, floors, height, wall colour, entry and single openings, and a `lot` record for a front of a chosen width. The game follows style, floors, height, colour and door. It still chooses the windows, balconies and shops itself, so single openings do not show. Close that gap in `src/dataStreets/build.ts` and the shared drawing, and place the first houses after photographs.

Rewritten on 26 December 2026, when Rodrigo adopted `world-builder`. No second format for houses: the earlier plan of `content/houses` is dropped. The first houses go on Sucre, Palacio Viejo or Cruz Verde. A house on a [legacy street](../../AGENTS.md#streets-and-houses) needs its own card. Rodrigo brings the photographs and says where each house stands.

## Acceptance

- [ ] Doors, windows, shops and balconies of a `house` record show in the game. Without new records every street is identical to today (geometry hash). One record changes that house and no other.
- [ ] A tool lists the lots of a data street with IDs and positions, and prints the current choice as a record to start from.
- [ ] Mistakes are named with file, record and reason. Each record says whether it comes from a photograph or is a guess. No real business names or faces. Private photographs stay out of version control.
- [ ] Set about five real houses from photographs by Rodrigo or with an open licence, and compare pictures from the same position.
- [ ] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pending.
