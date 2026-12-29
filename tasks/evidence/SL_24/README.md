# SL_24: shoot the pigeons from the gallery

Mission 1 sends the player up to the second floor of the Portal de la Municipalidad with a scoped air rifle.

## Played with real input, from the offer to the result

`node tasks/evidence/SL_24/hook.mjs qa-output/dist-h`, then `[MODE=phone] [FAIL=1] node tasks/evidence/SL_24/play.mjs`. The script presses keys, moves and clicks the mouse, or touches the screen. It reads the places of the birds from the scene in order to aim, so its accuracy says nothing about how hard the mission is for a person.

| Run | Renderer | Way up | Shots | Result |
| --- | --- | --- | --- | --- |
| Desktop, keyboard and mouse | WebGPU | 12.3 s | 12 of 12 | won in 0:35, one person scared, no clean bonus |
| Phone, touch | WebGL 2 | 12.2 s | 12 of 13 | won in 0:40 with the clean bonus |
| Desktop with a limit of 4 s | WebGPU | 12.6 s | none | out of time, tried again at the railing, then left; nothing saved |

After these two wins only the second place of the south flock moved, by 1 m to flat paving, and the two bars in the scope moved up a little on a desktop. No page errors in any run.

## Found on the way

- The pillars of the ground floor and parked bicycles had no top for the pellets. They stopped every shot at the west flock. `solids` in `pellets.ts` now gives them their real size.
- The first choice of places had one hidden behind palms, one beside the administrator, where any hit cost the bonus, and one over a kerb. `tests/sl_24.test.mjs` checks for reach, flat paving and distance to the administrator.
- On a phone the dark of the scope covered the buttons. It now lies under all controls.

## Not checked

How hard it feels to a person, the sounds by ear, and a real phone.
