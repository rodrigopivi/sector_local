# Floating trim, flicker and the passage crossing

[Card](../../in-progress/ENV_41_REPAIR_STREET_JOINS.md) · [Frontages](../../../src/sanFrancisco/frontages.ts) · [Passage layout](../../../src/passageLayout.ts) · [Cathedral](../../../src/cathedral.ts) · [Tests](../../../tests/streetJoins.test.mjs)

The user reported nine screenshots on 18 December 2026. They are kept outside the repository. Each defect below was reproduced in the game at a matched pose, traced to its source and fixed. A scan of the live scene for coplanar faces confirmed the two flickers.

| Report | Cause | Fix | Before | After |
|---|---|---|---|---|
| Roof trim floating above sillar walls (screenshots 1, 3, 9) | Single-storey sillar fronts drew their wall only to the top of the openings, 1.1 m below the cornice. | A plain coursed band carries the wall up to the cornice. | [Before](views/before-cornice.jpg) | [After](views/after-cornice.jpg) |
| Holes at corners and above lower neighbours (3, 9) | The dark backing slab behind the openings showed its end faces. Returns started their cornice, bands, plinth and eaves up to 2 m behind the corner. | The slab ends are closed in the wall colour. Return trim starts where the front's run ends, so it turns each corner unbroken. The modern corner's roof slab now wraps the corner too. | [Before](views/before-corner.jpg) | [After](views/after-corner.jpg) |
| Eaves that don't meet (2) | Same return offset as above. | Same fix. | [Before](views/before-eaves.jpg) | [After](views/after-eaves.jpg) |
| Cathedral columns floating (4, 6) | The footings of the end-arch columns project 1.8 m past the top platform, so they hung over the side flights and the east ramp. | The footings now reach the plaza. Collision for those piers already ran full height. | [Before](views/before-footingWest.jpg) | [After](views/after-footingWest.jpg) |
| First Cathedral step flashing (5) | The model's floor slab ended exactly at the top riser, 1 cm under the tread, so the two front faces shared a plane. | The slab is kept 10 cm back from the riser and 1 cm below the tread. | [Before](views/before-step.jpg) | [After](views/after-step.jpg) |
| Wall flashing at the passage entrance (7) | The San Francisco seam box shared the passage building's end face at X 58 and its roof plane. | It is moved 2 cm behind the end face and below the roof. | [Before](views/before-seam.jpg) | [After](views/after-seam.jpg) |
| Passage paving cutting across Calle San Francisco (8) | The lane paving ran from wall to wall across the street. | Cobbles, curbs and both sidewalks continue through the mouth (below). | [Before](views/before-mouth.jpg) | [After](views/after-mouth.jpg) |

More views: [mouth at eye height](views/after-mouthLow.jpg) ([before](views/before-mouthLow.jpg)), [east footing and step edge](views/after-footingEast.jpg) ([before](views/before-footingEast.jpg)). WebGL 2 copies use the `before-gl-` and `after-gl-` prefixes.

## The passage mouth

Between Z −127 and the lane's north ramp:
- **Cobbles:** Calle San Francisco keeps its cobbles at street level between the curb lines, X 60.1 to 69.5.
- **Far sidewalk:** it stays raised 9.5 cm with its coping and drops flush at Z −127, mirroring the district's first section.
- **Near sidewalk:** it carries the passage threshold, at lane level, to a sloped 4.5 cm curb.

The rendered paving, the player floor (`passageFloor`) and the residents' routes all use these heights, so feet and shoes follow them. Rain drops north of Z −127 still stop at the plaza grade, as before.

Santa Catalina's crossing at the west end is unchanged; the report covered San Francisco only.

## Checks

- `tests/streetJoins.test.mjs` (new) covers four things:
  - paving and floor agree across the mouth;
  - cobbles, curbs and sidewalks keep their levels with no riser;
  - the Cathedral platform shares no face with the model, and the footings reach the plaza;
  - the seam stays inside the corner.
- `tests/sanFranciscoFrontages.test.mjs` adds a closure test:
  - 6,338 street rays must stop within the backing slab at every height below the cornice;
  - downward rays must find trim over the first 2 m of every return.

  Against the old code, 193 rays pass through a wall. The existing check for coplanar duplicates and its 22,000-ray grid stay clean.
- `tests/passage.test.mjs`: the sprint test now expects San Francisco to stay at cobble level through the mouth instead of climbing onto the lane paving.
- **Mutation checks.** Each new test fails on `main` and passes on the branch.
- **Coplanar scan** of the live scene (`qa-output` script): no shared faces remain at the Cathedral front, its end arches or the passage corner. Small pre-existing ties inside the open iron gate leaves and inside the nave are unchanged.
- **`npm test`:** passes 394/394 when the files run one at a time ([serial log](npm-test-serial.txt)). In the default parallel run, one browser test ("Caminar accepts keyboard and touch") timed out waiting for the canvas twice ([parallel log](npm-test-parallel.txt)). It passed in isolation twice and in the serial run. A parallel run of unmodified `main` at the same time failed three other browser tests the same way. ENV_38 also recorded this test as intermittent under load. QA_20 should keep watching it.
- **Board and scope checks:** pass.

## Cost

- **Entry bundle:** grows from 1,133,624 to 1,134,330 bytes (+706, +234 gzipped).
- **Assets:** none added.
- **Draws:** not measured. The extra boxes merge into existing meshes, so no new draw calls are created.

Views were captured headless at 960 × 600 with seed 33, the clear morning preset and low texture mode, on WebGPU and WebGL 2 ([views.mjs](views.mjs)). They are still images: the coplanar scan, not the screenshots, shows that the flicker is gone. No physical device was tested.

## Limits and next step

- Step heights are unchanged. Raising the Cathedral flight and wrapping the San Francisco atrium in taller steps is ENV_42.
- The arches and moulded heads are still stepped boxes, as in ENV_34.
