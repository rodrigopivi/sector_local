# MOD_26 · SectorLocal in Arequipa

The browser now resolves a registered instance before loading city code. The [definition](../../../src/instances/sectorLocalArequipa.ts) names the game, city revision, frame, spawn, opening and original save key. The [registry](../../../src/instances/registry.ts) supplies trusted loaders. The [opening binding](../../../src/instances/opening.ts) checks the city of the scenario and profile when requested.

| Link | Expected result |
| --- | --- |
| Default or `?instance=sectorlocal-arequipa` | Arequipa tour |
| `?play` | Walk |
| `?campaign=opening` | Begin M01 or resume progress |
| `?instance=sectorlocal-arequipa&campaign=opening` | Same campaign and save |
| `?instance=sectorlocal-arequipa&city=harbor` | Reject before mounting |

Unknown or repeated selection fields fail early. Harbor remains a development fixture. A broken opening download still allows walking. The existing key `sectorlocal.campaign.v1.arequipa` keeps the default player's progress in place. No save copying or format migration occurs. Other callers of the checkpoint service retain its existing default. A future instance needs its own key.

This step leaves local scene assembly and movement in place. The shared street loader still reads all districts. Isolate them in MOD_27 before adding foreign streets. M02 remains a preview.

## Checks

- `npm run test:changed` checks types and affected tests. The optional Anny reproduction needs local source inputs and was skipped. Use the normal system temporary directory for package tests so their compiler cannot inherit application types.
- `npm run test:smoke` passed in queued headless Chrome on WebGPU and WebGL 2. Both started in walk mode, walked, mounted a bicycle, rode and dismounted.
- Run `node tasks/evidence/MOD_26/verify.mjs` through the [browser queue](../../PARALLEL.md) from the worktree root. It builds under ignored QA output, starts a local preview and closes Chrome and the preview on exit.

The production check passed all five cases. An incompatible selection failed before mounting. The tour made zero opening requests. A fresh campaign displayed M01. A synthetic legacy completion displayed the M02 preview and retained the original save bytes. With every opening request blocked, Chrome retried, the warning appeared and the player's position changed with forward input. The production chunks excluded the development city and switcher. This checks startup behavior only. No art or performance comparison was made.
