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

- V1 accepts registered keys only. The trusted host owns rights, resource types, player, follow and flags. An installation can narrow capabilities, parcels, resources, climates and factions. The CLI, packager and browser now apply the 64 KiB limit, strict UTF-8 decoding and duplicate key checks to the original manifest bytes. See phase 6.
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

## Phase 2 • City services for the greeting

Control revision c9f2262 (same runtime as de1a404). The [Arequipa market](../../../src/cities/arequipa/market.ts) owns the installed variant, terrain, parcel and parking services, keeper casting, spawn and presentation bindings. GEN_34 still calls the same opt-in pilot API. The CLI and review tools retain their original registration import.

The [shared encounter](../../../src/generative/city/encounter.ts) prepares and releases the actor, bicycle, UI and shot using those bindings. The live shot uses the validated mission request, gaze and follow IDs. Follow and conversation cameras share one clearance implementation. A blocked shot must relinquish input even when another city instance uses different clearance rules.

### Reproduction

Run in the candidate root with separate dependencies for the control. Use a fresh output directory per comparison. Let each browser run finish before starting another.

```sh
node --test tests/follow.test.mjs tests/gen_0{6,7,8,9}.test.mjs tests/gen_12.test.mjs tests/gen_33.test.mjs tests/sz_01.test.mjs
node tasks/evidence/SZ_13/audit.mjs
npm test
node --test --test-name-pattern='keyboard on the default renderer' tests/riding.integration.test.mjs
node tasks/evidence/SZ_01/parity.mjs /path/to/control qa-output/SZ_01/pair1
node tasks/evidence/SZ_01/launch.mjs
```

The audit finds zero city markers under the shared encounter and camera. The SZ_01 test also builds the encounter as an independent browser entry and checks the emitted module list. Arequipa's entry still imports the production builders. Test overrides supply unavailable ground, missing parcel and portrait, an occupied bicycle ID, a tracked parking factory and blocked sightlines. The original instance remains usable after the custom one is disposed.

- Build and type check passed. Same 38 files, 27,418,492 → 27,419,392 bytes. JS gzip level 6 per file 479,351 → 479,804 bytes.
- npm test passed 684/686. Optional GNM_INPUT skipped. Default keyboard ride frame interval 20.54 ms vs walking 16.66 ms failed during the suite. The separate rerun passed at 17.64 ms vs 16.67 ms. This does not resolve the existing timing sensitivity.
- Focused tests passed 53/53. All eight production launch checks passed across WebGPU and WebGL 2. Ordinary play requested no pilot files. Mercaderes day, Mercaderes night and Portales each requested the pilot chunk and the expected pack.

### Matched scene review

[Report and camera samples](phase2/report.json) from headless Chrome 159, Low, 960 × 600, seed 33, one development run per build and renderer against c9f2262. The shop door and display stay aligned in the [control](phase2/control-gpu-greeting.jpg) and [candidate](phase2/candidate-gpu-greeting.jpg). The keeper's face reads clearly above the dialogue with slight idle hair variation. At the forced approach position the player obscures the keeper in [both](phase2/control-gl-approach.jpg) [views](phase2/candidate-gl-approach.jpg), though Saludar remains legible. Approach and return camera values match. Greeting camera components differ by less than 0.000074.

Both builds recorded 172 draws and 1,773,437 triangles on approach and return, 450 draws and 7,138,597 triangles during the greeting. Frame interval p95 was 16.7–16.8 ms in 60-frame samples. Geometry counts stayed stable within each run but differed between builds (WebGPU 325 → 307, WebGL 2 327 → 305). These capped samples cannot establish device cost or memory savings.

The application still boots Arequipa. The independent encounter build checks one boundary only. A second city boot without Arequipa resources, live swaps and campaign verification remain open pending integration with GEN_34.

## Phase 3 • Detached city loading and rollback

The [city session](../../../src/generative/city/session.ts) snapshots a trusted loader map. A city ID selects a callback, never a URL. The returned catalog must match that ID. The session validates the variant and resolves ground for every anchor before the adapter prepares a candidate. The host retains its existing scene until it activates the ticket. Call cancel to discard pending work, dispose to close the session. Owned resources belong on the preparation scope even when a load fails.

The [market adapter](../../../src/cities/arequipa/stage.ts) uses the plaza ground sampler, the same fetch and planning path as the ordinary pilot, and the parked bicycle builder. Scene cancellation and the 15 second timeout both interrupt the pack request. The adapter prepares the plan and bicycle without installing the keeper, UI or controls.

