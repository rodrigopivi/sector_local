# DCC_21 evidence • The church of San Agustín in Blender

**San Agustín is ready as a module: carved front, tower, side walls, roofs and railed forecourt, on its mapped outline.** Nothing in the game loads it yet. It waits for the card that opens its street.

![Photograph, model in WebGPU and model in WebGL 2, six places by day and one at night](compare.jpg)

From the top: front, corner, sucre, tower, above, long-wall, evening. Photographs by Draceane, Whidalgo23, Pitxiquin and Josep M. Gracia, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This comparison picture has the same licence. Links are in [the reference list](../../../references/san-agustin/README.md).

The camera places were calculated from the photographs. In the first row the pillars of the gate are cut away, because the camera stands between them. The last photograph was taken at dusk, and the model is shown at the game's night.

## Where the sizes come from

| Kind | Parts |
|---|---|
| From the map (OpenStreetMap way 247762432) | Outline, width of the front, and the narrower south end |
| Calculated from photographs | Eleven photographs were solved together as cameras, with the mapped width as the scale. Most of the 27 points used fall within 5 pixels in pictures 960 pixels wide, and the worst are 10 to 13 off. This gave the heights, the belfry, the windows and the depth of the forecourt |
| Read from one straightened photograph | Places of columns, mouldings, panels, curls and flowers on the carved front |
| Estimated | All depths on the carved front, details of the side doorway, the railing, and the exact place of the gate pillars |

The front stands 14.4 m behind the street line. The map gives one outline for church and forecourt together. Forecourt plus church measured 59 m from photographs, and the outline is also 59 m, so the two agree.

Main heights: front 12.5 m, long wall 8.4 m, round roof 12.8 m, top of the cross 24.9 m. These are estimates, not a survey.

## What is simplified, plain or left out

- **Simplified:** scrolls, leaves, flowers, shells and the hanging ornaments are simple ridged shapes at the places where the photographs show them. There are fewer than in reality. The two halves of the front are mirrored.
- **Shade:** hollows are darker because the Blender script measures how open each corner of the carved front is to the sky and stores it with the model. It comes from the shapes alone. On top of it the ground of the panels keeps a faint uneven tone, 14% at most, with no pattern.
- **Leaves on the columns:** capitals have two rows of plain leaves. The vines on the lower part of each shaft are three rows of plain leaves.
- **Plain although carved in reality:** the row of small heads under the window (plain studs), the two small saints beside the window (plain panels), faces and figures in the pedestals, pilasters and frieze, the scroll ornament on the dome and the figures on the belfry corners (plain finials).
- **Left out:** the small winged figures over the main arch, low side windows of the red roof, a drainpipe and thin ledges, banner, signs, bells, the iron leaves of the gate, stones and planting in the forecourt.
- **Not seen in any open photograph:** the east side and the south end. They are plain. The east side rooms copy the height of the west ones.
- **Not part of this model:** the convent wall with its stair on the east side of the forecourt, and the blue shops on Calle Sucre in front of the narrower end.

## Where it still differs

- In the game's daylight the front faces away from the sun. The stone is pale grey there, but the cornices cast no strong shadows as they do in the sunny photographs.
- The carving reads as separate shapes. The real front is denser.
- Wall blocks are more regular than the real ones.
- The rounded south end of the red roof is estimated from two photographs. The roof looks darker than the real one on its shaded side.
- At night the warm light on the walls is drawn in the material. It does not light the pavement.

## The module

- `church(stone, {height, forecourt})` in [church.ts](../../../src/sanAgustin/church.ts) returns one mesh in plaza metres. `height(x, z)` is flat unless given: the church stands level with the ground at its door, and its foot follows the ground. `forecourt: false` leaves out pillars, low wall and railing.
- [place.ts](../../../src/sanAgustin/place.ts) is plain data: `stand`, `outline`, `footprints`, `railings`, `fronts` and `doors`. Solids are `{x, z, width, depth, yaw, top}`, with `top` measured from the forecourt.

## Second pass after review

- Stone is paler and more neutral, with about a third less contrast from block to block.
- Columns are slightly thicker and stand 12 cm further out, with fuller bases and new capitals. Both cornices reach further over them. The two side niches are 60 cm deep instead of 35, and the window niche 1.4 m instead of 1 m. All of these depths are estimates.
- Panels lost most of their painted darkening.
- The south end of the red roof is rounded.

## Size

| | |
|---|---|
| Model file | 440,760 bytes, 138,832 with gzip |
| Triangles | 31,636 |
| Draws | 1, plus one for each shadow pass |
| Vertex data | 2,999,392 bytes on WebGPU, 2,809,576 on WebGL 2, 65,494 corners |

Triangles and corners are equal on both renderers. The index takes more room on WebGPU. Vertex data is the size of the arrays, not a reading from the driver.

**Not measured:** frame time, loading time, driver memory, phones, and flicker while the camera moves. Distant railing bars form a moiré pattern in still pictures.

## Checks

- `node tools/blender/sanAgustin/build.mjs` built the file twice with the pinned Blender and matched the packaged one (SHA-256 `abf7543d…909a8a`).
- `tests/dcc_21.test.mjs`, 6 passed: outline against the map, no visible back faces in the sampled views, closed roof, sloping ground, solids against the walls and a free way in, budget.
- The type check passes. The full test suite was not run, because no existing file changed.
- `study.mjs` builds the game with the church added in memory, takes the pictures and counts. `compare.mjs` makes the sheet. The game's own files stay as they are.
