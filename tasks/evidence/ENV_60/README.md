# ENV_60 · The café door opens

**With `?interiors` the player can open the café door on Pasaje de la Catedral, walk in and come back out.** The room is bare until ENV_61. Without the switch the map is unchanged. Frame times have not been measured.

Base revision `b4118cc` · [Card](../../in-progress/ENV_60_OPERATE_DOORS_AND_CROSS_THRESHOLDS.md) · [Tests](../../../tests/env_60.test.mjs) · [Threshold plan](../ENV_59/README.md)

## Try it

`npm run dev`, then `/?play&interiors`. The door is the middle one of the house east of the Cathedral gate, at X 10.5. Stand in front of it and press **E**, or tap **Abrir puerta**. The switch is ignored in the campaign and in `pilot` mode.

## How the door behaves

- **E opens and closes it**, from either side, and reverses it while it moves. A full swing takes 1.2 s.
- **Closing, it gives way.** While the player or a resident stands in its path it opens again, and closes once they have left. The prompt says so.
- **Opening, it waits** for anyone behind it, and asks the player to step back.
- **The door comes before a bicycle** when both are in reach. A step aside reaches the bicycle.
- **Bicycles stop 1 m before the wall**, with the message to go in on foot. None can be ridden or parked in that strip.
- **Reloading** starts in the square with the door shut, because the game does not save the player's position. Someone set down inside a shut room can open it from there.

## Pictures

High quality, 960 × 540 each, through the player's own camera.

![Morning, WebGPU](day-webgpu.jpg)
![Rain at night, WebGPU](rain-night-webgpu.jpg)
![Rain at night, WebGL 2](rain-night-webgl.jpg)
![Phone size, landscape](touch.jpg)

Critique

- The shut door looks like its neighbours. Its only visible change is a level stone where the sill was.
- At night the open door reads well from the street, and on WebGPU it reflects in the wet paving. WebGL 2 has no such reflection.
- **At night the player is too dark in the lit room.** The lamps light only the room's surfaces. A real light would change every material in the scene, so ENV_61 has to decide this in `src/lighting.ts`.
- No light falls from the open door onto the dry pavement or the reveal.
- The room looks like an empty box, and the walls are very even. That is expected before ENV_61.
- From above, two background houses now stand 6 m further back, behind the room. In the passage this shows only as a thin strip of roof missing over the east end of the house.

## What is invented

The room, its heights, plaster, floor, two lamps, the leaves' ironwork and their inner side. The door's place, width and look come from the game's facade. **The way through is 4.24 m high, not the 4.8 m planned in ENV_59**, because the drawn fanlight stays above the leaves.

## Checks

| Check | Result |
| --- | --- |
| Ordinary map | Streets, passage, default facades, all collision, floors, rain cover and 4,000 camera positions hash the same as the base (`same.mjs`) |
| Loading | The interior code is requested with `?interiors` only, not with the campaign or `pilot` |
| Keys and touch, both renderers | Pass (`drive.mjs`): shut door, open, reverse, three crossings each way, waiting door, exit after it closed behind the player, reload, bicycle, and touch. No console errors |
| Trapping | Pass. A person on a 10 cm grid through the doorway is never touched by a leaf. Twenty crossings with the button pressed at different moments all end outside |
| Residents | Pass with a stand-in. **No real resident goes to the door yet**, their routes pass more than 4 m away. The four visitors with their own movement stay in the square and are not counted by the door |
| Camera | Pass. At 24 angles, both zoom ends and steeply down, the whole line of sight stays under the crossbar and the ceiling, and outside the walls |
| Drawn room | Pass. No gap to the outside in 900 directions except through the door |
| Focused tests | 100 of 100, nine of them new |
| `npm test` | Pass in one run: 1,015 passed, none failed, 7 skipped of 1,022. The skipped ones need Blender or local model files, or are switched off here |

One WebGL 2 picture run logged "uniform buffer that is too small" once, the known message in CORE_30. It was not traced again here.

## Cost

Same camera, high quality, WebGPU, morning, with shadows drawn anew:

| View | Draws, shut map / open café | Triangles, millions |
| --- | --- | --- |
| At the doorstep | 493 / 506 | 8.689 / 8.687 |
| Looking up at the houses | 499 / 514 | 8.751 / 8.753 |
| From above | 556 / 571 | 9.705 / 9.706 |

The interior code is 12 kB (5.5 kB compressed) and loads only with the switch. The code everyone loads grows by 2.9 kB (1.3 kB compressed). No new pictures or models.

**Frame times are pending**: the machine was shared, so none were taken. No physical phone was used.

## Next: ENV_61

1. Furnish `barePlan` in `src/interiors/doors.ts` by restoring the plan's fixtures and spots. Collision then needs them in `threshold.blocks`.
2. Light the player at night, and let light fall out of the door.
3. Rain sound inside is only as low as under the eaves. The door has no sound.
4. `?sectors` and `?jerusalen` were not tried together with this switch.
5. ART_27 has to give residents a way in. The door already waits for them.
