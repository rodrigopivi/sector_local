# CORE_41 • People who shone like lamps

24 December 2026

Rodrigo asked why some pedestrians look as if they had a light or a bright body.

**Cause.** Since CORE_38 the mesh of a person who is far away goes to the next person who comes near. `compactGeometry` packs the colours of a person as 16-bit whole numbers, or as half floats when the dye is brighter than one. Three r180 builds the vertex format of a mesh once. Its check for a new one (`needsRenderUpdate` in `WebGPUBackend.js`) does not look at the format of the shapes. So a mesh that changed from one kind to the other had its colours read in the wrong format, thousands of times too bright, and the bloom made a lamp of it.

**Change.** Waiting meshes are kept by format, and a person only gets one of their own.

![Mercaderes and Moral by day and night, before](before.jpg)

![The same after](now.jpg)

The pictures show whoever is near at that moment, so the people differ between the two sheets.

## Checks

- `tests/core_41.test.mjs` walks three tours of six places. A used mesh always keeps the format it was first drawn with. It fails on the old code.
- In the browser, on the default renderer, a script counted residents whose mesh had changed format. Before: up to 13 near one street. Now: none in six streets, day and night.
- The number of meshes stays bounded: at most one set per format. The unit test checks it. The long lap of CORE_39 was not repeated for this change.
- Unit tests: 1,291, of them 1,284 pass and 7 are skipped. Browser tests: 67 of 68 passed in the full run.
- The other one, the timed key press in `tests/gen_34.test.mjs`, measured 0.10 m and asks for 0.3 m. It failed once in this branch (full run) and twice in the branch of DCC_27, which has the old people code (full run and once alone), always on WebGL 2 in the first visit with a broken encounter. Run in turns with the version before this change, it passed 5 of 5 times here and 5 of 5 there (7 of 7 with two earlier runs). Both versions stop for about 0.4 to 0.6 seconds at that moment, and the shortest walks were 0.56 m and 0.63 m. So the limit is close and depends on the moment. The test was not changed.
- WebGL 2 was not photographed for this change.

Laptop only. No phone was used.

## Repeat

```
node tasks/evidence/CORE_25/phone.mjs build "$PWD/qa-output/CORE_41/now"
node tasks/evidence/CORE_41/people.mjs qa-output/CORE_41/now qa-output/CORE_41/pictures day
node tasks/evidence/CORE_41/people.mjs qa-output/CORE_41/now qa-output/CORE_41/pictures night night
```
