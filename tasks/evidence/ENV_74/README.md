# ENV_74 • General Morán and San Juan de Dios

23 December 2026

**You can now leave the plaza along General Morán, pass La Compañía and its cloisters, and come back to Mercaderes by San Juan de Dios.** It is 217 m of new street and one more round trip, in the ordinary game. `?moran=off` gives the previous map: buildings, ground, rails, collision, rain and residents have the same hash (`7d1698471d3ae71fb315cd95`, taken with `ENV_73/off.mjs`). That hash does not cover the invented corner houses of `src/streets.ts`, whose own tests pass with the street closed. Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What is mapped and what is not

| | Source |
|---|---|
| Building lines and corners | Open map data in [REF_16](../REF_16/README.md) (© OpenStreetMap contributors, ODbL 1.0) |
| La Compañía | [DCC_16](../DCC_16/README.md). Its carving is still flat |
| Cloister wall | Modelled in Blender after [one photograph](../../../references/compania/moran.jpg) (Pitxiquin, CC BY-SA 4.0). The number of bays and all heights are estimates |
| Orange trees in boxes | Seen in the same photograph. Their number and places are guesses |
| Kerbs, sidewalk widths, rails | Provisional |
| Heights | Provisional. Both ends lie at the plaza's level, so the streets are level |
| Other houses, doors, colours, signs | Invented by the generator. The two buildings with three and five floors on the map both have three |

**Invented walls**, straight lines where the map draws no building at the street:

| Street | Side | Between | Length |
|---|---|---|---:|
| General Morán | north | X 89.6 and 117.6 | 28 m |
| San Juan de Dios | west | Z −10 and −21 | 11 m |
| San Juan de Dios | east | Z −0.9 and 3.2, and joints under 4 m | 5 m |
| Church, on Álvarez Thomas | east | south of the modelled nave, behind the rail | 22 m |

The invented corner house where the church stands is gone, with two backdrop houses across General Morán.

## Checks

- **Loop:** walked both ways round and ridden both ways along the new streets, without a step or a stop (`tests/env_74.test.mjs`).
- **Rails:** new ones close Álvarez Thomas, Santo Domingo and San Juan de Dios past General Morán. Rails, railing and walls hold a sprint jump.
- **Residents:** nine more. **Rain** reaches the streets and both joins, not the houses.
- **Drawing rules (CORE_34):** 252 views on WebGPU by day and WebGL 2 at night. None on the new streets differ. Two at (62, −200) on San Francisco do. There the difference kept growing with time whichever piece was drawn, so something moving is the likely cause. That was not confirmed.
- **All test files:** 1,116 passed, 0 failed, 0 cancelled, 7 skipped. Seven files that describe the closed corner now close the street or leave out this arm.

## Cost

One lap with phone settings on a laptop. The first two rows ride the old streets only.

| | M triangles median / 95 % | Draws | Geometry at the end, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Before | 2.94 / 5.35 | 196 / 344 | 344 MB | 319 MB |
| Now | 3.00 / 5.40 | 197 / 352 | 362 MB | 337 MB |
| New loop only | 3.13 / 6.07 | 194 / 364 | 280 MB | not measured |

The streets add 18 MB. **Frame time was not compared, and no phone was used.**

## Known gaps

- The church and the cloister side have no lamps, so they are dark at night. The photographs show a plaza lamp post near the yard.
- The carving of the church.
- Photographs of the north side of General Morán and of San Juan de Dios (shots A7 to A29 of the photo walk).
