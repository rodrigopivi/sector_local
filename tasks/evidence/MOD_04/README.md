# MOD_04 — Identities and seeded streams in gen-core

24 December 2026. The rules of GEN_04 now live in `packages/gen-core/src/identity.ts`.

- **Nothing in the city is drawn anew.** The 12 published vectors and 3 hashes give the same numbers through the package, through the game and in the independent Python version.
- **The first part of every key belongs to the caller.** `streams('aqp-stream/1')` is this game. The package has no text of the game.
- **The game keeps `src/generative/identity.ts`** with its label and the order city, pack, record. It is the place where the game chooses its label, not a copy, so it stays. All old import paths work.
- **The identity of a record** takes a list of owners instead of a city and a pack. The texts are the same as before.
- Public: `streams`, `hash32`, `identity`, `IdentityError` and three types. The seed expanders stay private.

## Checks

- Full tests on `483a7b8`: 1,309 tests, 1,302 pass, 7 skipped, 0 fail.
- `tests/mod_04.test.mjs`: published numbers, order of records, another label, exact text of identities.
- `tests/gen_04.test.mjs` also reads the new file when it checks that nothing uses a clock, a page or `Math.random`.

## Rights

Own work, written for GEN_04 from published recipes named in the README of the package. MOD_16 checks their terms. No data of Arequipa moved. The vectors stay in `content/fixtures/gen04`, because they hold the label and pack names of the game.
