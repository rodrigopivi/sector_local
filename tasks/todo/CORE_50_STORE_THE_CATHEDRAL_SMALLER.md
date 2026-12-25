# CORE_50 — Store the shapes of the Cathedral in a smaller file

Milestone: A3
Depends on: ENG_07
Priority: optional
Owner: unassigned
Writes: src/cathedralModel, tools/blender, tests/core_50.test.mjs, tasks/evidence/CORE_50
Blocked by: none

## Outcome

[ENG_07](../evidence/ENG_07/README.md): the parts of the Cathedral take 207 kB of the download as JSON with gzip. Written as plain differences in 16 bits they take 59 kB, with the same triangles and no library. Large shapes are meant to be compact binary files named by a definition, so follow the format of the [world pack](../evidence/MOD_02) where it fits.

## Acceptance

- [ ] The same triangles, colours and pictures as before.
- [ ] Download with gzip and Brotli, and time to unpack, before and after.
- [ ] The Blender export writes the new file, and only one form stays.
- [ ] Run npm test.

## Evidence and handoff

Pending.
