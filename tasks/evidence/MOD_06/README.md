# MOD_06 — Loading and swapping in gen-core

24 December 2026. `ResourceRegistry` and `SceneSession` of GEN_05 moved to `packages/gen-core`.

- **The caller names a resource.** `new ResourceRegistry(load, idOf)`: equal names share one load. The game keeps its own names (library, city, local file with checksum) in `src/generative/resources.ts`.
- **The session moved whole.** Only its types became more general. `src/generative/session.ts` is gone and its five users import `gen-core`.
- The package declares the few things it uses that are not part of the language: `TextEncoder`, `AbortController`, `console.error`.

`tests/mod_06.test.mjs` uses invented things in plain Node: a double load, a failed load, a second try, a failed and a cancelled preparation beside a live scene, a load others still wait for, repeated teardown. Each owned thing is released once. The older tests of GEN_05, GEN_42, DCC_02 and SZ_01 pass with the new place.

Four evidence scripts that tests or people still run load the session from `gen-core`: SZ_15, GEN_42, GEN_43 and `scene.mjs` of GEN_44. The first full run had missed two of them, and the tests of GEN_43 and GEN_44 failed. `capture.mjs` of GEN_44 is history: it needs the version it was made with.

Own work, from GEN_05. No data of Arequipa moved. Full tests: see [MOD_08](../../done/MOD_08_PROVE_THE_CORE_ALONE.md).
