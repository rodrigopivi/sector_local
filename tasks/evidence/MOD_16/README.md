# MOD_16 — Origin and rights of every packed file

25 December 2026. Facts and doubts, not legal advice.

**Nothing from outside and nothing of the game was found in `gen-core` or `world-builder`. They still cannot be published: no licence is chosen, and three questions below need the owner.**

`node tools/modules/rights.mjs` makes the list and fails on a problem. The origin of each file is in [origins.json](../../../tools/modules/origins.json): old place, card, commits, who, methods.

## What would leave

A package can be packed in two ways. `npm pack` in its folder gives the TypeScript sources. `tools/modules/pack.mjs` gives the built file that others would install. Both were checked, 96 files together.

| Package | Folder | Built | Needs |
|---|---:|---:|---|
| `gen-core` | 15 files, 49,809 bytes | 24 files | Nothing |
| `world-builder` | 21 files, 95,059 bytes | 36 files | `gen-core`, which is ours and needs nothing |

No outside package is needed, directly or through another one. The built files come from the TypeScript compiler (Apache-2.0). They hold none of its helper code.

## Where it comes from

Git names one author for every file, the owner. The licence of each is the same: **none chosen, so nobody else may copy it yet.** None needs an attribution to somebody else, as far as was found.

| Files | Origin | Assistant |
|---|---|---|
| gen-core `identity.ts` | The game, GEN_04 (`c2c34f8`), moved by MOD_04 | Named in the commits |
| gen-core `families.ts` | The game, GEN_04 (`c2c34f8`, `05d647b`), moved by MOD_05 | Named in the commits |
| gen-core `document.ts`, `schema.ts`, `references.ts` | The game, GEN_03 (`8020c5e`), moved by MOD_05 | GEN_03: only on the card (codex). MOD_05: in the commit |
| gen-core `resources.ts`, `session.ts` | The game, GEN_05 (`34977ba`), moved by MOD_06 | GEN_05: only on the card (codex). MOD_06: in the commit |
| gen-core `sequence.ts` | Written new in MOD_07, after rules of the game, GEN_20 (`413f2e8`) | GEN_20: only on the card (codex). MOD_07: in the commit |
| gen-core `records.ts` | Written new in MOD_15, after the deleted sketch of MOD_02 | Named in the commit |
| gen-core `index.ts`, `globals.d.ts`, `example/`, README, manifest | Written in the package, MOD_03 to MOD_15 | Named in the commits |
| world-builder, all 21 files | Written in the package, MOD_09 to MOD_15 | Named in the commits |

`blocks.ts` follows rules of GEO_06, and `houses.ts` and `frontage.ts` rules of GEO_07 and GEN_13. Only rules were taken, no data.

### Known methods

