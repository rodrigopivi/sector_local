# ENV_89 — Fix the sidewalks, flicker and holes Rodrigo photographed

Milestone: A3
Depends on: CORE_39
Priority: optional
Owner: iris
Writes: src/plaza.ts, src/terraces.ts, src/stone.ts, src/traversal.ts, src/portales.ts, src/arcades, src/passageLayout.ts, src/passageDining.ts, src/crossStreets, src/sanFrancisco, src/santaCatalina, src/mercaderes, src/jerusalen/layout.ts, src/jerusalen/build.ts, src/moran, src/grau, src/bolivar, src/chili, src/villalba, src/marina, src/casaMoral, src/sanAgustin, src/bridge, src/paving, assets-source/blender/architecture/casaMoral, assets-source/blender/architecture/santaCatalina, assets-source/blender/architecture/puenteGrau, tools/blender/casaMoral, tools/blender/santaCatalina, tools/blender/puenteGrau, tools/ground, tools/geo/streets, tests/env_89.test.mjs, tests/geo_05.test.mjs, tests/passage.test.mjs, tests/santaCatalina.test.mjs, tests/streetJoins.test.mjs, tests/mercaderesLayout.test.mjs, tests/crossStreets.test.mjs, tests/bicycle.test.mjs, tasks/evidence/ENV_89
Blocked by: none

## Outcome

Rodrigo took 32 screenshots on 23 December 2026, between 12:48 and 19:42, in `~/Documents/observations_game/`. They stay outside the repository. Later work may have fixed some already, so check each one in today's game first. Fix the rule that causes a fault, and then every place in the city that has the same one, not only the place in the picture.

The places below are guesses from the pictures. Confirm each with its coordinates.

### A. Sidewalk edges and corners

| Pictures | Fault | Likely place |
|---|---|---|
| 12.53.45, 12.56.04, 12.57.06, 12.58.22, 1.02.31, 1.05.33, 1.06.20 | Rounded corners end in steps like a saw, not in a smooth kerb | Crossings of the older streets, the church square of San Francisco, the square |
| 12.51.35, 12.52.06, 1.16.15 | Corners are cut square or stop short, without a rounded kerb | Crossings of the older streets |
| 12.52.47, 1.18.05 | Paving slabs run across the whole street, with a gap in both sidewalks before them | Gate with iron leaves and lamps |
| 12.57.06, 1.08.04, 1.11.11, 1.16.15 | A sidewalk is missing or far too narrow along a house, an arcade or a corner | Crossings, end of the arcades, corner by the convent wall |
| 12.53.45 | The arcade floor ends in a bare edge on the road. The opposite corner is stepped | Corner of the square with the road barriers |
| 1.02.31, 1.05.33, 1.06.20 | Stripes of the pedestrian crossings are broken into steps. The sidewalk by the church steps stops in the middle | San Francisco and its square, two other crossings |

### B. Kerbs and stones where none belong

| Pictures | Fault | Likely place |
|---|---|---|
| 12.54.15 | A kerb lies across the sidewalk | Corner of the Cathedral |
| 1.12.12 | A loose piece of kerb lies on the road | By the balustrade near Puente Grau |
| 1.14.12, 1.19.34 | A kerb runs across the road from one sidewalk to the other | Two streets, one ending at road barriers |

### C. Surfaces that flicker, because two lie in the same place

| Pictures | Fault | Likely place |
|---|---|---|
| 12.50.35, 12.51.00 | Pier beside the door | Convent of Santa Catalina, entrance |
| 12.54.15, 12.55.02 | Foot of the columns against the steps | Cathedral, both ends |
| 1.01.03 | Lower part of a wall | Building by the gardens |
| 7.20.47, 7.26.22, 7.42.05 | Dark base at the corner of a wall | Foot of a climb on La Marina, San Agustín at its last corner |

### D. Holes and pieces that do not meet

| Pictures | Fault | Likely place |
|---|---|---|
| 12.48.06, 12.48.20 | Open gap between two parts of the parapet | Puente Grau |
| 12.49.59, 12.59.55 | Gap in the wall from top to bottom | Convent wall on Santa Catalina |
| 2.26.21, 2.26.34 | Two slits beside the carved door. Windows whose bars stand in front of plain wall or start at the ground | Casa del Moral |
| 7.23.13 | Hole in the ground between two low walls | Service station |
| 7.42.05 | A wall stands alone in front of the corner house | San Agustín at its last corner |
| 12.50.35, 12.51.00 | A thin white line hangs in the arch | Convent of Santa Catalina, entrance |

The doors, windows and bases of the generated houses belong to DCC_26 while that card is open, and the front of the Cathedral to DCC_27.

## Acceptance

- [x] A list with every picture: exact place, cause, and fixed, already fixed or not a fault. The same camera before and after for each.
- [x] A tool goes over every street and reports sidewalks that are missing, end short or have a stepped edge, kerbs across a road, and gaps between walls. It finds the faults above in the old version and none in the new, apart from listed exceptions.
- [x] A tool finds surfaces that lie in the same place in walls, doors and bases of all generated houses and Blender models. None is left at the places in the pictures. DCC_26 clears the houses with their door and window frames, and ENV_90 the rest of the city.
- [x] Walking, cycling, collision, rain and people's routes still work at the corners that changed. Day and night on both renderers.
- [x] Report memory and triangles before and after. State whether a phone was used. Run npm test.

## Evidence and handoff

Tested revision `0f90d88`, together with DCC_26. See [the evidence](../evidence/ENV_89/README.md). No phone was used. Rain was not photographed; its code did not change. ENV_90 goes through the overlaps the search found outside the pictures.
