# GEN_05 • Staged sessions and resource lifetime

Base 3b142d0, claim f2e7cc9. No production entry point imports the new modules. GEN_12 owns the pilot connection. GEN_22 may add an explicit cache budget later.

## Integration contract

1. Validate the pack with GEN_03 and resolve placements and resource keys through trusted city adapters. Construct one typed ResourceRegistry per asset family and share it across attempts. Supply the resolved city or library key with kind, version and variant. Local identities additionally include pack, revision, path and digest. The host loader must verify local bytes against the approved digest before returning. The registry does no file access.
2. Call SceneSession.prepare with a fresh detached scene and independent async passes. Each pass receives the candidate and a scope. Use scope.use to acquire shared resources. Register synchronous cleanup through scope.defer immediately after taking ownership of listeners, temporary controls or other side effects. Passes must await their work, cooperate with scope.signal and avoid mutating the live scene or accepting live input during preparation. A loader cleans up its own partial allocations if it fails.
3. The returned ticket activates once through a synchronous swap of session.current. The host should read current at a safe frame boundary. Failed preparation leaves current unchanged. Handle the rejected preparation promise, including AbortError on supersession. ResourceLoadError retains the resolved key and cause. Later cleanup errors go to the diagnostic callback without blocking other releases.
4. A new request cancels only the pending candidate. A stale ticket cannot cancel or publish its successor. Session cancel drains retiring attempts while keeping the active scene. Dispose permanently closes the session and drains outstanding work. Abort notifies listeners immediately. Cleanup runs in reverse order after passes and outstanding acquisitions settle, before releasing shared leases. A hung adapter can delay settlement indefinitely. Loaders must enforce appropriate timeouts.
5. The registry coalesces pending requests. Owned assets are disposed synchronously at the last release. Borrowed values remain with the host. Both leave the registry immediately at zero references. Cancellation of one consumer cannot abort a shared load.

## Verification

```sh
node --test tests/gen_05.test.mjs
python3 tasks/dispatch.py scope GEN_05
python3 tasks/check.py
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python npm test
```

Node 22.19.0, fake delayed loaders, real EventTarget, no game hooks. All 11 focused tests passed.

| Exercise | Loads | Failed loads | Owned disposals | Remaining references / pending loads |
|---|---:|---:|---:|---:|
| Ten overlapping replacements, two consumers each | 1 | 0 | 1 | 0 / 0 |
| Ten cold visits with one owned and one borrowed asset | 20 | 0 | 10 | 0 / 0 |
| Early rejection, late success, retry and cancel | 4 | 1 | 3 | 0 / 0 |
| Two consumers of one failing load | 1 | 1 | 0 | 0 / 0 |

The replacement test kept the same material identity and two listeners at every visit. Ten events produced 20 callbacks. After repeated disposal there were zero listeners and zero registry entries. The failure test retained the previous scene through delayed completion, then removed late state and listeners before disposing the material. Separate cases covered same-turn cancellation, reentrant disposal during abort, failed cleanup, stale tickets and key isolation.

An additional Node stress check staged 100 attempts against one library material. Each pass acquired the material and waited on a separate deferred promise. The newest attempt completed first and activated. Releasing the previous 99 in reverse order yielded 99 AbortErrors, one remaining live lease and no stale commit. Final counters were one load, one disposal and zero pending loads, entries or references.

Strict TypeScript passed. The production build matched all 31 files of the preserved 4acb08b baseline, also verified for GEN_03. No startup, scene or asset changes. These tests measure ownership and cleanup with synthetic adapters. They do not establish frame times or GPU memory usage on physical devices.

The parallel npm test run passed 601/604. The default debug overlay timed out waiting for 20 frames. WebGPU bicycle frame interval and WebGL 2 bicycle CPU time exceeded thresholds. All three passed without changes under `node --test --test-concurrency=1 --test-name-pattern='on default renderer|ride a parked bicycle with the keyboard' tests/debug.test.mjs tests/riding.integration.test.mjs`. Headless riding frame intervals on retry were 17.13 and 16.90 ms respectively. Parallel timing variability remains unresolved.
