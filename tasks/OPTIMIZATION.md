# Speed, memory and steady pictures

State on 24 December 2026, after the measurements of [ENG_01](evidence/ENG_01/README.md) and the clean-up [MOD_20](evidence/MOD_20/README.md).

## What each quality uses

| | Full house parts to | Edges smoothed | Pixel limit |
|---|---|---|---|
| Computer, high | 120 m | yes, 4 samples | 2 |
| Computer, medium | 50 m | yes | 1.5 |
| Low, and phones | 30 m | no | see `src/quality.ts` |

A computer that stays under 50 fps drops to medium and does not go back up until the page is reloaded. Chrome's Energy Saver limits pages to about 30 fps on a low battery, which can cause that drop. Check the charger before looking for a fault in the game.

Change the settings in the address to compare: `?detail=full`, `?detail=simple`, `?detail=12` (any metres), `?edges=off`, `?quality=low`, `?parts=baked`, `?sectors=off`.

## What is known

Laptop only, M4 Max, WebGPU, 1440 × 900 at 2 pixels per point. Riding from Puente Bolognesi to the plaza, one pass each (ENG_01). Triangles from ten views (CORE_43).

| Detail to | Smoothed | fps | Work per frame, median | Graphics chip, median | More triangles, typical | Memory of the graphics process |
|---|---|---|---|---|---|---|
| 12 m | no | 60 | 9.9 ms | 8.4 ms | 0 | 2,285 MB |
| 12 m | yes | 60 | 9.8 | 8.0 | 0 | 2,652 |
| 50 m | no | 60 | 9.8 | 7.7 | 3–4 % | 2,285 |
| 50 m | yes | 60 | 9.9 | 8.3 | 3–4 % | 2,603 |
| 120 m | no | 60 | 9.9 | 8.6 | 10 % | 2,288 |
| **120 m** | **yes** | **60** | **9.8** | **8.4** | **10 %** | **2,605** |
| always | no | 60 | 9.8 | 7.9 | 40 % | 2,297 |
| always | yes | 60 | 9.8 | 8.7 | 40 % | 2,621 |

The distance makes no difference in time on this laptop. Smoothing costs about 330 MB and hardly any time. **No phone was measured.**

A frame costs 7 to 10 ms of the main thread. People are half to 70 % of it. The start takes 6.3 s on WebGPU and 7.0 s on WebGL 2; building the streets is half of it.

- The distance saves drawing, not memory: both versions of each part are always loaded.
- The geometry of the city peaked at 224 MB on WebGPU on the CORE_39 lap with phone settings and detail at 30 m. The new Cathedral lowered that peak by 16 MB.
- Riding shows changes that a measurement at walking pace calls invisible. Rodrigo saw them at 50 m. Judge distances while riding.

Sources: [CORE_43](evidence/CORE_43/README.md), [DCC_27](evidence/DCC_27/README.md), [CORE_39](evidence/CORE_39/README.md).

## Next, in this order

The [engine roadmap](ENGINE_IMPROVEMENTS.md) leads.

1. [ENG_06](done/ENG_06_SEARCH_COLLISIONS_IN_A_GRID.md): a grid for the search of obstacles. Up to 2.1 ms of every frame and 0.77 s of the start.
2. [CORE_42](todo/CORE_42_FIND_THE_PAUSE_AT_THE_FIRST_STEP.md): the pause at the first step. Its cause is known.
3. [CORE_47](todo/CORE_47_STOP_SMOOTHING_THE_CANVAS_TWICE.md): perhaps 166 MB for one setting.
4. [CORE_45](todo/CORE_45_MOVE_FAR_PEOPLE_LESS_OFTEN.md) and [CORE_46](todo/CORE_46_REDRAW_FAR_SHADOWS_LESS_OFTEN.md): far people and far shadows.
5. [CORE_48](todo/CORE_48_WRITE_LESS_SHADER_TEXT.md): a quarter of the start. Then ENG_02 and ENG_08 for building the streets.
6. [CORE_49](todo/CORE_49_PREPARE_THE_FIRST_VISIT.md), before the others: on a first visit WebGPU stands still for about 9 s after the player "can walk". Found by CORE_42.
6. [CORE_44](todo/CORE_44_MEASURE_DETAIL_AND_SMOOTHING.md): only the phone is missing.
7. [ENV_91](todo/ENV_91_LIGHT_LA_MARINA_AND_WET_ITS_ROAD.md), [GEN_54](todo/GEN_54_DESCRIBE_HOUSES_IN_DATA.md), then [DCC_25](todo/DCC_25_MODEL_THE_ARCADES_IN_BLENDER.md).

## Ideas, not decided

- Make the simple parts look closer to the full ones, first the grilles: their flat bars vanish when seen along the street. Then the change is hard to see at any distance, also on phones.
- Let the quality go back up after a drop.
- Smaller textures and shadows, or streets built on approach, if a phone needs more memory.
- The rooms inside open shops appear at 48 m. Nobody has checked whether that is noticed.
- Model the inside of the Cathedral in Blender. Offered to Rodrigo, not answered.
- Light the Cathedral's front in separate pools with dark stone between, as in the night photograph. It would be darker overall.
