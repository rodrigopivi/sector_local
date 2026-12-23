# CORE_35 • Colours and normals in sixteen bits

23 December 2026

**The city's geometry takes 46 MB less graphics memory on WebGPU and 42 MB less on WebGL 2, and looks the same.** It is always on. There is no switch.

## Memory

Geometry only, phone settings (`quality=low`), headless Chrome on a MacBook. Pictures and render targets are not counted. "Before" is main with the DCC_14 balconies.

| | Before | After | After, with `?sectors` |
|---|---:|---:|---:|
| At the start, WebGPU | 373 MB | 326 MB | – |
| At the start, WebGL 2 | 364 MB | 322 MB | – |
| After one full lap, WebGPU | 394 MB | 330 MB | 289 MB (peak 305) |
| After one full lap, WebGL 2 | 345 MB | 306 MB | 265 MB (peak 281) |

The first two rows add up everything in the scene (`mem.mjs`). The lap rows count what was actually sent to the graphics card while walking (`loop.mjs`), so the two pairs do not compare directly.

Game ready, one run each: 5.1 s before and 4.9 s after on WebGPU, 10.7 and 6.6 s on WebGL 2. One run says only that packing does not make the start slower.

## What changed

- `src/compact.ts` packs normals and colours when a geometry is finished, before it is first drawn. `src/plaza.ts` calls it once for the whole city and `src/pedestrians.ts` for each resident.
- Clothes are brighter than one, because the dye multiplies a dark picture. They use half floats. Browsers without `Float16Array` (before Chrome 135 or Safari 18.2) keep 32 bits for them, and lose only that part of the saving.
- Three r180 widens 16-bit triangle lists to 32 bits on WebGPU. Marking them as normalized stops that and changes nothing else. Line strips are left out, because they would need the restart value. **Check this mark when three is upgraded.**
- Data that changes while the game runs, instanced data and morph targets are left alone.

## Same picture

- Eleven views by day on WebGPU and at night on WebGL 2 (`same.mjs`), old build against new, with the old build twice as the measure of noise. People and pigeons were hidden. In every view the new build differs about as much as the old one does from itself. The large numbers at the fountain, park and garden are moving water and leaves, so those views prove less.
- Residents were compared by eye, because they walk (`people.mjs`). The top row is before, the bottom row after.

![Residents on WebGPU](people-webgpu.jpg)

![Residents on WebGL 2](people-webgl.jpg)

## Tests

`tests/core_35.test.mjs`: values stay within one step of sixteen bits, bright colours are not cut off, shared data stays shared, changing and instanced data is untouched, and a released street keeps its marks. All test files: 1,091 passed, 0 failed, 7 skipped (they need Blender or private files). One test in `art_30.test.mjs` compared residents with unpacked data and now packs both sides. The first merge went to main with that test unfinished: it loaded the packer from a server that was already closed, and the runner counts that as cancelled, not failed. The next commit corrects it, and the full set was run again with nothing cancelled.

## Limits

- **No phone was used.** Rodrigo's phone test on 24 December is the first.
- Frame time was not measured.
- Positions (94 MB) and picture coordinates (42 MB) are still 32-bit. Packing positions needs a scale for each mesh and can open hairline gaps between pieces, so it is a separate step if phones need more.
