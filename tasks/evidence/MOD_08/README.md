# MOD_08 — The core alone

24 December 2026. `gen-core` installs from one packed file into an empty project and plays a small invented encounter there.

- **The example**, [ferry.mjs](../../../packages/gen-core/example/ferry.mjs): a boat, a ferryman and a quest in JSON. It reads, checks, fills in defaults and seeded values, loads two models, plays with a second try, saves halfway, goes on and releases everything.
- **The packed file** comes from `node tools/modules/pack.mjs gen-core OUT`: JavaScript, types, README and example, without the TypeScript sources. The repository keeps using the sources. Nothing was published.
- **The interface and what stays the same** are in [the README of the package](../../../packages/gen-core/README.md).

`tests/mod_08.test.mjs` packs it, installs it without a network in a new folder and checks: nothing else is installed; no name of the game, path of this machine or Three.js is inside; the example gives the same result as here while `fetch`, `navigator`, `WebSocket` and `localStorage` throw; a strict TypeScript file compiles against the types.

## Limits

- Types need `AbortSignal`, which comes with the types of the browser or of Node.
- Only Node 22 was tried. No browser or worker ran the packed file.
- The version is 0.0.0 and the licence is open (MOD_17, MOD_18).

## Full tests of MOD_05 to MOD_08

A first full run on `5dca440` found three failures in MOD_06 and MOD_07: two evidence scripts still loaded a moved file, and the wording of a campaign error had changed. All three are fixed. The final run was made on `821ed8f`, which also holds MOD_09: 1,332 tests, 1,325 passed, 7 skipped, none failed (1,280 without and 52 with a browser, both graphics interfaces).
