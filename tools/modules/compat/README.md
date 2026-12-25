# Old examples

Each folder is what somebody wrote for one version of the packages: the example of that time, a program with types, and the results it gave then. `node tools/modules/check.mjs` runs them all against the packages of today.

- **Never edit an old folder.** If one fails, the packages broke a promise. Repair them, or raise the first number of the version and say it in the changelog.
- A release adds a folder. Record its results once with `node tools/modules/check.mjs --record VERSION`. It refuses to write over old results.

| Folder | Made with |
|---|---|
| `0.0.0` | The first packed builds: `gen-core` at `5dca440`, `world-builder` at `cebecd4` |