### Repeat the check

From the worker root, run these separately.

```sh
node --test tests/sz_01.test.mjs tests/gen_12.test.mjs
node tasks/evidence/SZ_01/swap.mjs
npm test
```

Headless Chrome 159.0.8154.113 with a separate Vite page, 128 × 128 offscreen renderer. Harbor starts with a simple quay block. No Arequipa module or pack requests were observed before selecting Arequipa. A forced HTTP 404 for Night left the original Harbor instance attached. Ten visits alternating Mercaderes and Portales each returned to Harbor. All 11 pack requests were accounted for.

| Renderer | Instances | Geometry disposals | Material disposals | Geometry counter before / live / after |
| --- | ---: | ---: | ---: | --- |
| WebGPU | 21 | 21 | 21 | 1 / 2 / 1 |
| WebGL 2 | 21 | 21 | 21 | 1 / 2 / 1 |

The counts cover the objects under test, not browser heap, GPU bytes or cached JS modules. No device or visual performance claim. The independent production library test also checks that the session imports no city code. Focused checks passed 13/13 including the final bundle test. The regular build has 38 files totalling 27,419,465 bytes (+73 vs phase 2).

The ordinary game still starts in Arequipa. This page is a lifecycle test only. It cannot establish full world teardown, player handoff or mission readiness. Keep the Mercaderes greeting outside progression. Neither the sunrise greeting nor the Harbor fixture implements the Bright Day plaza objective or Sunny Afternoon chase in [the opening rows](../../../GAME_DESIGN_PLAN.md#L50). The production startup path remains reserved to GEN_34.

Production launch checks passed 8/8 across both renderers with ordinary play requesting zero pilot files. The full run before the final bundle test passed 684 of 687 with optional GNM_INPUT skipped. WebGPU timed out waiting for 20 debug overlay frames and riding exceeded the frame interval budget (21.38 ms vs walking 16.67 ms). Both passed in a serial rerun (riding 17.35 ms vs walking 16.67 ms). Timing sensitivity under load remains unresolved.

```sh
node --test --test-concurrency=1 --test-name-pattern='default renderer' tests/debug.test.mjs tests/riding.integration.test.mjs
node tasks/evidence/SZ_01/launch.mjs
```

## Phase 4 • Use the city session for pilot links

The production opt-in [market entry](../../../src/cities/arequipa/market.ts) now uses the same detached loader as the swap probe. The registry resolves a validated city, variant and plaza spawn before fetching. The encounter still places the player at the selected market entrance. The city owns the staged bicycle, while the encounter owns its group, actor, controls and dialogue. Disposing before mount or during the wait for the crowd atlas releases the bicycle. A failed or retired encounter cannot be mounted again.

This change leaves the top-level plaza bootstrap and campaign state untouched. Public links still select Arequipa. Harbor remains a fixture. Whole-world replacement and device checks remain open.

### Checks from the worker root

```sh
node --test tests/sz_01.test.mjs tests/gen_12.test.mjs
node tasks/evidence/SZ_01/swap.mjs
npm test
node --test --test-name-pattern='keyboard on the default renderer' tests/riding.integration.test.mjs
node --test --test-timeout=60000 tests/traversal.test.mjs
```

- Type check and production build passed. Total size 27,420,722 bytes (+1,257 from phase 3).
- 14/14 focused tests passed. Missing spawn ground prevented fetch. Each of three cancellation paths released one geometry and one material even after repeated disposal.
- Headless Chrome 159.0.8154.113 passed the phase 3 probe again on both renderers. Each run retired 21 geometry and material pairs and returned to the initial geometry count of one.
- The full run reported 679 passes, two failures and one optional GNM_INPUT skip. WebGPU keyboard riding measured 21.07 ms vs walking 16.66 ms, passing separately at 17.70 vs 16.66 ms. The stalled traversal process was terminated after a separate 16/16 pass. The full run remains non-green.

### Combined review with GEN_34 c1c973b

Built a separate scratch copy of this phase with only src/main.ts, src/generative/launchRecovery.ts and tests/gen_34.test.mjs overlaid from c1c973b. No edits to the GEN_34 worktree. In that copy run npm run build followed by `GEN34_REPORT=report.json node --test tests/gen_34.test.mjs`.

All four tests passed. The [combined browser report](phase4-recovery.json) covers 10 failures with and without &play on WebGPU and WebGL 2. The failed links restored the ordinary walking spawn and allowed movement. The bilingual notice could be dismissed, sentinel saves were unchanged and the unknown name made no pack request. Valid encounters kept their own spawn. The test also checked the ordinary tour. This is an integration rehearsal against the code commit, pending the final GEN_34 evidence handoff.

## Phase 5 • Opening missions and city independence

The registered Arequipa pilot remains an INTERACT greeting. Its three published selections inherit weather, use the shop entry and grant only pilot.greeted. The Night preset changes presentation. It does not grant campaign weather control. Harbor is a lifecycle fixture.

### Opening review

[Design rows 1–2](../../../GAME_DESIGN_PLAN.md#L50) govern the following review. IDs come from the [planning study](../SZ_14/opening.json) and remain provisional.

| Mission | Location and climate | Objective evidence needed | Attempt access and durable payoff |
| --- | --- | --- | --- |
| M01 Operation Clean Plaza | Plaza de Armas, Bright Day. Bind plaza.admin outside the Cathedral. | Administrator or mayor hires the player. Count distinct qualifying flock departures by home. Resolve civilian panic before awarding the silenced-air-rifle bonus. Preserve valid progress after panic. | Loan air rifle and mission aim. Revoke on exit. Grant Air Rifle / Silenced Pistol and cash once on completion. Keep the weapon choice, amounts and bonus configurable. |
| M02 Tourist Takedown | Fountain in the Plaza, then Portales and alleys, Sunny Afternoon. Bind fountain.north and verify the study route with actors. | The pickpocket takes the tourist's gear. Allow sprint-tackle or disable. Require recovery of the gear. Test losing and reacquiring the runner. | Loan tackle and mission disable. Revoke on exit. Grant Sprint-Tackle and Stamina Upgrade once on completion. |

Neither mission has a registered objective, climate, published trigger or pilot reward flag. The [offline check](opening.mjs) compares both complete design rows, checks the proposed transition and reward fields, and verifies 24 isolated rejections across the three published variants. Each mutation must fail at the affected field. This is a compatibility check, not mission execution. Do not add campaign rewards to the pilot flag store.

- GEN_20 owns the campaign graph, acceptance checkpoints, retry, reward transactions and durable transitions M01 → M02 → M03.
- SZ_02 owns reversible climate, scope-limited equipment, controls and camera. Keep general FPS locked. Restore the destination mode on abort.
- SZ_03 needs both systems and CORE_05. Recheck ambient scares, bonus ordering, pursuit and recovery on both renderers, including retry and reload. No interior encounter is authorized by either opening mission.

### Lifecycle and imports

The failure injection reproduced two stranded crowd obstacles when walking cleanup threw. Independent cleanup callbacks now remove the keeper and bicycle obstacles even when the walking callback fails. The test preserves an unrelated blocker and checks one error report. A separate test supersedes a Night request that ignores cancellation. Its late response cannot replace Portales or create another bicycle.

The [production graph check](imports.mjs) follows Vite's resolved static and dynamic edges before tree shaking. All five shared city modules reached zero selected city files. The bicycle, frontage and resident adapters still reach five, four and one respectively. The opt-in pilot reaches 24 via the Arequipa market. The ordinary entry imports the plaza directly. Harbor stays outside the shipped graph. This audit cannot detect data passed through callbacks or prove whole-world independence.

### Startup handoff after GEN_34

1. Review the final GEN_34 handoff and reserve src/main.ts on main before editing. Preserve tour, study, calibration, debug, walking links and recovery. Keep the default route free of pilot requests.
2. Put existing plaza construction, world queries and population factories behind the trusted Arequipa entry. Keep renderer creation in the host. Check the graph again, including transitive imports from lighting and camera helpers.
3. Stage a candidate without installing global controls. Keep the live city active through validation and shader preparation. Publish only the current ticket. On failure keep the previous pose, input, storage and weather. Dispose superseded listeners, animation loops, actors, blockers and owned resources.
4. Repeat the Harbor-first network and rollback checks through the actual entry. Compare ordinary and encounter spawn, controls, camera and saves on desktop and touch. Verify GPU counts and device cost before closing SZ_01.

### Entry measurements

[Raw samples](phase5-entry.json) from headless Chrome 159.0.8154.113 at Low, 960 × 600. Elapsed time from navigation start to first reported walking coordinates, in milliseconds. Each pair in a cell is a fresh browser context followed by a repeat navigation in that context. One pair per combination. The capture alternates build order. These samples cannot establish a timing regression or a hardware frame budget.

| Backend and link | a20f35c cold / repeat | Phase 5 cold / repeat |
| --- | ---: | ---: |
| WebGPU play | 2814 / 2511 | 2731 / 2526 |
| WebGPU Mercaderes | 3524 / 3343 | 3593 / 3323 |
| WebGL 2 play | 3209 / 2998 | 3382 / 2990 |
| WebGL 2 Mercaderes | 4254 / 3895 | 4116 / 3867 |

Completed subresource transfers by that point were 15,006,186 bytes for ordinary play and 20,581,600 for Mercaderes on the candidate. The measure excludes the main document and outstanding transfers. Ordinary play requested no pilot resources by that point. Production output grew 13 bytes to 27,420,735. Only the pilot JS differed after normalizing generated chunk filenames.

### Reproduction

Start with the a20f35c production dist retained as qa-output/SZ_01/phase5/base. Run from the candidate root with a fresh JSON output path.

```sh
node tasks/evidence/SZ_01/opening.mjs
node tasks/evidence/SZ_01/imports.mjs
node --test tests/sz_01.test.mjs tests/gen_12.test.mjs
npm test
node tasks/evidence/SZ_01/entry.mjs qa-output/SZ_01/phase5/base dist qa-output/SZ_01/phase5/entry.json
node --test --test-concurrency=1 tests/riding.integration.test.mjs
```

Focused tests passed 16/16. The full run passed 689 of 691 with one optional GNM_INPUT skip and one WebGPU riding timing failure (18.88 ms vs 16.65 ms walking). The first isolated retry exceeded the five-second mount wait. The subsequent serial riding file passed 3/3 with 16.78 ms riding vs 16.67 ms walking on WebGPU. Timing sensitivity is unresolved. The riding tests use ordinary play.

## Phase 6 • Original bytes, load failures and cancellation

### Manifest parity

Reproduced on f44e235 with a duplicate cityId and a manifest padded to 65,537 bytes. Importing JSON then serializing it produced the same valid object in both cases. The raw installer rejected the first at /cityId and the second at the document root.

The [browser entry](../../../src/cities/arequipa/browserCity.ts) embeds the manifest bytes in the lazy pilot chunk using Vite’s inline asset support. Native Node and SSR review read the source file. Both use the [same registration](../../../src/cities/arequipa/registration.ts). The independent library build test executes the emitted browser module in Node and checks it contains no Node filesystem dependency. It also runs the CLI and imports the packager on the same scratch inputs.

| Manifest case | Expected in all three |
| --- | --- |
| Shadowed cityId with escaped spelling | duplicate at /cityId |
| 65,537 bytes with trailing spaces | limit at root |
| Invalid UTF-8 | json at root |
| Truncated JSON | json at root |
| Valid 65,536-byte source | Accepted |

Assembly also checks the original keeper and night preset before picking fields. Both reject duplicate keys and malformed UTF-8. Reassembling the two valid inputs reproduces the published day and night data.

### Resource ownership

- The [pack reader](../../../src/generative/city/document.ts) checks the decoded response stream against 1 MiB before JSON parsing. It does not depend on Content-Length. It cancels over-limit and aborted reads, releases the reader lock, and rejects invalid UTF-8. An HTTP failure retains its status for GEN_34.
- The boundary case splits a multibyte character across chunks. A second case adds one byte beyond the budget despite a declared length of one. Corrupt text, truncation, an empty 204 response and a 404 leave the active market intact.
- Fifty consecutive unfinished streams are superseded in one session. The active city remains available until the replacement ticket activates. Only the original and final bicycle are built and each is released once.
- The encounter waits up to 15 seconds from mount for crowd assets, matching the existing pack request timeout. Expiry follows the missing-assets failure path. The test fires the deadline with a controlled timer and delivers a late callback. This does not cancel the independent crowd loader or impose a timeout on scene compilation. GEN_34 owns the recovery notice and walking fallback.

### Reproduction and cost

```sh
node --test tests/sz_01.test.mjs tests/gen_03.test.mjs tests/gen_12.test.mjs
node tasks/evidence/SZ_01/opening.mjs
node tasks/evidence/SZ_01/imports.mjs
npm test
node --test --test-concurrency=1 --test-name-pattern='default renderer' tests/debug.test.mjs tests/riding.integration.test.mjs
node tasks/evidence/SZ_01/launch.mjs
```

Type check and build passed. Production output totalled 27,422,059 bytes, up 1,324 vs f44e235. The original manifest encoded as base64 occurred in the pilot chunk alone. The six shared city modules reached zero selected city markers. All 23 focused tests passed. The full run passed 690/693 with optional GNM_INPUT skipped. The WebGPU debug overlay exceeded 30 seconds waiting for 20 frames. The WebGPU bicycle frame interval was 18.44 ms riding vs 16.66 ms walking.

Both failures passed serially. The full run remains timing-sensitive. All eight headless Chrome 159.0.8154.113 launches passed across WebGPU and WebGL 2. Ordinary play requested no pilot files. Each encounter requested its lazy chunk and the selected JSON pack. No physical-device or new frame-cost measurement.

## Phase 7 • City startup after GEN_34

Control a515b60 includes the GEN_34 recovery changes. The browser host owns renderer creation, calibration and a fixed loader table. Only the Arequipa entry starts the plaza, lighting, tour, walks, crowds and optional pilot. It passes the catalog spawn into walking unless an encounter supplies its own. Invalid IDs never become import paths. Entry identity and every ground anchor are checked before creating the renderer. Harbor is a development fixture at `?city=harbor` and production rejects it. Normal Arequipa URLs still work without a city parameter.

The [graph audit](imports.mjs) found zero selected city dependencies in the eager host or across the seven shared city modules, including dynamic edges from those shared modules. Arequipa owns the lazy plaza graph. The historical pilot wrapper and three specialized adapters remain city-dependent. No fixture entered the production graph. The manifest and its validation now load on ordinary Arequipa startup. No additional public file was needed.

### Reproduce

Use a separate control checkout with dependencies and built dist. Run from the candidate with a fresh output path.

```sh
out=qa-output/SZ_01/phase7
mkdir -p "$out"
node --test tests/sz_01.test.mjs tests/gen_03.test.mjs tests/gen_12.test.mjs
node tasks/evidence/SZ_01/opening.mjs
node tasks/evidence/SZ_01/imports.mjs
npm test
node tasks/evidence/SZ_01/parity.mjs "$control" "$out/pair"
node tasks/evidence/SZ_01/entry.mjs "$control/dist" dist "$out/entry.json"
node tasks/evidence/SZ_01/boot.mjs "$out/boot"
node tasks/evidence/SZ_01/swap.mjs
node tasks/evidence/SZ_01/launch.mjs
```

### Appearance and cost

[Matched views](phase7/pair) use seeded headless Chrome 159, 960×600, low quality, dawn, both backends. In the WebGPU approach pair the shop display, player silhouette, greeting prompt and pavement line up. Pedestrian positions differ slightly. The keeper remains visible over the dialogue panel in the WebGL 2 greeting. The existing player shoulder still obscures much of the shop. Across all six pairs camera components differ by less than 0.001 and both blocker counts match. Draws remain 172/450/172 for approach, greeting and resume. Triangles and textures match. Reported geometries fell from 325 to 307 WebGPU and 305 WebGL 2. Timing of asset residency may affect these counts. Frame p95 was 16.7–16.8 ms on the control and 16.7 ms on the candidate at a 60 Hz cap.

[Production samples](phase7/entry.json) cover cold and repeat launches on both backends. Ordinary play requested no pilot files and the encounter requested its chunk and selected pack. Total dist moved from 27,425,919 to 27,425,780 bytes across 38 to 39 files. Cold ordinary transfer rose by 8,211 bytes. WebGPU cold walking went from 2.92 to 2.76 s, WebGL 2 from 3.24 to 3.46 s. The WebGL 2 control encounter took 8.59 s cold and 3.97 s warm. Single samples cannot establish a speed change.

All 24 focused tests passed. The opening check reconfirmed M01 and M02 remain isolated from the greeting. This phase changes no mission objective, climate, location or reward.

### Rollback and remaining work

The [browser harness](boot.mjs) staged each actual startup in an inert, hidden frame. A blocked Arequipa module left Harbor live. A missing Harbor manifest and an unknown ID preserved the plaza, storage and feet at (0, 0.055, 35). Keyboard movement reached Z 33.70 on desktop WebGPU and emulated touch reached Z 33.91 on WebGL 2. Returning to Harbor detached the previous document and left no walk toggle. Its [plain dock](phase7/boot) is intentionally a fixture. It shows posts on the quay, water and the backend label without plaza controls. Harbor-first requests included no detected Arequipa modules or pilot assets.

The separate same-document session probe returned to one baseline resource after 21 geometry and material disposals per renderer. All eight production launch checks passed. These probes cover different lifetimes. The full plaza still owns document listeners and animation loops. Live replacement within one document, including cancellation, weather and GPU teardown, remains open. No physical device measurements.

Full npm test passed 695 of 698. GNM_INPUT was absent. Both keyboard bicycle timing assertions failed under load (20.45 and 21.85 ms riding). All three riding checks passed alone with `node --test --test-concurrency=1 tests/riding.integration.test.mjs` (17.05 and 16.94 ms riding). No test threshold changed.

## Phase 8 • Interactive city switching in development

Use `npm run dev` and open `/?citySwitch&city=harbor&quality=low`. Choose **Arequipa** to start at the plaza. Move around, select Tarde and Lluvia and try the switch back to Harbor. Throttle the network for a longer cancellation window. The active city has a gold button. Cancelar keeps its window, inputs, position and weather. Committing a city starts a fresh visit at its registered spawn. The first version supports ordinary play only. It forwards quality and reflections. Pilot links continue to use the ordinary launcher.

### Lifetime

The top document owns a SceneSession and the control bar. Every city gets a same-origin child document so existing global input, audio and animation hooks remain scoped to that visit. This is lifetime isolation for trusted bundled code. Both documents share storage. Only IDs from the host registry can be selected and the launcher validates the installed ID and anchors. Candidates start hidden and inert, with a 90 second deadline. After the entry resolves and a frame elapses, only the current ticket can make its document visible. Failed and superseded candidates are retired. Removal runs even if the renderer's disposal fails. Switching is opt-in on the development server. Ordinary links do not use frames.

This design temporarily needs two rendering contexts and may compete with the active scene during preparation. A hidden document can still run code. Future adapters that write saves during setup must defer those writes to activation. Renderer disposal counts do not establish GPU memory reclamation. The test does not establish seamless in-place replacement in one scene or physical phone performance.

### Reproduce

```sh
node --test tests/sz_01.test.mjs
node tasks/evidence/SZ_01/imports.mjs
npm test
node tasks/evidence/SZ_01/switch.mjs qa-output/SZ_01/fresh-switch-run
```

The focused suite passed 15/15. The production import audit passed. All 39 output files (27,428,445 bytes) were byte-identical to the build at 09e0b65 including GEN_39 and ART_33. The switcher adds no production frame work or shipped assets.

### Results

The [switch test](switch.mjs) used headless Chrome, low quality, WebGPU 960×600 and WebGL 2 390×844 with emulated touch. Five successful entries and one injected failure after Harbor's first draw produced six initialized renderers and five completed disposal calls per backend. One visible game document remained. The probe also rejected an unknown ID, blocked the Arequipa module, blocked the Harbor manifest and cancelled a stalled manifest before releasing the delayed response. Harbor-first startup showed no detected Arequipa assets. Both backends preserved feet, local storage, camera within 0.001 and rain on rollback. Keyboard and touch moved the player afterwards. Returning to Arequipa after a successful switch started dry at (0, 0.055, 35).

[Matched images](phase8) show the Cathedral and player framed alike before and after failure. The status fits beside both buttons at 390 px. The touch pad, weather toggle and pause controls stay accessible. Rain ripples and background activity advance between captures. The new bar takes 44 px of vertical space, which is noticeable in portrait. Median frame interval was 16.7 ms in each 60-frame sample. Before and after rollback, p95 was 16.8 and 16.7 ms on WebGPU, 16.7 and 16.8 ms on WebGL 2. These samples exclude switch time and are display-capped.

The project suite passed 715/719. Optional GNM and Anny model inputs were absent. The two known keyboard bicycle frame limits failed (22.47 and 20.55 ms riding). ART_33 recorded the same two failures before this phase. No thresholds changed.

## Final integration review

On 1833d94 the 24 focused city and pack tests, opening design check, graph audit and detached disposal probe passed. The canonical development server exposed an additional failure after rain activation. Vite discovered a nested QA worktree's index and bundled its Three.js for TSL separately from the renderer. The WGSL compiler rejected a duplicate camera uniform named render.cameraViewMatrix_1. The isolated checkout had concealed this problem.

Restrict dependency discovery to index.html and deduplicate Three.js. The switch probe now checks cameraViewMatrix identity across the two module entries. The canonical checkout with nested worktrees passed the WebGPU and WebGL 2 switching sequence under this configuration. Production files matched byte for byte. This gate covers the shared city modules and registered adapters. Individual Arequipa builders and the legacy pilot entry still depend on Arequipa. Retain physical hardware and peak memory checks for rollout.
