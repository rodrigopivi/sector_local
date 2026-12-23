# ENV_77 • Cross Puente Grau and go down to La Marina

23 December 2026

**The player can walk or ride from Santa Catalina across Puente Grau to the rail at the oval, and go down at Villalba to Avenida La Marina and pass under the bridge.** All of it is in the ordinary game. `?chili=off` gives the previous map: rails, collision, floor, rain, residents, ground, San Francisco and Santa Catalina have the same hash as before (`f2b2e4a09b260f1dfdb453f8`, `off.mjs`). Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Walked with real keys and the game's own camera](walk.jpg)

The bridge is [DCC_18](../DCC_18/README.md), the river and its banks [ENV_78](../ENV_78/README.md), the park and the far sides [ENV_79](../ENV_79/README.md).

## Two levels

The bridge and La Marina lie above each other. Feet carry their height, and the floor, collision, street names and rain ask for it. Anything 6 m below the bridge road belongs to the lower level. Residents of one level never plan a way over the other.

## Slopes, all estimated

Levels come from the drawings read in [REF_17](../REF_17/README.md), as differences from the road on the bridge. Points between them are drawn as even slopes.

| Stretch | Length | Goes down | Steepest |
|---|---:|---:|---:|
| Puente Grau, Santa Catalina to the oval | 370 m | 0 | 0 % |
| Way down at Villalba | 97 m | 2.2 m | 4.0 % |
| Road under the newer arch, to the south rail | 230 m | 11 m | 6.6 % |
| Road under the third stone arch, to the south rail | 270 m | 11 m | 6.5 % |

La Marina passes 10.7 m below the bridge road under the newer arch and 12.1 m below it under the stone arch. REF_17 has 10.9 m and 12.1 m.

## What is mapped and what is not

Street lines come from the open map data of [REF_11](../REF_11/README.md) (© OpenStreetMap contributors, ODbL 1.0). Houses, doors, colours and signs are invented by the generator. Kerbs, lane marks, sidewalk widths and rails are provisional. The streets end at rails at the oval, Simón Bolívar, Villalba, La Marina south and the two roads by the tower.

## Found and corrected on the way

- **Shading in long views.** The soft shading near corners drew faint grids on anything far away, the mountains included. It now fades out between 35 and 70 m, in the whole game.
- **Lamp light.** The map of light on the ground stopped short of Puente Grau. It now reaches the whole street and the bridge.
- **Pillars.** Their north faces were missing.
- **Paving.** 1.27 million points, 10 cm apart, all have ground under them.

## Checks

- **Both ways:** walked across, ridden, and looped under each arch in both directions, without a step or a stop (`tests/env_77.test.mjs`).
- **No way into the river:** a trace of every reachable position on both levels finds no gap. The rails hold a sprint jump.
- **Residents:** fifteen more.
- **Drawing rules (CORE_34):** 192 views on WebGPU by day and 192 on WebGL 2 at night, with the water still. Two of them differ, by 27 and 30 of 57,600 pixels: from La Marina a few distant pixels of Calle Mercaderes, and at the oval no single piece explains it. Both are left as they are.
- **Tests:** 1,165 passed, 7 were skipped, none failed.

## Weight

One lap of the city at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`).

| | Before | Now, same lap | Now, with the crossing |
|---|---:|---:|---:|
| Triangles, median, millions | 3.01 | 3.02 | 2.14 |
| Triangles, 95 % of frames below, millions | 5.51 | 5.41 | 4.91 |
| Draws, median / 95 % | 200 / 353 | 206 / 352 | 165 / 309 |
| Geometry in graphics memory at the end | 386 MB | 386 MB | 428 MB |

The crossing adds 42 MB once visited, and nothing at the start.

## Not measured

Frame time on any device, and anything on a phone. La Marina's road does not turn glossy in the rain, and has no lamps of its own: at night it is dark, lit only from the bridge above.
