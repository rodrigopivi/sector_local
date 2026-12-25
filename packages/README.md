# Packages

Parts of the engine that know nothing of the game. They are private npm workspaces of this repository. Nothing here is published, and the licence is an open decision of Rodrigo (MOD_18).

| Package | For |
|---|---|
| [gen-core](gen-core/README.md) | Identities, seeds, records, checks |

## Rules

`node tools/modules/boundaries.mjs` checks these, and so does `tests/mod_03.test.mjs`.

- A package imports its own files, and other packages only when its `package.json` names them. It never imports the game.
- No Three.js, page, network, clock or `Math.random`. The packages are type-checked without the browser's types, so `document` does not even exist there.
- The game imports a package by its name, never a file inside it. What `exports` does not list is private.
- No Arequipa data, photos, characters or story, and no name from them.
- Every README lists where its files come from and their licence.

## How the name is found

`vite.config.js` and `tsconfig.json` point each name at the folder in the same checkout. npm also links the packages into `node_modules`, but worktrees here share one `node_modules`, and that link would lead all of them to one copy.

A script in plain Node uses Vite's `ssrLoadModule`, as the tests do.

## Adding one

1. Make `packages/NAME` with `package.json`, `README.md` and `src/index.ts`.
2. Add the name to `paths` in `tsconfig.json` and `packages/tsconfig.json`.
3. Run `npm install --package-lock-only`, then the check.
