# MOD_17 — Versions and package checks

25 December 2026, on base `3c8bf65`. Both packages could be released from here, once the owner says so and a licence is chosen. Nothing was published. Both stay `private`, `UNLICENSED` and at version 0.0.0.

## What there is now

- **One way to pack:** `tools/modules/pack.mjs`. A `files` list says what may leave: `dist`, `example`, the changelog, and the README and manifest that npm always adds. `npm pack` in the folder of a package stops and names the right command.
- **READMEs for strangers.** No cards, no files of the game, no links outside the package. `rights.mjs` refuses them from now on. The origins are corrected.
- **A changelog in each package**, packed with it.
- **A rule for version numbers**, in [packages/README.md](../../../packages/README.md) and shorter in each package. The same input must give the same result. A change of results is a breaking one, also when it repairs a mistake.
- **`node tools/modules/check.mjs`** does everything a release needs except releasing, in about 5 seconds.
- **A workflow**, [packages.yml](../../../.github/workflows/packages.yml), runs that check for changes under `packages` and `tools/modules`. It may only read, has no secret and releases nothing.

## The check

In a temporary folder outside the repository, with an empty npm cache and an address where nobody answers:

| Step | Result |
|---|---|
| Origins, imports, contents (`rights.mjs`) | In order |
| Files that leave | `gen-core` 25, `world-builder` 37, all on the list |
| Install without a network | The two packages and nothing else |
| Examples with plain Node, with page and network blocked | Both run |
| Types, strict, `nodenext` and `bundler` | Fit |
| Old examples | Same results |
| Dry run of a release | The same files, nothing sent |

**Old examples.** `tools/modules/compat/0.0.0` holds the examples as they were first packed (`5dca440` and `cebecd4`), a program with types for each package, a saved state, and mistakes with their places. Their results were recorded with the packages of those commits, not with today's. The packages of today give the same. The code of the packages has hardly changed since, so the stronger proof is the reverse: with one draw less at the start of a stream, or windows 1 cm deeper, the check fails and names the first difference. It also finds a missing export and a changed type.

**The dry run does not test `private`.** npm 11.6.0 lets `npm publish --dry-run` pass for a packed file marked private. Its code shows that the refusal comes only in the real step. That was read, not tried.

## Repaired on the way

- **The tools depended on the folder they were started in.** Started in another checkout without its `node_modules`, they looked at that one and reported "Cannot find module 'gen-core'". Now they look at their own checkout or at the one named, and find the packages without `node_modules`. The old fault was reproduced first, and a test covers it.
- **`town.mjs` printed nothing** when its path had a space or a link in it.

## Checks

| Check | Result |
|---|---|
| Build of the game, before and after | 66 files, byte for byte the same |
| JavaScript and types in the packed files, before and after | The same |
| `package-lock.json` | npm would not change it |
| `npx tsc --noEmit`, for the game and the packages | Passes |
| `npm test`, one full run | 1,408 of 1,415 pass, 7 skipped, 0 failed |

Tested commit: `a21d98e`. The commit after it adds only this page.

## Not verified

- **The workflow has never run.** It names `actions/checkout@v4` and `actions/setup-node@v4` from memory. Neither was downloaded or looked up. Tags can be moved, so fix them to a commit before relying on them.
- `npm ci` in the workflow downloads the tools of the whole project. That is the only network use.
- Everything ran on one Mac with Node 22.19. Whether Linux gives the same last digits is not known. The first run of the workflow will tell.
- No browser or worker loaded the packed files.

## For the release (MOD_18)

- A licence, its text in each package, the name of the holder, and `private` removed. All are decisions of the owner.
- The first version number. 0.0.0 is only a placeholder.
- The changelogs say "not released" until then.
