# GEN_50 resident motion prepared for adoption

2026-12-21 • Iris • base `c3d64c5`

Two findings of the QA_31 review are fixed. A removed resident no longer stays in memory, and the clip library a browser would download no longer names its sources.

## Changed

- `src/residents/pilot.ts`: `ownShared` gives a resident its own copies of the crowd's materials. They share the crowd's textures and are disposed after the resident.
- `src/cities/arequipa/market.ts`: the shipped shopkeeper uses it.
- `tools/generative/clips`: origin and rights now go to `rights-<hash>.json` beside the library, for the repository only. Publishing without complete rights still fails, and so does opening a library whose record is missing or does not match.
- `content/fixtures/gen41`: `library.json` rebuilt without provenance. The clip pack is byte-identical.
- `tests/gen_33.test.mjs`: it required the shopkeeper to wear the crowd's own clothing material, which was the cause of the leak. It now requires a private copy with the crowd's texture, released once.

## Memory

Three.js r180 keeps a listener on a material for every object drawn with it, until the material is disposed. Residents used the crowd's materials, which outlive them.

Ten mounts and removals in the game, headless, after forced garbage collection. The city alone waits about as long.

| | WebGPU MB per cycle | WebGL 2 MB per cycle | Listeners left per cycle |
|---|---|---|---|
| City alone | 0.42 | 0.22 | 0 |
| Resident, borrowed materials (before) | 2.14 | 1.64 | 1 |
| Resident, own materials (now) | 0.70 | 0.43 | 0 |

The remaining gap was checked on WebGPU with heap snapshots over twenty shorter cycles. The heap grew 2.2 MB with residents and 2.1 MB in the city alone. No mesh, geometry or bone was among the classes that grew.

**Separate finding.** The city alone keeps gaining small closures in this tour view with the crowd running, about 2 MB in half a minute. That is not from residents and is not fixed here.

## Shopkeeper

- Draw calls (173) and triangles (1,779,623) are unchanged.
- Longest frame while greeting, WebGPU, 11 starts each: 33 to 83 ms before, 17 to 83 ms now. WebGL 2, three starts each: 33 ms before, 17 to 33 ms now.
- `shopkeeper.jpg`: WebGPU above and WebGL 2 below, before on the left and now on the right.

## Checks

- Test files without a browser: 748 pass, 2 skipped because they need local model inputs, 0 fail.
- The ten that open a browser: 62 pass, 0 fail, before SZ_21 was merged in.
- `npm run build` passes.

```
node --test tests/gen_50.test.mjs tests/gen_33.test.mjs tests/gen_41.test.mjs
node tools/generative/clips/compile.mjs --check
```

The memory runs use `tasks/evidence/QA_31/live.mjs` on `codex/qa_31-iris`.

## Limits

- Any future resident that can be removed must use `ownShared`. Nothing enforces it.
- Not measured on a physical phone or in a headed browser.
- The rights record is in the repository's fixtures. An integration that copies the whole folder into the build would ship it.

## Next consumer

QA_31, for its laptop and phone runs.
