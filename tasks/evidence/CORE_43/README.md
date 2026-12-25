# CORE_43 • Flashing houses, dry streets and a reflection that went out

24 December 2026. Tested as `d86bbd2c`, whose game code is the one of `dc2bca23` in main.

Rodrigo saw house details change when walking or riding towards them, houses flash on the way from Puente Bolognesi to the plaza, dry ground there in the rain, and a reflection that vanished on the way down to La Marina.

## Causes and changes

| Seen | Cause | Change |
|---|---|---|
| Details change nearby | A house changed all its parts at 12 m. The bars of the simple grilles are flat and vanish along the street | Full parts to 120 m on high quality, 50 m on medium, 30 m on low quality and phones. The Cathedral's large capitals change at 80 m, not 55 m |
| Grilles and railings flash | The city was drawn with one sample per pixel | Four samples per pixel on computers. Phones and low quality go without |
| Dry streets west of the plaza | The wet materials did not know those streets | `openAreas` in `src/rain.ts`. A test compares rain and wet ground over the whole city |
| Reflection goes out on the way down | The mirror lay at the level of the plaza and stops when the camera is below it | The mirror follows the height and slope of the street |
| The Cathedral's towers glow cold white at night, with a hard edge under the lantern | The material lit the whole lantern and spire evenly with cold light. `references/cathedral/night.jpg` shows amber inside, small white lamps at the feet of the columns and a dark spire | Lit like the photograph in `src/cathedralModel/cathedral.ts` |

![Bolognesi without smoothing, with it on WebGPU, and on WebGL 2](edges.jpg)

![Moral on the way down, after the change](descent.jpg)

![One grille about 15 m away, simple and full](grille.jpg)

![The towers at night after the change, WebGL 2 and WebGPU](towers.jpg)

## Measured, laptop only

- **Blinking** of the houses ahead on Bolognesi (`blink.mjs`): 31,357 without smoothing, 11,340 with it on WebGPU, 11,125 on WebGL 2.
- **Frames per second** (`speed.mjs`, detail at 30 m, camera standing still, limit of 60): 56 to 59 for the version before, 58 to 60 with and without smoothing. The version with 120 m was not measured.
- **Triangles** in ten views against 12 m: 50 m adds 0 to 12 %, 120 m adds 2 to 41 % with about 10 % in the middle, always full adds 5 to 83 %.
- **Lap of CORE_39**, phone settings (detail at 30 m, no smoothing), one run each, against the version of DCC_27:

  | | Triangles, median | Frame, median | p99 | Worst | Over 100 ms | Peak geometry |
  |---|---|---|---|---|---|---|
  | WebGPU before | 2.89 M | 33.3 ms | 40.1 ms | 46 ms | 0 | 230 MB |
  | WebGPU now | 3.02 M | 33.3 ms | 40.1 ms | 45 ms | 0 | 227 MB |
  | WebGL 2 before | 2.87 M | 33.3 ms | 40.5 ms | 344 ms | 2 | 218 MB |
  | WebGL 2 now | 3.02 M | 33.3 ms | 39.8 ms | 387 ms | 7 | 219 MB |

  The lap is limited to 30 fps, so it shows stalls and not spare power. **WebGL 2 had 7 long frames instead of 2.** One run each does not tell a change from chance. ENG_01 must repeat it and name them.
- **Memory of smoothing**, calculated and not measured: 44 bytes per pixel, about 150 MB at 2592 × 1293.

`pops.mjs` measures the change of one house at walking pace. It found under 0.1 % of the picture in most streets at 30 m, and Rodrigo still saw the change at 50 m when riding. So it does not tell what a player notices at speed.

## Tests

- Unit: 1,301 tests, 1,294 passed, 7 skipped, 0 failed.
- Browser: 68 tests, 67 passed, 1 failed. `tests/gen_34.test.mjs` presses a key for a fixed time and meets the pause at the first step on WebGL 2 (0.07 m walked of 1.19 m). It failed the same way before this card: CORE_42.

## Not done

- Frame time of 120 m with smoothing while riding, and the measured memory of smoothing: CORE_44.
- A phone.
- The road of La Marina has its own asphalt and stays dry.

## Compare

`?detail=full`, `?detail=simple`, `?detail=12` (any metres), `?edges=off`.

`pops.mjs` needs a build where `far` of `src/houseParts.ts` can be changed. Add this line to the end of that file for that build only:

```
if(typeof window!=='undefined')(window as unknown as {__far:unknown}).__far=far
```
