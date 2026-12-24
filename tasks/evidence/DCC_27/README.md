# DCC_27 • The Blender Cathedral in the plaza

24 December 2026

Rodrigo agreed on 24 December to put the Cathedral of DCC_09 in the plaza. `?cathedral=old` brings back the one built by code.

![Front, east side, door and side arch. Old above, new below](pair.jpg)

![Night](night.jpg)

![Rain](rain.jpg)

## What changed

- `src/plaza.ts` places the outside from `src/cathedralModel` and the same nave as before. Platform, stairs, doors and collision are the same.
- The doors keep their place and width, so the rule that hides wet paving from inside (`src/rainVisibility.ts`) still fits. The arches of the doors are open above, where the old ones had a dark fan.
- The ribs of the vault next to the front were 12 cm longer than the new wall and showed outside as small pale lamps. They now end inside the inner face of the wall, which hides them. This is item 6 of DCC_09: the lamps were never in `src/plaza.ts`.
- At night the feet of the side arches had a hard black edge. The light now fades towards the ground.

## Numbers

Walk of seven streets, Mac laptop, one run each:

| | Geometry MB start / peak / end | Triangles, median | Draws, median / p95 | Frame ms, median / worst |
|---|---|---|---|---|
| Before, WebGPU | 186 / 245 / 232 | 2.97 M | 214 / 385 | 33.3 / 49 |
| New, WebGPU | 168 / 229 / 215 | 2.88 M | 217 / 394 | 33.3 / 54 |
| Before, WebGL 2 | 179 / 235 / 224 | 2.95 M | 214 / 386 | 33.3 / 337 |
| New, WebGL 2 | 161 / 217 / 207 | 2.88 M | 216 / 391 | 33.3 / 376 |

"New" also has the people fix of CORE_41. Frames longer than 100 ms: none on WebGPU; on WebGL 2, 2 before and 5 now.

The outside alone holds 6.0 MB of shapes in place of 37.3 MB (DCC_09). The walk starts at the plaza.

## Tests

Unit: 1,296, of them 1,289 pass and 7 are skipped. Browser: 67 of 68 pass.

The one that fails is the timed key press in `tests/gen_34.test.mjs` (0.04 m, the limit is 0.3 m). It failed in all three full runs of today's branches and passed in both full runs of the version before them. So the pause behind it was measured with `stall.mjs`: five starts of each version in turns, both renderers at once, six busy processes. Longest frame during the first step after a broken encounter on WebGL 2:

| Version | Starts with a pause of 480 ms or more | Length of those |
|---|---|---|
| Before CORE_41 and DCC_27 | 3 of 5 | 483 to 533 ms |
| CORE_41 | 1 of 5 | 483 ms |
| DCC_27 with CORE_41 | 5 of 5 | 483 to 683 ms |

The pause is older than both changes, and the old version also had first walks below 0.3 m in this measurement. Five starts are too few to say whether the new Cathedral makes it more frequent. It may. CORE_42 looks for the cause.

## Limits

- Not measured on a phone.
- The heights and depths of DCC_09 that were estimated remain estimates.
