# ENV_43 — Align crossings, door bases and plaza corners

Milestone: A3
Depends on: ENV_41
Priority: required
Owner: iris
Writes: src/sanFrancisco/furniture.ts, src/sanFrancisco/frontages.ts, src/passageLayout.ts, src/passageDining.ts, src/traversal.ts, tests/sanFranciscoFurniture.test.mjs, tests/sanFranciscoFrontages.test.mjs, tests/streetJoins.test.mjs, tests/passage.test.mjs, tests/elevations.test.mjs, tasks/evidence/ENV_43
Blocked by: none

## Outcome

Fix the second set of defects the user reported on 18 December 2026 (screenshots in `~/Desktop/more_issues`, kept out of the repository):

- Zebra crossings painted across the middle of each San Francisco intersection instead of at the corners, in line with both sidewalks.
- Base courses that run across doorways, leaving a dark wall at the bottom of doors.
- Flicker where the sidewalks continued through the passage mouth (ENV_41) drop flush with the street.
- Plaza de Armas corners where Calle San Francisco and Santa Catalina begin. The outer sidewalks stop and ramp into the cobbles instead of wrapping the corner buildings. Keep every building where it is, as the user directed.

The church's side steps and their sidewalk belong to ENV_42.

## Acceptance

- [x] Each crossing runs across the cross street in line with a sidewalk, curb to curb, on Moral, Ugarte and Zela.
- [x] No base course or plinth crosses a door or shop opening on any San Francisco front or return.
- [x] The passage-mouth sidewalks share no face with the street. Both plaza corners carry continuous sidewalks with a rounded curb, matching the player floor. Matched before and after views on both renderers, plus `npm test`.

## Evidence and handoff

18 December 2026 • 0348847. Crossings run curb to curb in line with both sidewalks on Moral, Ugarte and Zela. Base courses stop at every door and shop jamb. Passage-mouth paving no longer lies flat on the cobbles, and the threshold eases to the district walk. Both plaza corners carry a sidewalk round the corner building on a rounded curb, with the buildings unchanged. New furniture, doorway and corner tests fail on the previous main. Coplanar scan clean. npm test 398/398 parallel and serial. Entry bundle +1,643 B. Headless only. Merged at the user's request while the coordinator was away. Side steps and their sidewalk follow in ENV_42. [Evidence and limits](../evidence/ENV_43/README.md).
