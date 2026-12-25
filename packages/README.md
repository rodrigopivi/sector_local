# Packages

Parts of the engine that know nothing of the game. They are private npm workspaces of this repository. Nothing here is published, and the licence is an open decision of Rodrigo (MOD_18).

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
- Every README lists where its files come from and their licence.

## How the name is found

npm links each package into `node_modules` when it installs. Node, Vite and TypeScript then all read the same `package.json`. **Run `npm ci` in every worktree.** It takes about a second. A `node_modules` shared between worktrees cannot work: its link leads to one copy.

## Adding one

1. Make `packages/NAME` with `package.json`, `README.md` and `src/index.ts`.
2. Run `npm install`, then the check.
