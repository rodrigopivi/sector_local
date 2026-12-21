# SZ_01 • Installed city policy and pilot selection

First slice from local main b8ed82a. QA_28 B3 came from the compiler selecting the GEN_03 test inventory for production packs. The command line, packager and encounter now use the Arequipa registration and [manifest](../../../content/cities/arequipa/manifest.json). The fixture inventory requires an explicit flag.

## Reproduce from the repository root

```sh
node --test tests/sz_01.test.mjs tests/gen_03.test.mjs tests/gen_12.test.mjs
for id in mercaderes night portales; do
  node tools/generative/check.mjs arequipa "public/pilot/$id/pack.json"
done
npm test
node tasks/evidence/SZ_01/launch.mjs
```

Use `node tools/generative/compile.mjs arequipa INPUT NEW_DIRECTORY` for production. For GEN_03 examples insert `--fixtures` before the city in either command. The compiler validates the installed policy and at least one matching target. A selected variant also requires its own minimum revision. Host geometry, casting and objective binding checks still run at encounter preparation.

## Publishing and rollback

- V1 accepts registered keys only. The trusted host owns rights, resource types, player, follow and flags. An installation can narrow capabilities, parcels, resources, climates and factions. A 64 KiB UTF-8 limit and duplicate key checks apply to the original manifest in the CLI and packager. Check these before building since the browser bundles the parsed JSON.
- Add a safe lowercase selection ID, pack ID and minimum revision to the manifest, add a complete pack under `content/pilot/variants/<id>.json`, run `node tools/generative/packagePilot.mjs`, review output and rebuild for new selections. Mercaderes comes from the assembled index. Night remains a preset applied to that index until GEN_37. Existing links and `&night` remain valid.
- For an installed ID a compatible newer pack can replace the published data without rebuilding JS. Restore the previous verified directory to roll back, respecting the revision floor. Day and Night share a header, so header checks alone cannot detect swapping their payloads. Test the actual assembled bytes. Do not share cached payloads by header alone.
- Unknown selections fail before fetch. Unregistered resources, unknown pack IDs and stale revisions fail before actor preparation. The tests exercise all three published packs, Portales revision 4 from QA_28 and invalid inputs. No changes to ordinary launch or save format.

## Scope of verification

Harbor is a synthetic quay with two ground anchors. The independent installer has no city imports. Tests stage Arequipa → Harbor → Arequipa through SceneSession with synthetic resource values, inject failure and a stale ticket, then check zero retained registry entries and balanced disposal. This does not measure GPU ownership or run Harbor in the browser.

The next slice needs camera, ground, frontage, bicycle and resident adapter reservations. Keep the existing bootstrap until GEN_34 releases main.ts. Follow the [migration plan](../SZ_15/README.md) for real swaps, failed boot recovery, device checks and the product table. No campaign climates, mission rewards or faction handlers are enabled here.

## Results on the worker branch

- Node 22.19, focused checks above 14/14 including ten additional settled round trips with one live resource after each activation, no cross-city variant lookup and zero resources after disposal.
- Production build and type check passed. Relative to b8ed82a the same 38 files grew from 27,414,584 to 27,418,492 bytes. JS compressed separately per file at gzip level 6 grew from 478,082 to 479,351 bytes. No Harbor dockworkers marker in shipped JS.
- Headless Chrome 159.0.8154.110, Low, 960 × 600. All eight launches entered walking with no page error. Both WebGPU and forced WebGL 2 fetched zero pilot resources on ordinary play and the pilot chunk plus the selected pack on each encounter. No visual changes intended. These are launch checks, with no device performance or visual approval implied.
- Full npm test on the runtime diff passed 681/684. The optional GNM_INPUT check skipped. Riding measured 18.59 ms against walking at 16.67 ms on WebGPU and the shell test was terminated after stalling for 211 seconds. The serial rerun below passed 4/4 including shell in 2 seconds. WebGPU walking and riding measured 16.66 and 16.87 ms, WebGL 2 measured 16.66 and 16.65 ms. The focused run includes the subsequent test-only extension to ten round trips.

```sh
node --test --test-concurrency=1 --test-timeout=90000 tests/riding.integration.test.mjs tests/shell.test.mjs
```
