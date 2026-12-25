# CORE_50 • The shapes of the Cathedral in a smaller file

25 December 2026. Before: `017def3`. Laptop only (Apple M4 Max), Chrome 159 headless.

**Verdict: adopt.** The Cathedral takes 50 kB of the download instead of 217 kB, with the same triangles, colours and pictures. The start is not measurably faster on an open network and about 0.07 s shorter on one of 20 Mbit/s.

| | Before | Now |
|---|---|---|
| Files | `cathedral.json`, inside the city code | `cathedral.json` (names, sizes, 2,291 places) inside the city code, and `cathedral.bin` (corners and triangles) beside it |
| In the project, bytes | 959,783 | 113,335 + 39,477 |
| Download with gzip | 217,233 | 10,502 + 39,477 = **49,979** |
| Download with Brotli | 138,034 | 7,257 + 39,477 = **46,734** |
| City code as sent, gzip | 819,525 | 612,960 |
| Unpacking in Node, median of 300 | 1.6 ms | 1.0 to 1.5 ms |
| Building the Cathedral in Node, median of 9 | 780 ms | 786 ms |

## The files

- **Format.** Each number is the step from the one before it, in one byte when it is small. All x of a part, then all y, all z, its triangles, and how open each corner is to the sky. The result is compressed once with gzip.
- **Why it is compressed already.** Many servers compress text but send unknown files as they are. The bare numbers are 221,812 bytes, more than the old JSON with gzip. A server with Brotli could send them in 32,227 bytes, so this safety costs up to 7 kB there.
- **Why no world pack.** MOD_02 decided that models are compact binary files named by a definition, and this follows it. But `packages/` has no reader or layout for such a file, so there was nothing to reuse. `src/cathedralModel/packed.ts` has no dependency and knows nothing of the Cathedral, so it can move there later.
- **Damage.** A cut file, a changed byte, a number too many or a triangle without its corner is refused with an error. Nothing is drawn from half a file.
- **Loading.** The file has a hashed name (`cathedral-D4ymArrI.bin`). It is asked for in the same millisecond as the stone and the skyline (seen in Chrome), so it no longer has to arrive before the city code can run.
- `DecompressionStream` needs Chrome 80, Safari 16.4 or Firefox 113. There is no second way for older ones: they get the message below.

## The Blender export

`tools/blender/cathedral/build.mjs` now writes and checks both files through `pack.mjs`. **Blender is not installed here, so the export was not run.** The files come from the last `cathedral.json` through the same `pack.mjs` ([convert.mjs](convert.mjs)). Somebody with the pinned Blender should run `node tools/blender/cathedral/build.mjs` once. It should find no difference.

The recipe itself did not change. It rounds corners to whole millimetres and openness to 50 steps, as before. Nothing is rounded a second time. The field `smooth` was false in every part and read by nobody, so the packer leaves it out.

## The same Cathedral

- **Numbers:** all 201,488 numbers and names of the old file equal the new ones exactly (`convert.mjs`).
- **Shapes for the graphics chip:** 78 arrays, 67,565,056 bytes, nave included: positions, normals, colours, finishes, measures, indexes and copies. Every byte is the same ([same.mjs](same.mjs)).
- **Pictures:** 198 of 198 are identical, from `tools/capture.mjs` and `CORE_49/same.mjs`: 134 of the tour on WebGPU, 32 of the light set on WebGPU and 32 on WebGL 2.

## Start

Five pairs in changing order after one unmeasured start of each. Time until the loading card goes, median (least to most), ms. The server sent text with gzip and the new file as it is. [start.mjs](start.mjs), [start.json](start.json).

| | Before | Now |
|---|---|---|
| WebGPU, open network | 5137 (5127 to 5157) | 5130 (5122 to 5201) |
| WebGL 2, open network | 5209 (5167 to 8967, one slow start) | 5240 (5156 to 5286) |
| WebGPU, 20 Mbit/s and 60 ms | 13,248 (13,223 to 13,284) | 13,188 (13,174 to 13,201) |
| WebGL 2, 20 Mbit/s and 60 ms | 13,282 (13,269 to 13,306) | 13,211 (13,184 to 13,267) |

On the open network the difference is noise. On the slow one 167 kB less should save 67 ms, and it saves 60 and 71.

## A failed download

Tried once in Chrome, with the file blocked and with only half of it. Both times the footer says "No se pudo cargar la plaza. Recarga la página para volver a intentarlo.", the card says "No se pudo preparar la escena." with **Reintentar**, and pressing it with the file back starts the game. Before, a failed download of the city code said "No se pudo cargar la ciudad" with the same card.

## Not measured

No phone, no other browser than Chrome, no memory. Old scripts in `ENG_07` and `DCC_09/size.mjs` read the former file or call, and work only on commits from before this card.

## Tests

`npm test` on `40e64e6`: 1,457 tests, 1,450 pass, 0 fail, 7 are skipped. `tests/core_50.test.mjs` compares the numbers with a sum of the former file, writes the packaged files again, and tries cut and damaged ones. The five older tests of the Cathedral prove what they did and read the file from disk.

## Added after the merge

The pinned Blender 4.5.18 was found on this Mac after all. `node tools/blender/cathedral/build.mjs` ran at `33dfd23`: two builds are equal, and equal to the packaged definition and shapes (228,546 triangles). What this page says about the export not being run is settled.