| Method | In | Terms at the source |
|---|---|---|
| FNV-1a | `identity.ts` | [CC0](http://www.isthe.com/chongo/tech/comp/fnv/index.html) |
| Last step of MurmurHash3 | `identity.ts` | [Public domain](https://github.com/aappleby/smhasher/blob/master/src/MurmurHash3.cpp) |
| SFC32 | `identity.ts` | [Public domain](https://pracrand.sourceforge.net/license.txt) |
| SplitMix, 32 bits | `identity.ts` | The [64-bit code](https://prng.di.unimi.it/splitmix64.c) is public domain. Where the 32-bit form comes from is not recorded. [A public one](https://github.com/bryc/code/blob/master/jshash/PRNGs.md), marked public domain, has the same factors and another first shift |
| Length of a degree, clipping (Sutherland and Hodgman), normals (Newell) | `maps.ts`, `areas.ts`, `shapes.ts` | Published methods. Terms not looked up |

These methods leave little room to write them differently, so likeness alone does not show copying. No record says whether a page was open while they were written.

### Compared with other code

Runs of 25 words and signs were compared with 1,577 code files: installed packages, among them Three.js, Rollup, Vite and TypeScript, and the game. With outside code one single run is shared, in `document.ts` with Rollup. With the game, the longest likeness is the clipping in `areas.ts` and in `tools/ground/coplanar.mjs`, both of this project. Code that is not installed here cannot be found this way.

## Tests and fixtures

None is packed. Tests of the packages use invented content, except these:

| Test | Reads | Rights |
|---|---|---|
| `mod_10` | The map frame of GEO_02 and the guessed ground of GEO_04 | Data of Arequipa. The ground file names no source outside the project |
| `mod_12` | `tasks/evidence/GEO_06/blocks.json` | OpenStreetMap, ODbL |
| `gen_04`, `mod_04` | Vectors and content of the game | Game content |

If the packages move to a public repository, these tests must stay behind or get invented data.

## What the check refuses

- A packed file without an origin, an origin without its file, a method or outside package without recorded terms.
- An import of the game, of Three.js or of anything the manifest does not name, also in the examples.
- Any kind of file other than `.ts`, `.js`, `.mjs`, `.json` and `.md`, and text with packed binary data.
- Names of the city, its places and the story, coordinates of the city, sentences from `content` and `src`, and five numbers in a row from any data file of the game.
- Private paths, mail and network addresses, names of contributors (asked from git, not written down) and what looks like a password or key.

`tests/mod_16.test.mjs` runs it. It also copies the packages to a temporary folder and adds an invented photo, a `.env`, an unknown source file, forbidden imports, a private path, a false key, a copied sentence, copied numbers and more: 22 bad files or manifests and 3 bad records. Each is found with the expected message.

**What it cannot see:** foreign code pasted into a file that already has an origin, a story told in new words, and a name that is not on its list. Changes of the packages still need a reader.

## Before publishing

For the owner:

1. **Licence.** The manifests say `UNLICENSED` and there is no licence file. Each package needs a licence, its text in the packed file and the name of the holder.
2. **Work with assistants.** Nearly all of this code was written with AI assistants. Whether and how far that code is protected, and what the terms of each assistant ask, is a legal question. It is open.
3. **Who wrote the older parts.** GEN_03, GEN_05 and GEN_20 name an assistant on the card and not in the commit. The owner should confirm that nobody else contributed.

For MOD_17:

- **Say which files may leave.** The manifests have no `files` list, so `npm pack` in the folder takes everything there, also a forgotten `.env`. The test shows it.
- **Choose one way to pack.** The folder gives TypeScript sources, which Node does not run from an installed package.
- **Clean the READMEs.** They go into the package and speak of cards and of files of the game, and link to pages outside it.

Corrections for the README of `gen-core`: git shows GEN_03, not GEN_01, for `document.ts`, `schema.ts` and `references.ts`, and GEN_20, not SZ_02, for the rules behind `sequence.ts`. Its remark that MOD_16 checks `identity.ts` can go.

## Old copies

`src/generative/identity.ts` and `resources.ts` are thin wrappers with the names of the game. `session.ts` is gone. `validate.ts` and `resolve.ts` keep only what the game needs.

## Checks

Tested commit: `159f7e3`. The commit after it adds only this page.

| Check | Result |
|---|---|
| `node tools/modules/rights.mjs` | 96 files, 0 problems, about 2 seconds |
| `tests/mod_16`, `mod_03` and `mod_01` | 14 of 14 |
| `npx tsc --noEmit` | Passes |
| `npm test`, one full run | **1,394 of 1,403 pass, 7 skipped, 2 failed** |
| `capture` alone | 7 of 7 |
| `riding` alone, five times | 4 of 5 runs pass |

- **`capture`** failed because the coordinator stopped its browser, which had hung for 18 minutes without opening a page. Why it hung is not known.
- **`riding`** failed with `Cannot read properties of undefined (reading 'usedTimes')`, when a person with a pushchair leaves the scene. ENG_05 saw the same. It came once more in the five runs, this time with WebGL 2. This card changes no file of the game, so the error is in the game already. It needs a card of its own.

Not checked: whether the names `gen-core` and `world-builder` are free on npm. The four pages about the known methods and the public 32-bit SplitMix were read through a tool that quotes them, not in full.
