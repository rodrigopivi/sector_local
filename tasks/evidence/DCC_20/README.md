# DCC_20 evidence • The church of San Francisco in Blender

**The square now has its stone buildings.** The model replaces the plaster church, and also the invented houses on the north and west sides of the garden. Add `?sanfrancisco=old` to see the earlier look.

![Photographs and the game from similar places](compare.jpg)

Photographs by Draceane, Pitxiquin and Diego Delso, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped. This comparison picture has the same licence. The camera positions were matched by eye.

![Before and after, by day, on both renderers, and at night in rain](before-after.jpg)

## Which building is which

The card expected the Third Order to be the front in `garden.jpg`, with the wooden arched door and the latticed windows. The photographs say otherwise:

| Building | Place in the game | Photograph |
|---|---|---|
| Church and tower | On the forecourt, facing Zela | `portal`, `front`, `gable`, `belfry` |
| Convent block with the museum door | East side of the forecourt | `front`, `convent-door` |
| Nave with its side door | East of the garden | `side` |
| Third Order, with the carved front | North end of the garden | `third-order`, `steps` |
| Low building dated 1804, with latticed windows | West side of the garden | `garden` |

All five are modelled. "El Fierro", the name used in the code for the last one, comes from general knowledge and is not confirmed by these photographs.

## Read from photographs, estimated or plain

- **Read from photographs:** proportions of the brick doorway (about 104 px to the metre, with the church's mapped width as the scale), windows, gable, belfry, and the order of openings on each front. The belfry fits the height of 24 m that the game already used. These are estimates, not a survey.
- **From the map:** the church outline (OpenStreetMap, as in REF_06). `references/expansion/osm.json` holds no buildings, so it could not check it.
- **Placed by estimate:** the doors of the Third Order and of El Fierro along their walls, by several metres. All depths, roofs and backs.
- **Repeated or completed:** the right third of the open storey of El Fierro, hidden by a tree in the only photograph, mirrors the left. Its windows and doors repeat along the wall. The east half of the Third Order repeats its windows and buttresses.
- **Plain although carved in reality:** the round relief with two friars, the leaves on the two piers and the small ornaments of the Third Order. The tower saints are simple figures.
- **Left out:** the raised steps and railing in front of the Third Order, the year 1804, signs and lamps.

The brick doorway has one ring of radiating bricks, no flowers and no keystone, as QA_32 asked. Its outer door is visible in `gable.jpg` and `front.jpg`: planks with rows of studs.

## Where it still differs

- The nave stands about 7 m behind the tower's garden face, as mapped. In `side.jpg` its wall and buttresses come much closer to that face. Moving it would narrow the platform where people walk.
- Between the front and the convent block the game has 7 m of plain wall. In the photographs the two almost touch.
- The garden's trees hide much of the Third Order and El Fierro from some places.
- At night the glow on the walls is drawn in the material. It flattens the brick relief a little and does not light the paving.

## Collision and routes

Heights, steps, ramp, rails, statue and residents' routes are unchanged. Both looks share the same footprints. **One footprint was removed:** the 3.4 by 0.3 m box of the invented arch to the right of the front, because that arch no longer exists. Pilasters of El Fierro stand out up to 20 cm in front of their footprint, less than a walker's radius.

## Size

| | Before | After |
|---|---|---|
| Model file | none | 576,099 bytes, 146,295 with gzip |
| All scripts of the test build | 2,930,237 bytes, 908,673 with gzip | 3,510,808 bytes, 1,058,407 with gzip |
| Triangles of the model | none | 30,002 |
| Triangles of the whole district | 647,558 | 659,208 |
| Vertex data of the district | 15.27 MB | 16.83 MB |
| Draws from the corner of Zela, all passes | 242 | 240 |
| Draws facing the Third Order, all passes | 199 | 197 |
| Triangles from the corner of Zela, all passes | 4,102,825 | 4,149,291 |

"Before" for triangles, data and draws is the same build with `?sanfrancisco=old`. The counts were equal on WebGPU and WebGL 2. Vertex data is the size of the arrays, not a reading from the driver.

**Not measured:** frame time, phones, laptops, driver memory, loading over a network, and flicker while the camera moves.

## Checks

- `node tools/blender/sanFrancisco/build.mjs` built the file twice with the pinned Blender and matched the packaged one (SHA-256 `d0d85754…ce513d2d`).
- `tests/dcc_20.test.mjs`, 7 passed: no face shows its back in the sampled views, no two surfaces share a plane at the doors and main walls, plain brick ring, open belfry, fronts on their lines, same footprints for both looks, file budget.
- The 27 test files closest to this district were run one by one and pass. `traversal` needs a normal build in `dist` and `art_22` needs two minutes. The full suite was not run.
- `sanFranciscoChurch.test.mjs` was adjusted to the new sizes: the belfry arch is 2.24 m wide and the door 2.66 m.
- Pictures were checked by day and at night on WebGPU, and by day and in night rain on WebGL 2, in headless Chrome on a Mac.
