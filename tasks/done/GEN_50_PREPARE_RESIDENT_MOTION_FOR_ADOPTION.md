# GEN_50 — Prepare resident motion for adoption

Milestone: A3
Depends on: GEN_07, GEN_41, GEN_44
Priority: optional
Owner: iris
Writes: src/residents/pilot.ts, src/cities/arequipa/market.ts, tools/generative/clips, content/fixtures/gen41, tests/gen_33.test.mjs, tests/gen_41.test.mjs, tests/gen_50.test.mjs, tasks/evidence/GEN_50
Blocked by: none

## Outcome

Fix two findings of the QA_31 review before its device runs.

1. A removed resident stays in memory. Three.js r180 keeps a listener on every material until that material is disposed, and residents borrow the crowd's materials. Reproduce with ten mounts and removals: about 1.5 MB and one listener remain each time.
2. The clip library names its sources in the file a browser would download. The owner decided on 2026-12-21 that this credit belongs in the repository only.

## Acceptance

- [x] Ten mounts and removals leave no listener on the crowd's materials, and memory grows no faster than the city alone allows for, on WebGPU and WebGL 2. The shipped shopkeeper keeps its look, its glow and its draw calls.
- [x] The library a browser reads carries no provenance. A separate file in the repository records it for every clip, and publishing without complete rights still fails. The clip bytes do not change.

## Evidence and handoff

2026-12-21 • 2d90e69, integrated at ec3a216. [Evidence](../evidence/GEN_50/README.md). A removed resident no longer stays in memory: no listener remains, and over twenty removals the heap grew 2.2 MB against 2.1 MB in the city alone. The shipped shopkeeper looks the same with the same draw calls. The clip library a browser reads names no source, and the rights record beside it is required for publishing. On the merged tree the build passes, with 752 other tests passing, 2 skipped, and 62 browser tests passing. The city itself gains memory slowly with the crowd running, which needs its own card. QA_31 is next.
