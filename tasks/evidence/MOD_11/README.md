# MOD_11 — Streets, crossings, ramps and stairs

24 December 2026. `buildStreets` in `packages/world-builder` makes roads, kerbs, sidewalks, corners, stairs and walking paths from lines and widths.

![Plan of the invented town](town.svg)

The town of the test: a street that falls 6 %, one that crosses it at an angle, a lane without sidewalks with stairs (red), and a bridge above. Green lines are walking paths, blue ones cross a road.

## Checks

`tests/mod_11.test.mjs`, 7 tests:

- **Joins.** No two pieces lie on each other. The road of a crossing is met all round by its arms and corners. Three walks across a crossing, one of them also backwards, always have ground, without a jump of 20 cm.
- **Both directions.** Drawing a street the other way round gives the same ground within 3 cm, and the same stairs within 1 cm.
- **Widths.** The sidewalk stands 14 cm above the road and ends where it should.
- **Stairs.** Even steps between 10 and 20 cm. A way without stairs is found when there is one, and not when there is none.
- **Two heights.** Under and on the bridge each floor has its own name and surface, and no path leads from one to the other.
- **Refusals** name the street or the stairs.

## Limits

- **Steep corners.** Where a street of 6 % crosses a nearly level one, a sidewalk corner takes up the difference: up to 24 % over 1.5 m here. Each path says how much it rises, so a route can avoid it. Real crossings are flattened by their builders; an author must do that in the lines.
- Streets meet only in a shared point of their lines. Two lines that cross without one are not noticed.
- Stairs take the whole width. Ramps beside stairs need a street of their own.
- The game does not use this yet, so there is no old copy to remove. Looks were judged only in the plan.

Own work, no data of Arequipa.
