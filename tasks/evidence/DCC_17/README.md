# DCC_17 • The carved front of La Compañía

23 December 2026

**The seven flat fields of the front now carry the church's own carving.** Vines, masks, the eagles beside the window, the dated panels and the scrolls of the friezes come from one photograph. Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Sunset, WebGPU](sunset.jpg)

![Night, WebGL 2](night-webgl.jpg)

## Source

[Arequipa Iglesia de la Compania de Jesus](https://commons.wikimedia.org/wiki/File:Arequipa_Iglesia_de_la_Compania_de_Jesus.jpg) by Unukorno, 2013, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0). Rodrigo agreed to this use on 23 December 2026. The credit is in the project README. The full-size original (2,143 × 2,857, SHA-256 `5d63ccf966f795ddb2d41033dce744c7dc5882a1234486326acec84d9d2cbffb`) is not stored here.

## How it is made

`assets-source/blender/architecture/compania/relief.py` lays the photograph on the model's metres, with the same height correction as the model. It removes large light and shade and keeps the small contrast as height: lit ridges are high, shaded ground is low. The game uses that height for the slope of the stone and to darken the ground between ridges.

- **It is an estimate of depth from brightness, not a measurement.** The outline of the carving is real. Its depth, set to at most 9 cm, is a guess.
- The strips behind the columns are plain, because the columns hide them in the photograph.
- A bird crosses the frieze left of the bracket. That spot, about 40 by 30 cm, is a mirrored copy of the right side.
- The outer 5 cm of the side scrolls lie at the photograph's edge and are plain.

**Still plain:** the capitals, the figure in the gable niche, the carved flower beds beside the pedestals, and the side door in the yard, which no open photograph shows from the front.

## Checks

- The picture is built twice with the same bytes. The church model is unchanged.
- **Loading:** the church draws first with plain stone and takes the carving when the picture arrives. With the picture blocked it stays plain, on both renderers, with one warning (`load.mjs`).
- **Drawing rules:** 128 views by day look the same as with everything drawn.
- **All test files:** 1,119 passed, 0 failed, 0 cancelled, 7 skipped.

Day and sunset were seen on WebGPU, sunset and night on WebGL 2. The night pictures, the loading check and the drawing rules ran just before the last fix, which only gives a few faces of the yard door their plain stone.

## Cost

One draw more near the church, 348 KB to download, and 5.6 MB of graphics memory by calculation (2,048 × 2,048, one byte, with its smaller copies). Triangles are unchanged. **Frame time was not measured, and no phone was used.**

## Reproduce

```sh
blender --background --factory-startup --python assets-source/blender/architecture/compania/relief.py -- ORIGINAL.jpg src/compania/church.json src/compania/relief.jpg 2048
node tasks/evidence/DCC_17/load.mjs DIST [webgl]
```
