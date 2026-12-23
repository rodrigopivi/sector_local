# ENV_76 • Puente Grau east to Jerusalén

23 December 2026

**Puente Grau now runs from San Francisco to Jerusalén, and Jerusalén runs from Zela to meet it.** That is about 185 m and 110 m of new street in the ordinary game, and a second round trip in the north. Tejada, Ayacucho and Jerusalén further north show a few metres and end at rails. `?graueste=off` gives the previous map: rails, collision, floor, rain, residents, ground, San Francisco and Santa Catalina have the same hash as before (`3b6838354d1c3b6f702bcef6`, `off.mjs`). Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What is mapped and what is not

Building lines come from the open map data of [REF_11](../REF_11/README.md) (© OpenStreetMap contributors, ODbL 1.0), drawn with `map.mjs`. Nearly every front on the north side of Puente Grau is mapped, most with one to three floors. Houses, doors, colours and signs are invented by the generator. Kerbs, sidewalk widths and rails are provisional.

**Invented walls**, straight lines where the map draws no building at the street:

| Street | Side | Between | Length |
|---|---|---|---:|
| Puente Grau | south | X 48 and 62 | 14 m |
| Puente Grau | south | X 180 and 190, the corner | 9 m |
| Puente Grau | north | X 178 and 183 | 6 m |
| Jerusalén | west | Z −462 and −445 | 17 m |
| Jerusalén | west | Z −524 and −514 | 10 m |
| Jerusalén | west | Z −551 and −533, the corner | 18 m |

Joints under 5 m are closed the same way.

**Heights are not measured, and here they are probably wrong.** The new streets are level, like the ground they join. Open elevation data with a 30 m grid puts the corner with Jerusalén about 10 m above the corner with San Francisco. REF_17 looks at this before any height changes.

## Debug menu

The development version (`npm run dev`, key `` ` ``) also goes to La Compañía, Jerusalén, Puente Grau and the corner of Jerusalén with Puente Grau. The published build has no menu, by design.

## Checks

- **Loop:** walked and ridden both ways without a step or a stop (`tests/env_76.test.mjs`).
- **No way out:** a trace of 369,000 positions found no gap. The rails hold a sprint jump.
- **Residents:** eight more. **Rain** reaches the streets, not the houses.
- **Drawing rules (CORE_34):** 180 views on WebGPU by day and 180 on WebGL 2 at night, none differs.
- **Tests:** in the full run 1,136 passed, 7 were skipped and 1 failed. The failure was a check from ENV_69 that did not know the street goes on. It was corrected, and its file was run again: 10 of 10. No game code changed after the full run.

## Cost

One lap with phone settings on a laptop. The first two rows ride the old streets only.

| | M triangles median / 95 % | Draws | Geometry at the end, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Before | 3.00 / 5.40 | 199 / 351 | 370 MB | 345 MB |
| Now | 3.01 / 5.41 | 200 / 352 | 386 MB | 360 MB |
| New loop only | 1.82 / 3.57 | 143 / 234 | 334 MB | not measured |

The streets add 15 to 16 MB. **Frame time was not compared, and no phone was used.**
