# SZ_13 · City dependency audit

Reviewed GEN_12 at `1c91d44` on the planning checkout `f85294e`. Keep the greeting opt-in and leave campaign progress untouched. QA_28 decides adoption independently. This audit changes no game code.

## Reproduce the inventory

From the repository root with the locked dependencies installed, run

```sh
node --check tasks/evidence/SZ_13/audit.mjs
node tasks/evidence/SZ_13/audit.mjs | diff -u tasks/evidence/SZ_13/imports.md -
```

The [inventory](imports.md) follows relative static imports and re-exports from 14 TypeScript files, records type-only imports separately and prints shortest paths. The [script](audit.mjs) flags selected city paths and asserts that six candidate core modules reach none. Counts describe source dependencies. Dynamic imports, host callbacks, literal IDs, aliases, actual downloads and tree shaking need separate checks. A marker identifies a review target, not necessarily code to move.

## Findings and ownership

- **Reusable candidates.** Contracts, validation, identity, resolution, resources and session have no selected city imports. Keep identity and resource lifetime here. Separate generic structural checks from supported behavior. The validator rejects unsupported pilot weather and steps at `src/generative/validate.ts` lines 191 and 242. Retain those rejections until the host explicitly supports each capability.
- **Content and policy.** The pilot entry reaches 61 files including 22 markers. It selects the Mercaderes pack, keeper data and route. The import-free value graph of `pilotCity.ts` still contains local policy. Keeper shot IDs, dialogue and pilot progress belong with this experience. Keep the pilot ledger separate from campaign saves. Check the same host policy in production packaging and runtime. The GEN_03 compiler fixture inventory is test data.
- **Geometry.** Frontage construction depends directly on Mercaderes routes and builders. Bicycle placement also reaches parking and the frontage adapter. Inject a city-owned lot and parking lookup. Keep the current footprints, registration order and collision ownership until parity passes.
- **Camera and people.** The pilot camera imports clearance through `follow.ts`, which imports elevations and passage layout. Inject clearance and ground queries so changing cities cannot reuse Cathedral assumptions. The resident adapter imports resident looks and the pilot reaches pedestrian traversal. Let the city supply appearance catalogs and walkable anchors.
- **Boot.** The opt-in pilot loads dynamically in `src/main.ts`, while the ordinary world imports Arequipa systems statically. Running a synthetic pack through validation alone cannot prove that another city can start or unload.

## Proposed SZ_01 stages

1. **Contract first.** Use the existing reservation for `src/generative/city/`, `content/cities/arequipa/manifest.json`, `content/fixtures/cities/`, `tests/sz_01.test.mjs` and SZ_01 evidence. Validate version, city and pack IDs, local resources, climate, factions, anchors and mission capabilities before side effects. Reject unknown capabilities, missing references, duplicate IDs and paths outside the approved local catalog. Freeze an owned copy. Match data to trusted builders registered by the application. Content cannot select executable module paths.
2. **Instance boundary.** Propose a CityHost with a city ID, immutable catalog, anchor lookup, ground height at world X/Z, camera clearance and factories for city builders. Positions and distances use metres, Y up. Reject missing anchors explicitly. Pass the host into each session. Namespace persistent keys by city, pack and record, and scope transient leases to the session. Preserve existing seed vectors and pilot save behavior. Test two fixtures with identical local names, distinct anchors and heights, then switch back.
3. **Integrate under expanded reservations.** Before wiring, reserve `src/cities/arequipa/`, `src/main.ts`, `src/generative/pilot.ts`, `pilotCity.ts` in that directory, the affected adapters, camera, validation and packaging files, and integration tests. Keep the Arequipa registration outside the reusable engine. Start with camera queries, then the frontage, bicycle and resident adapters one at a time. Reserve `src/follow.ts` separately if extracting clearance. Compare matched views, occupancy, collision, camera restoration and draws after each step. Preserve the default route and its zero pilot downloads.
4. **Swap and rollback.** Prepare a detached candidate, validate it and warm required resources before publishing its instance. Cancel stale completions by generation. On failure dispose only candidate leases and retain the previous city, pose, input and save. On success detach the old listeners, colliders, scene nodes and cache leases exactly once. Inject missing resources, delayed completions, cancellation and repeated swaps. Check live counts after warmup, untouched campaign storage and restoration of the original view. Test a real minimal instance without Arequipa registration. Inspect its transitive graph and network requests. Run focused tests, npm test and the matched WebGPU and WebGL 2 matrix before closing.

## Decisions after QA_28

Keep SZ_01 blocked on QA_28. On hold, fix and rerun the failed criteria against the reviewed build before expanding. On pass, use the measured startup, jump, riding and teardown baselines. Keep the under-30-MB cold transfer target before control. Apply the proposed pilot holds for median paired p95 regression above 10% or a new reproducible interaction gap above 100 ms. Record physical-device coverage separately.

CORE_05 still depends on completed ART_03, pending UI_01 and QA_28. Existing settings, paving quality selection in main and output scaling in walk are separate controls. Keep localized controls under UI_01. If localization remains deferred, propose a separately scoped loading and retry task after QA_28 using the measured transfer breakdown. Preserve the current dependencies until that split is approved.

After SZ_01 freezes the interface, GEN_20 and SZ_02 can consume it independently subject to their cards. SZ_03 also needs CORE_05. Verify the [product table](../../../GAME_DESIGN_PLAN.md) against the opening capabilities. M01 uses Bright Day in Plaza de Armas, the pigeon flock, tourist panic bonus, air rifle / silenced pistol and cash. M02 uses Sunny Afternoon, the fountain theft and chase through the Portales, tackle or disable, and sprint-tackle and stamina rewards. Keep these in campaign data. Preserve ordinary Cathedral exploration outside designated encounters.
