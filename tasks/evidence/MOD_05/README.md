# MOD_05 — Checks, family defaults and overrides in gen-core

24 December 2026.

| Now in `packages/gen-core` | Stays in the game |
|---|---|
| Reading JSON with the place of each mistake, refusing repeated members | The limit of 1 MiB for a pack |
| Checking a value against a schema the caller brings | The schema of a pack, `content/schema` |
| Which IDs exist, who needs them, what stands on what | Which field points to what |
| Family defaults, limits, permitted overrides, where each value came from | Families of the game, anchors, ground, scenarios |
| | The rules of a city: licences, consent, installed resources |

`src/generative/validate.ts` went from 310 to 178 lines and `resolve.ts` from 302 to 188. Both keep their public names.

**Same behaviour.** 60,000 packs went through the old and the new code: whole ones, and ones with fields changed, removed, repeated or cut off, with damaged families and scenarios. Every result was the same text. Every error had the same code, place and message. 5,355 were accepted. The errors were of 18 kinds, two of them crashes on input the game never gives (damaged families), which are also unchanged.

**Installing packages.** Two tools of the game run in plain Node and could not find `gen-core` in the `node_modules` that worktrees shared. Packages are now installed the normal way: `npm ci` in every worktree, about one second and 110 MB. The aliases of MOD_03 in `vite.config.js` and `tsconfig.json` are gone.

Checks stop at the first mistake, as before. The design of MOD_02 asks for all mistakes at once. That comes with the format `world-pack/2`, not with this move.

Own work, from GEN_01 and GEN_04. No data of Arequipa moved.

Full tests: see [MOD_08](../../done/MOD_08_PROVE_THE_CORE_ALONE.md). One run covers MOD_05 to MOD_08.
