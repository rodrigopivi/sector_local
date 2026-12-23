# DCC_22 evidence • Casa del Moral in Blender

**Later change:** [DCC_23](../DCC_23/README.md) placed the carving and the sizes again, from photographs in the public domain only. It also made the wall and the doorway warmer and lighter. The pictures, colours, sources, sizes and file numbers below describe the version of DCC_22.

**The house is ready as a module and waits for the step that opens its corner. Nothing in the game uses it yet.** Its doorway and the arrangement of its street front follow the photographs. The carving is simplified. The side wall and the eastern 8 m of the front are plain, because no open photograph shows them.

![Photographs next to the model, by day and at night, on both renderers](compare.jpg)

![More views](more.jpg)

Photographs in the first picture, from the top: `street` by Valentin Ramirez (public domain), `front` by Estuardo02 (CC BY-SA 4.0), `portal` by Josep M. Gracia (CC BY-SA 4.0). In the second: `door` by Cmonzonc (CC BY-SA 3.0), `patio-door` by Estuardo02 (CC BY-SA 4.0). They are cropped. The two comparison pictures are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Links are in [the reference list](../../../references/casa-del-moral/README.md).

## Where it stands

**South side of Calle Moral, east of Calle Simón Bolívar.** The front looks north. OpenStreetMap has the building with the address Calle Moral 318 (relation 6124283), and the museum's own point lies inside it. Search results also place it at this corner. One of them gives the number as 319, but the plate on the door says 318.

| In plaza metres | x | z |
|---|---|---|
| Corner of the two streets, middle of the road | -176.9 | -188.5 |
| North-west corner of the house | -172.9 | -180.0 |
| Axis of the door, estimated | -156.2 | -180.1 |
| North-east corner | -137.1 | -180.2 |
| Patio | -164.9 to -144.3 | -173.5 to -156.9 |

The map gives a height of 4 m. The photographs give about 6.2 m, and the model follows them.

## Where the sizes come from

| Kind | Parts |
|---|---|
| From the map | Outline of the house, outline of the patio |
| Worked out from photographs | The doorway, from four photographs solved together with the eye at 1.6 m. They agree to about 3 pixels in 960. Windows, spouts and parapet come from `street` alone. The scale rests on the eye height, so all sizes can be off by about 5%. The door's place along the street depends on it, by up to about 1 m |
| Rougher | The arch and the two windows at the back of the patio. Two photographs differ by up to 1 m on where those windows stand |
| Guessed | Roof, thickness of the parapet, depth of the window openings, shape of the passage vault. The night lamps too: no open photograph shows the house at night |

## What is carved and what stays plain

- **Carved, simplified:** the shield with its four quarters, two winged figures, basket with flowers, two columns, four beasts, crossed weapons, the bird and cloth below, the rows of rosettes, the bracket with its small blocks and head, scrolls, the face on the top block, and the leaf bands as plain teeth. Figures were placed by hand on `portal`. The left half is repeated on the right, while the real halves differ a little.
- **Plain although carved in reality:** the panels and bosses over the street windows, the rain spouts, the small leaves of the tops of the posts, the frames of the patio windows, and the relief over the arch inside the patio.
- **Plain because unknown:** the wall on Simón Bolívar, the front east of the first window (8 m), the back, the east side, three walls of the patio apart from the entrance arch.
- **Left out:** the tree, plants, signs, floodlights, the number plate, the niche in the patio, the pattern of the cobbles, the narrow passage shown in another Commons photograph.

Spanish Wikipedia reports an agreement of 2026 to restore the house. The photographs are older (2009 and 2013 where their titles give a year), so colours may change.

## How to place it

```ts
import {house} from '../casaMoral/house'          // draws
import {footprints,fronts,stand} from '../casaMoral/site'  // plain data, no rendering import
scene.add(house(stone,(x,z)=>roadY(z)))            // the ground height is optional, flat by default
```

- `house(stone, ground?)` returns one mesh in plaza metres. The house is level. Its threshold rests on `ground` in front of the door and its walls go 1.5 m deeper.
- `footprints` are `{x,z,width,depth,yaw,top}`. `top` is above the threshold, so add the ground height at the door. The passage is free, and half of the barred gate is shut, as in the photographs.
- `fronts` holds the two building lines. `seen` is false for Simón Bolívar.
- `toPlaza` and `toHouse` convert between the two frames.

**The game's sun never lights this front.** It comes from the south-east, and the front looks north. The third picture in the second sheet shows it. The daylight comparisons use a sun from the north-east, as in the photographs.

## Size

| | |
|---|---|
| File | 402,758 bytes, 103,464 with gzip |
| Triangles | 18,610 |
| Draws | 1, plus one for each shadow pass |
| Vertices | 33,750 |
| Vertex data | 1.57 MB in WebGPU, 1.46 MB in WebGL 2. This is the size of the arrays, not a reading from the driver |
| Textures | None of its own |

**Not measured:** frame time, loading time, driver memory, phones, flicker while the camera moves, and the look in the game itself with its haze, contact shadows and rain.

## Checks

- `node tools/blender/casaMoral/build.mjs` builds twice with the pinned Blender. Both match the packaged file (SHA-256 `b93bb8c2…ef4172c6`).
- `tests/dcc_22.test.mjs`, 7 passed: outline against the map, free way to the patio, footprints, faces turned the right way, no two parallel front surfaces in one place, level on a slope, budget. The type check passes. The full suite was not run, because no game file changed.
- `node tasks/evidence/DCC_22/view.mjs OUT [gl] [night] [game]` takes the pictures from the places in `views.json`, in headless Chrome on a Mac. `view.html` uses the game's stone and the light values of Amanecer and Noche.

## Weak points

- The beasts and the bird read as rounded shapes from close by. From the pavement across the street the tympanum reads as in the photographs, only less dense.
- The rosettes have sharper petals than the real ones, and the tops of the posts are squarer.
- The stone blocks are more regular and more speckled than the real, patched wall. The red of the patio is deeper than in the photographs.
