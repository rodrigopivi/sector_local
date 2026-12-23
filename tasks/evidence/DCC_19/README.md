# DCC_19 evidence • Convent of Santa Catalina in Blender

**The street side of the convent is now a Blender model and replaces the old boxes. It uses fewer triangles and less memory than before, in the same number of draws.** Add `?convent=old` to the address to see the old look.

![Photograph, before, after in WebGPU and after in WebGL 2](compare.jpg)

![More photographs next to the model](more.jpg)

![The street at night](night.jpg)

Photographs, from the top. First picture: church, dome, corner, entrance, coping, dome-north. Second picture: belfry, street, nave-north, bay, roof, corner-north. Third picture: night. They are by Pitxiquin (CC BY-SA 4.0), except corner by Frans-Banja Mulder (CC BY 3.0), dome-north by Christian Monzón Cárdenas (CC BY-SA 3.0), roof by Pierre André Leclercq (CC BY-SA 4.0) and night by Edwin Fernandez Puertas (CC BY-SA 4.0). Links are in [the reference list](../../../references/santa-catalina/README.md). Camera places were matched by eye.

## What it is

- [The script](../../../assets-source/blender/architecture/santaCatalina/convent.py) uses the helpers of La Compañía and builds [convent.json](../../../src/santaCatalina/convent.json).
- [convent.ts](../../../src/santaCatalina/convent.ts) places it. Stone courses, pale joints, holes and damp are drawn by the shader, not by triangles or photographs.
- From south to north: corner wall, visitor arch with the saint, belfry, church with buttresses and rounded shoulders, side door, domed end, lower rooms, long wall with a sloped shoulder, lower wall to the corner of Zela.
- At night warm lamps light the foot of the walls, the belfry and the dome, as in the night photograph. This is drawn in the shader. No light was added.
- Patio furniture, tree, lanterns, street lamps and benches are the old ones. The patio walls are now all red, and the far wall has two arches.

## Where the sizes come from

| Kind | Parts |
|---|---|
| From the map (OpenStreetMap) | Where the church and the domed end begin and end along the street, and the lower rooms next to them |
| Estimated from photographs | All heights, buttress positions and widths, belfry, dome, windows, door, arch, the raised panel and the half round on the long wall. Eye height was taken as 1.6 m. Heights worked out from two or three photographs differed by up to about 15% |
| Fitted to the game | The arch is as wide as the existing way in. The patio is larger and deeper than the real one, so its arches look smaller through the entrance |
| Plain or simplified | The saint is a simple cloaked figure with lilies. Carved tops of the belfry posts, the two panels beside its windows and the rough strips beside the saint are plain. The iron cross has no scrollwork |
| Guessed | High windows in the last two bays were left out because no open photograph shows them clearly. The west side, the back of the church and roofs behind the walls are plain. The end of the high wall and the small door near Zela are placed by eye. The spacing of the night lamps is even |

## Outline

The walkable outline, collision, names, routes and rain rules did not change. Buttress faces stand on the old building line. The walls between them stand back up to 1.5 m, with pavement in the gap, and the player still stops at the old line.

- The map puts the church front 2 to 3 m further east than the game does. The whole west side of the street has this offset, so it was not corrected here.
- The plain end wall across Ugarte reached 2.5 m into the patio. It now stops at the convent wall. The one across Zela stops at the convent wall too. Neither is on the walkable area.
- The way in behind the arch is open to the sky now, as in the photograph. No rain falls on those 6 m yet, because an existing test asks for a roof there.

## Size

| Calle Santa Catalina, whole street | Before | After |
|---|---|---|
| Draws | 21 | 21 |
| Triangles | 205,352 | 182,833 |
| Vertex data | 14.81 MB | 12.62 MB |

The convent itself is 10,965 triangles and 0.72 MB in one draw, plus one for each shadow pass. The file is 229,756 bytes, 61,204 with gzip. Numbers are the same in WebGPU and WebGL 2. Vertex data is the size of the arrays sent to the graphics card, not a reading from the driver.

**Not measured:** frame time, loading time and phones. The stone shader does more work for each pixel than the old one, so a phone check is worthwhile.

## Checks

- `node tools/blender/santaCatalina/build.mjs` builds twice with the pinned Blender. Both match the packaged file (SHA-256 `4469ee67…2aeb7f`).
- `tests/dcc_19.test.mjs`: 6 passed. Position against the map, no gap at the foot of the walls, nothing in the street or the way in, faces on every side of free-standing parts, patio reachable, budget.
- The 12 test files that use `src/santaCatalina`: 82 passed, 0 failed. The type check passes. The full suite was not run.
- Looked at by day, at night, in rain, close, far and from above, in WebGPU. By day and on the night street view in WebGL 2.
- `node tasks/evidence/DCC_19/pairs.mjs DIST OUT` takes the pictures from the places in `views.json`. `count.mjs DIST` counts. Both need a build from `tasks/evidence/CORE_25/phone.mjs`.

## Weak points

- The joints and blocks are more regular than the real, patched walls. The game's low sun makes the stone warmer than in the grey photographs.
- The dome and its corners were compared from the north and north-east only.
- Street lamps of the game stand in front of the side door and the lower rooms.
