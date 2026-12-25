# MOD_03 — Private workspaces

24 December 2026. `packages/` holds the parts that know nothing of the game. [Its page](../../../packages/README.md) has the rules. The first package is `gen-core`, empty until MOD_04.

- **Names lead to the same checkout.** Our worktrees share one `node_modules`, so the link npm makes there would lead all of them to one copy. `vite.config.js` and `tsconfig.json` point each public name at the folder beside them. A test checks it.
- **The compiler helps.** Packages are type-checked without the browser's types and without any other types.
- **`tools/modules/boundaries.mjs`** refuses: imports of the game, Three.js or anything that is not a package here, files a package does not export, imports chosen at run time, `Math.random`, `Date`, `globalThis`, names of the game, packages that are not private, rings between packages, and files without a line about their origin. A test breaks 16 rules one by one.
- `npm run typecheck` checks both. All other commands are the same.

## Checks

- In a fresh clone: `npm ci` and `npm run build` pass.
- Full tests on `483a7b8`, together with MOD_04: 1,309 tests, 1,302 pass, 7 skipped, 0 fail. MOD_03 alone ran only the type check, its own tests and those of MOD_01 and MOD_02.

## Limits

- The search for names of the game is a list of ten words. It does not know every street.
- A plain Node script cannot import a package by name from a worktree with the shared `node_modules`. It goes through Vite, as the tests do.
