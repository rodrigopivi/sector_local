# DCC_14 • Timber balcony from a photograph

23 December 2026

**The generated houses with a long timber balcony now carry one modelled in Blender after a photograph of a real balcony on Mercaderes.** It is in the ordinary game on 14 houses: ten on Jerusalén, Moral and Ugarte east, four on the northern streets. `?balcony=old` draws the plain one. Rodrigo has not judged it yet.

![Close, before and after](close.jpg)

![From the street, before and after](street.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What the photograph shows

Source: `references/mercaderes/timber.jpg`, by Pitxiquin, [Edifici del carrer Mercaderes d'Arequipa](https://commons.wikimedia.org/wiki/File:Edifici_del_carrer_Mercaderes_d%27Arequipa.jpg), CC BY-SA 4.0. It was studied, not used as a texture.

| Part | Seen in the photograph | Estimated |
|---|---|---|
| Posts | Square, fluted, with stepped mouldings at foot and head on a plain block | Two flutes a side, all sizes |
| Bars | Thin black iron with three knobs near the middle | Their profile. They have three sides, to save triangles |
| Hand rail | Rounded timber over a narrower dark strip | Both are the same colour here |
| Board under the bars | Upright ribs | Their width, 6.5 cm |
| Skirt | Narrow board, moulding, deep board | Depths |
| Eaves | Pale cut board with one large tooth between two small ones, mouldings, tile ends | The curve is simplified to straight cuts |
| Ceiling | Narrow boards | Their width |
| Ends | Rail and bars turn back to the wall | |

Nothing was added that the photograph does not show. The colour is darker than in the picture, because the first match looked too orange in the game's morning light.

## How it works

- `assets-source/blender/architecture/kit/balcony.py` builds eleven small parts. `tools/blender/kit/build.mjs` runs it twice in the pinned Blender 4.5.18 and stops if the two results differ. The packaged file is `src/northPilot/balcony.json`, 29 KB, `87cfc0a5…`.
- The generator sets the parts along any width and height. Mouldings stretch and the rest repeats. They join the street's existing mesh, so there is no extra draw and no download of their own.
- The game does not need Blender to build or run.

## Cost

| | Triangles before | After | Geometry before | After | Meshes |
|---|---:|---:|---:|---:|---:|
| Jerusalén, Moral and Ugarte east | 188,896 | 253,815 | 16.85 MB | 20.72 MB | 8 |
| Northern houses | 35,030 | 67,999 | 2.91 MB | 4.69 MB | 4 |

- About 7,000 triangles and 0.4 MB a balcony. The first version cost 11,000. Parts nobody sees from the street were simplified.
- **Flicker** while the camera slides, share of balcony pixels that jump and return, WebGPU: 1.62 % before and 1.76 % now at 8 m, 0.04 and 0.05 % at 16 m, 0.03 and 0.03 % at 30 m (`shimmer.mjs`).
- **Frame time was not measured, and no phone was used.** The parts have no simpler version for distance yet. That is the first thing to add if a phone struggles.

## Tests

`tests/dcc_14.test.mjs`: faces point outward, the cut board repeats without a seam, and the balcony fits every width and height of its houses, stays on the plot and above head height. All test files: 1,086 passed, 0 failed, 7 skipped (they need Blender or private files). The 276 views of ENV_72 still match with the drawing rules on, by day and at sunset on WebGL 2.

## Not done

- **The stone doorway.** The library has no clear photograph of a plain, repeatable one. The carved door of Casa Tristán del Pozo belongs to that house alone. A straight-on photograph of an ordinary doorway, with a person or a metre stick beside it, is enough to start.
- The iron gallery of the `iron` houses still has the plain parts.
