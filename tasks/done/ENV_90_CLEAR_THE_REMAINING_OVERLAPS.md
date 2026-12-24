# ENV_90 — Clear the remaining surfaces that lie in the same place

Milestone: A3
Depends on: ENV_89, DCC_26
Priority: optional
Owner: iris
Writes: src/arcadeBuilding.ts, src/barriers.ts, src/streets.ts, assets-source/blender/architecture/puenteBolognesi, src/jerusalen/street.ts, src/northPilot, src/chili, src/puenteBolognesi, src/portales.ts, src/santaCatalina, src/villalba, src/sanAgustin, src/marina, src/bolivar, src/bridge, src/crossStreets, src/sanFrancisco, src/interiors/doors.ts, tools/ground, tests/env_90.test.mjs, tasks/evidence/ENV_90
Blocked by: none

## Outcome

ENV_89 fixed the flicker in Rodrigo's pictures. Its search, `tools/ground/coplanar.mjs`, then found the same fault in many places nobody had photographed. Go through that list and clear what a player can see.

Start with these, largest and closest to the player first:

1. The arcades of the square: Municipal, Flores and San Agustín, about 370 m².
2. Calle Santa Catalina and the arches of Villalba, about 100 m².
3. The enclosures of Simón Bolívar and the climbs. DCC_26 suggests an untested change for `enclose()` in `src/bolivar/build.ts`: `size+.09` and a depth of `.86+.024*(i%2)`.
4. The window bars in `src/sanFrancisco/frontages.ts`, 4 mm from the frame: `-.274` to `-.26`, untested.
5. Café, barriers, and the bases that lie on the paving.
6. Houses and ground beyond the bridges, where they show from a street.

The Cathedral belongs to DCC_27. DCC_25 will model the arcades again, so keep changes there small.

## Acceptance

- [x] The list before and after, by place. What stays has a reason: same colour, out of reach, or not visible.
- [x] Pictures from two positions a few centimetres apart at the ten largest visible places, before and after.
- [x] No change to collision, routes, lamps or signs. Memory and triangles do not grow by more than 1 %.
- [x] Day and night on both renderers. State whether a phone was used. Run npm test.

## Evidence and handoff

Tested at 0f4523a. See [the evidence](../evidence/ENV_90/README.md). No phone was used.
