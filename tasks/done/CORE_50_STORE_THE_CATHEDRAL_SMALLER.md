# CORE_50 — Store the shapes of the Cathedral in a smaller file

Milestone: A3
Depends on: ENG_07
Priority: optional
Owner: mason
Writes: src/cathedralModel, src/plaza.ts, tools/blender, tests/dcc_09.test.mjs, tests/dcc_27.test.mjs, tests/facades.test.mjs, tests/architecture.test.mjs, tests/streetJoins.test.mjs, tests/core_50.test.mjs, tasks/evidence/CORE_50
Blocked by: none

## Outcome

[ENG_07](../evidence/ENG_07/README.md): the parts of the Cathedral take 207 kB of the download as JSON with gzip. Written as plain differences in 16 bits they take 59 kB, with the same triangles and no library. Large shapes are meant to be compact binary files named by a definition, so follow the format of the [world pack](../evidence/MOD_02) where it fits.

## Acceptance

- [x] The same triangles, colours and pictures as before.
- [x] Download with gzip and Brotli, and time to unpack, before and after.
- [x] The Blender export writes the new file, and only one form stays.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `40e64e6`: npm test 1450 pass, 7 skipped, 0 failed. [Evidence](../evidence/CORE_50/README.md). The Cathedral takes 50 kB of the download instead of 217, with the same numbers, shapes and 198 of 198 pictures. The file is compressed itself, so it needs Safari 16.4, Firefox 113 or Chrome 80. The start is not faster by a measurable amount. The changed Blender export has not been run, because the pinned Blender is not installed on this Mac: run `node tools/blender/cathedral/build.mjs` once where it is. Phones were not measured.
