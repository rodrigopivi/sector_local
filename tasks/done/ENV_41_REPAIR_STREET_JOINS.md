# ENV_41 — Repair floating trim, flicker and the passage crossing

Milestone: A3
Depends on: none
Priority: required
Owner: iris
Writes: src/sanFrancisco/frontages.ts, src/sanFrancisco/route.ts, src/cathedral.ts, src/terraces.ts, src/passageLayout.ts, src/passageDining.ts, src/traversal.ts, src/rain.ts, tests/sanFranciscoFrontages.test.mjs, tests/streetJoins.test.mjs, tests/elevations.test.mjs, tests/passage.test.mjs, tasks/evidence/ENV_41
Blocked by: none

## Outcome

Fix the defects the user reported on 18 December 2026 (screenshots in `~/Desktop/issues`, kept out of the repository). Repair, without changing step heights or the building inventory:

- Floating cornices on single-storey sillar fronts, which stop 1.1 m short of their cornice.
- Dark slab ends showing as holes at corners and above lower neighbours, and returns whose cornice, band and eaves start up to 2 m behind the corner.
- Cathedral end-arch footings that overhang the top platform and float above the side flights and the east ramp.
- Flicker on the Cathedral's top step, where the model's floor slab shares the riser plane.
- Flicker on the passage-corner wall, where the San Francisco seam box shares the passage building's end face.
- Passage paving that runs across Calle San Francisco. The street and both sidewalks continue through the passage mouth, which opens onto the left sidewalk.

Stair heights are outside this card (ENV_42).

## Acceptance

- [x] Every San Francisco front is closed from its plinth to its cornice, and returns continue cornices, bands and eaves around each corner. No dark slab ends face the street.
- [x] No coplanar duplicate faces remain at the Cathedral front, its end arches or the passage corner. The end-arch footings reach the ground beneath them.
- [x] The street, curbs and both sidewalks continue through the passage mouth on the rendered paving, the player floor, rain and resident routes. Matched before and after views on both renderers, plus `npm test`.

## Evidence and handoff

18 December 2026 • 24c25a5. Single-storey sillar fronts reach their cornice. Slab ends are capped and return trim, eaves and the modern roof slab turn every corner. Cathedral end-arch footings reach the plaza, and the model floor no longer shares the top riser. The passage seam sits behind the end wall. A live-scene coplanar scan is clean at all three. Calle San Francisco keeps its cobbles, curbs and both sidewalks through the passage mouth on paving, floor and resident routes. New street-join and façade-closure tests fail on the previous main. npm test 394/394 run serially. In the parallel run, the intermittent Caminar browser startup timed out, as unmodified main did the same afternoon. Entry bundle +706 B. Headless only. Merged at the user's request while the coordinator was away. Step heights follow in ENV_42. [Evidence and limits](../evidence/ENV_41/README.md).
