# GEO_12 • More kinds of houses

23 December 2026 · base 439a8b6 plus board commits

**The generator has seven new house types, each after a street photograph, and the streets that use it became lighter.** Rodrigo has not judged the pictures yet.

![The same views before and after](before-after.jpg)

![Night and rain, WebGPU](night-rain.jpg)

![Morning, WebGL 2](webgl.jpg)

## Types and their photographs

| Type | Storeys | Photograph in `references/` | What was taken from it |
|---|---:|---|---|
| pilaster | 1 | `santa-catalina/ugarte.jpg` | Ochre wall, paired white pilasters, dark base, caged windows, short uprights under the cornice |
| sillar | 1 | `santa-catalina/facades.jpg` | Bare stone between white pilasters, balustrade on the roof, lanterns at the door |
| weathered | 1 | `santa-catalina/street.jpg` | Old grey stone, tall barred openings, plain parapet with an iron rail |
| iron | 2 | `santa-catalina/moral.jpg` | Orange below and white above, long iron gallery on slim posts under dark eaves |
| hostel | 2 | `santa-catalina/reyna-zela.jpg` | Stone below, white with terracotta pilasters above, small balconies, balustrade |
| timber | 2 | `mercaderes/timber.jpg` | White stone with arches under a long timber balcony with a cut board at the eaves |
| stucco | 2 | `mercaderes/stucco.jpg` | Salmon wall, white shutters and balustrades, raised curve in the middle |

- Sizes were read off the pictures by eye. The stucco house in the photograph has three storeys and more ornament; here it has two and a plain curve.
- The pale yellow stucco follows the yellow building in `mercaderes/timber.jpg`.
- The houses stand where the generator puts them. They do not show who stands where on Jerusalén. The photo walk (ENV_71) will.
- Shop names are the fictional ones already in the game. The goods match the sign.

## Rules

- A house looks like neither of the two before it in the list, in type and, where possible, in colour. One in five may keep the first look, and so does a front too narrow for every type (under 6 m or 4.6 m).
- One house in three on Jerusalén and Moral east is now one storey high. The storeys of the eleven northern houses did not change.
- The same input still gives the same house.
- The parts come from the San Francisco houses (ENV_34). Three optional settings were added there: blocks in an arch, ledge colour, door colour.

## Cost

| | Triangles before | After | Geometry before | After | Meshes |
|---|---:|---:|---:|---:|---:|
| Jerusalén and Moral east, 44 houses | 141,362 | 96,070 | 11.87 MB | 8.58 MB | unchanged |
| Northern houses, 11 | 48,318 | 35,030 | 3.84 MB | 2.91 MB | 4 |

Frame time was not measured. Nothing was tried on a phone.

## Checks

- `tests/geo_12.test.mjs`: every type at several widths, seeds and door positions stays on its plot, does not reach over the road or into the way below 2.5 m, and has its door where the sidewalk level is taken.
- With the new places off, the map hash is still `9cb1d2f7238c5153fe92dc20`, so San Francisco and the other authored houses did not change.
- Pictures: headless Chrome on a laptop, by day on both renderers, night and rain on WebGPU. Made with `look.mjs` and `views.json`.
- All test files: 1,069 passed, 0 failed, 7 skipped (they need Blender or private files).

## Next

ENV_72 uses these types for Jerusalén to Ugarte. Rounded corners, as in three of the photographs, are not built.
