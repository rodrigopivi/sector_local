# Packages

Parts of the engine that know nothing of the game. They are private npm workspaces of this repository. Nothing here is published to npm. The [licence of the repository](../LICENSE.md) covers them.

| Package | For |
|---|---|
| [gen-core](gen-core/README.md) | Identities, seeds, records, checks |
| [world-builder](world-builder/README.md) | Streets, blocks and houses as plain arrays |

## Rules

`node tools/modules/boundaries.mjs` checks these, and so does `tests/mod_03.test.mjs`.

- A package imports its own files, and other packages only when its `package.json` names them. It never imports the game.
- No Three.js, page, network, clock or `Math.random`. The packages are type-checked without the browser's types, so `document` does not even exist there.
- The game imports a package by its name, never a file inside it. What `exports` does not list is private.
- No Arequipa data, photos, characters or story, and no name from them.
- Every README lists its source files, and `tools/modules/origins.json` says where each one comes from.
- READMEs and changelogs are packed. They speak to strangers: no cards, no files of the game, no links outside the package.

## How the name is found

npm links each package into `node_modules` when it installs. Node, Vite and TypeScript then all read the same `package.json`. **Run `npm ci` in every worktree.** It takes about a second. A `node_modules` shared between worktrees cannot work: its link leads to one copy.

## Adding one

1. Make `packages/NAME` with `package.json`, `README.md`, `CHANGELOG.md` and `src/index.ts`, and its lines in `tools/modules/origins.json`.
2. Run `npm install`, then the check.

## Version numbers

`MAJOR.MINOR.PATCH`. Before 1.0.0 MINOR takes the place of MAJOR.

| Change | Number |
|---|---|
| The same input gives another result: a draw, an ID, a lot, a house, a shape, a saved state that no longer opens | MAJOR, **also when it repairs a mistake** |
| An export, field or option goes, is renamed or becomes required. Something accepted before is refused. `code` or `at` of a mistake changes. A newer Node or language is needed | MAJOR |
| A new export or optional field. Old input gives the old result | MINOR |
| Faster, clearer messages, documents, a repair that changes no result | PATCH |

- New rules for choosing are better offered beside the old ones, for example behind a new optional field. Then they are MINOR.
- `world-builder` names one exact version of `gen-core`, because its results depend on the draws. A MAJOR change of `gen-core` that changes results is one of `world-builder` too.

## Checking and packing

`node tools/modules/check.mjs` does everything a release needs except releasing: origins, one packed file for each package, a clean install without a network, the examples, the types, a dry run, and the old examples in `tools/modules/compat`. `tools/modules/pack.mjs` is the only way to pack.

**With each release** write the changelog, change the version in `package.json` and in the package that names it, run `npm install`, and add a folder for the new version to `tools/modules/compat`. Never edit an old folder there. Only a MAJOR change may remove one.

Nothing is released without the owner's explicit yes.
