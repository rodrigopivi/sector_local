# Speed, memory and steady pictures

State on 24 December 2026, version `dc2bca23`. Paused by Rodrigo for other priorities. Pick it up from here.

## What each quality uses

| | Full house parts to | Edges smoothed | Pixel limit |
|---|---|---|---|
| Computer, high | 120 m | yes, 4 samples | 2 |
| Computer, medium | 50 m | yes | 1.5 |
| Low, and phones | 30 m | no | see `src/quality.ts` |

A computer that stays under 50 fps drops to medium and does not go back up until the page is reloaded. Chrome's Energy Saver limits pages to about 30 fps on a low battery, which can cause that drop. Check the charger before looking for a fault in the game.

Change the settings in the address to compare: `?detail=full`, `?detail=simple`, `?detail=12` (any metres), `?edges=off`, `?quality=low`, `?cathedral=old`, `?kit=off`, `?parts=baked`, `?sectors=off`.

## What is known

Laptop only, M4 Max. Triangles are counted in ten views and compared with 12 m. Frames per second are with a still camera in three places, under a limit of 60. The memory of smoothing is calculated from the picture size.

| Detail to | Smoothed | fps | More triangles, typical | Heaviest view | Memory of smoothing at 3456 × 1724 |
|---|---|---|---|---|---|
| 12 m | no | 58–59 | 0 | 0 | 0 |
| 12 m | yes | not measured | 0 | 0 | about 260 MB |
| 50 m | no | not measured | 3–4 % | 12 % | 0 |
| 50 m | yes | not measured | 3–4 % | 12 % | about 260 MB |
| 120 m | no | 59–60 | 10 % | 41 % | 0 |
| **120 m** | **yes** | **58–59** | **10 %** | **41 %** | **about 260 MB** |
| always | no | not measured | 40 % | 83 % | 0 |
| always | yes | not measured | 40 % | 83 % | about 260 MB |

- The distance saves drawing, not memory: both versions of each part are always loaded.
- The geometry of the city peaked at 224 MB on WebGPU on the CORE_39 lap with phone settings and detail at 30 m. The new Cathedral lowered that peak by 16 MB.
- Riding shows changes that a measurement at walking pace calls invisible. Rodrigo saw them at 50 m. Judge distances while riding.

Sources: [CORE_43](evidence/CORE_43/README.md), [DCC_27](evidence/DCC_27/README.md), [CORE_39](evidence/CORE_39/README.md).

## Next, in this order

The [engine roadmap](ENGINE_IMPROVEMENTS.md) now leads. ENG_01 takes in the measurements of CORE_42 and CORE_44. La Marina waits until after the clean-up MOD_20.

1. [CORE_43](todo/CORE_43_HIDE_THE_CHANGE_OF_HOUSE_DETAIL.md): run the full tests and the lap on both renderers. Its code is in main without them. Needs the charger and a computer nobody is playing on.
2. [CORE_44](todo/CORE_44_MEASURE_DETAIL_AND_SMOOTHING.md): fill the table, also while riding, and try it on a phone.
3. [CORE_42](todo/CORE_42_FIND_THE_PAUSE_AT_THE_FIRST_STEP.md): the half second pause at the first step.
4. [ENV_91](todo/ENV_91_LIGHT_LA_MARINA_AND_WET_ITS_ROAD.md): lamps and a wet road on La Marina.
5. [GEN_54](todo/GEN_54_DESCRIBE_HOUSES_IN_DATA.md), then [DCC_25](todo/DCC_25_MODEL_THE_ARCADES_IN_BLENDER.md).

## Ideas, not decided

- Make the simple parts look closer to the full ones, first the grilles: their flat bars vanish when seen along the street. Then the change is hard to see at any distance, also on phones.
- Let the quality go back up after a drop.
- Smaller textures and shadows, or streets built on approach, if a phone needs more memory.
- The rooms inside open shops appear at 48 m. Nobody has checked whether that is noticed.
- Model the inside of the Cathedral in Blender. Offered to Rodrigo, not answered.
- Light the Cathedral's front in separate pools with dark stone between, as in the night photograph. It would be darker overall.
