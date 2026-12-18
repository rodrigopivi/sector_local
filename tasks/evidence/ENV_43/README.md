# Crossings, door bases, passage flicker and plaza corners

[Card](../../in-progress/ENV_43_ALIGN_CROSSINGS_AND_CORNERS.md) · [Furniture](../../../src/sanFrancisco/furniture.ts) · [Frontages](../../../src/sanFrancisco/frontages.ts) · [Passage layout](../../../src/passageLayout.ts) · [Tests](../../../tests/streetJoins.test.mjs)

These are the user's second report on 18 December 2026. The screenshots are kept outside the repository. The church's side steps and their sidewalk belong to ENV_42.

| Report | Cause | Fix | Before | After |
|---|---|---|---|---|
| Zebra crossing not at the street corner (screenshots 3, 9) | Stripes were painted 2.65 m either side of the street axis, between the planters. | Each crossing runs across the cross street in line with a sidewalk, curb to curb. The wide right sidewalk carries two bands. This applies on Moral, Ugarte and Zela. | [Moral](views/before-moral.jpg), [Zela](views/before-zela.jpg) | [Moral](views/after-moral.jpg), [Zela](views/after-zela.jpg) |
| Wall at the bottom of doors (2, 8) | The base course ran across every opening. On the pink pointed house it is 1.3 m of basalt. | The base stops 3 cm outside each door and shop jamb, clear of frame faces. | [Pointed](views/before-pointedDoor.jpg), [sillar](views/before-sillarDoor.jpg) | [Pointed](views/after-pointedDoor.jpg), [sillar](views/after-sillarDoor.jpg) |
| Sidewalk flashing outside the passage (4, 7) | Where the ENV_41 sidewalks met the street flush, their paving lay exactly on the cobbles. | Flush triangles are dropped. The threshold side now eases over 2 m to the district's first section instead of flattening onto the cobbles. | [Before](views/before-mouthFlush.jpg) | [After](views/after-mouthFlush.jpg) |
| Plaza corners of San Francisco and Santa Catalina (5, 6) | Each outer sidewalk ramped into the cobbles at the plaza edge. | The sidewalk turns the corner building on a 1.9 m quarter-circle curb and runs along the plaza face to the closed side street. The buildings stay where they are, as the user directed. | [East](views/before-eastCorner.jpg), [west](views/before-westCorner.jpg) | [East](views/after-eastCorner.jpg), [west](views/after-westCorner.jpg) |

Also captured: [the east street from the plaza](views/after-eastStreet.jpg) ([before](views/before-eastStreet.jpg)). WebGL 2 copies use the `before-gl-` and `after-gl-` prefixes.

The rendered paving, the player floor and residents share the corner heights (`cornerWrap`). The paving follows the curved curb on a 10 cm grid, which stays within 1.5 cm of the floor on the curb slope.

## Checks

New tests, each failing on the previous `main` and passing here:
- `tests/sanFranciscoFurniture.test.mjs`: every crossing mark lies on a sidewalk line within a carriageway. Both corners of all three crossings run curb to curb.
- `tests/sanFranciscoFrontages.test.mjs`: rays into 60+ doorways pass the wall face. A mutation that restores the continuous base fails this test.
- `tests/streetJoins.test.mjs`: no sidewalk triangle lies flat on the cobbles in the mouth. Both plaza corners are raised along the street face, round the corner and along the plaza face, with a quarter-circle curb. Paving matches the floor, and there is no riser.

Other checks:
- **Coplanar scan:** the live scene shows no shared faces in the passage mouth or at either corner. The only remaining tie is inside the open iron gate leaves; it predates ENV_41 and is not the reported patch.
- **`npm test`:** passes 398/398 both in the default parallel run ([log](npm-test-parallel.txt)) and file by file ([log](npm-test-serial.txt)).
- **Board and scope checks:** pass.

Before views come from an archived `main` copy with its own Vite cache, so a running dev server keeps its dependency cache.

## Cost

- **Entry bundle:** grows from 1,134,330 to 1,135,973 bytes (+1,643, +762 gzipped).
- **Assets:** none added.
- **Draws:** not measured. The crossing marks stay one instanced batch, and the corner paving merges into the existing sidewalk mesh, so no new draw calls are created.

Views were captured headless at 960 × 600 with seed 33, the clear morning preset and low texture mode ([views.mjs](views.mjs)). No physical device was tested.

## Limits

- The curved curb has no coping stones.
- The ENV_41 kerb-ramp cells keep their small triangle approximation.
- Santa Catalina's own passage crossing is unchanged.
