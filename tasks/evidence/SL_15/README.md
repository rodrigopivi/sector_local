# SL_15 · City pack contract proposal

**Decision for SL_01.** Select a registered city first. Give the compiler, packager and runtime the same immutable view of that registration. An encounter may request a subset of its capabilities. Only the application can install implementations. Keep the ordinary plaza and opt-in greeting available during migration. [QA_28](../QA_28/README.md) adoption and GEN_33 acceptance still precede SL_01.

## Evidence at b2fca0c

Run from the root with Node 22.19 and the locked dependencies. The standalone tests only require Node and repository files.

```sh
node --test tasks/evidence/SL_15/check.mjs
node --test --test-name-pattern=synthetic tasks/evidence/SL_15/check.mjs
node tasks/evidence/SL_13/audit.mjs | diff -u tasks/evidence/SL_13/imports.md -
for name in mercaderes night portales; do
  node tools/generative/check.mjs arequipa "public/pilot/$name/pack.json"
done
```

Five tests passed. The synthetic test runs independently of the installed Arequipa policy. The [import inventory](../SL_13/imports.md) reproduced exactly. The final three CLI checks intentionally reproduce B3 and currently exit 1 with `asset /catalog/resources/0/source/key`. The check and compile commands share the GEN_03 fixture selector. In contrast, the real prepare function with the installed policy, the packager and the runtime validator agree on all three published inputs. Both compiler paths using the installed policy reproduce the published pack bytes. This isolates policy selection as the first fix. It does not establish parity for host-specific validation, rendering or arbitrary future packs.

| Boundary | Current coupling | SL_01 replacement |
|---|---|---|
| Bootstrap | main.ts statically imports the plaza, walk and crowds. The pilot is dynamic. | Select from trusted registrations before importing city code. Inspect Vite chunks and actual requests on both routes. |
| Pilot | 61 reachable files and 22 city markers. pilotCity.ts embeds local data even without value imports. | Move installed policy, casting, family implementations and variant bindings to the city. Keep the pilot experience opt-in. |
| Adapters | Frontage uses Mercaderes geometry. Bicycle adds parking. Resident uses residentLooks. Camera reaches passage layout via follow.ts. | Supply parcel, parking, appearance, ground and clearance queries per instance. Preserve measurement units and ordering. |
| Shared core | Contracts, validation, identity, resolution, resources and session have zero selected city markers. | Keep these pure. Expand the audit to dynamic imports, callbacks and literal IDs before claiming portability. |

The audit describes main. The separate lighting candidate 197266f changes pilot.ts and adds keeperLight.ts. Repeat the inventory on the accepted merge. No production files or measured QA_28 inputs come from this directory.

## Proposed manifest v1

[Arequipa](arequipa.json) is the installed pilot subset. [Harbor](harbor.json) is a fictional offline fixture with a different origin, terrain, faction and player policy. Neither fixture is a deployable city. [bind](contract.mjs) demonstrates the boundary on parsed data. Production needs a closed schema, bounded UTF-8 decoding, duplicate JSON member rejection before parsing, structured errors and generated types. Keep these separate from the encounter schema version.

| Input | Meaning and validation |
|---|---|
| schemaVersion, cityId, revision, frame | Require a supported format and an exact trusted registration. Reject unknown fields. Positive revisions select content. Preserve canonical GEN_04 seed inputs. |
| spawn, anchors, parcels | Spawn references a unique ground anchor. X and Z are signed metres in the named frame, Y up. Query ground once per sample and reject unknown or nonfinite ground. Preserve pack bounds of ±10,000 m horizontally and ±500 m vertically. Use the installed parcel service for existing world anchors. |
| climates, factions, capabilities | Allow only installed IDs. Pilot supports INTERACT and sunrise with no faction handlers. Campaign weather and objective handlers remain disabled until registered. A declared faction gives no actor authority. |
| resources | The probe supports unique registered keys only. Resolve kind, version, variant, source and rights from the trusted policy. Fail on ambiguous keys. For local files retain GEN_03 digest, license, consent, symlink and size checks. |
| variants | Resolve a unique selection ID to an approved pack ID and revision. Use a trusted local file lookup. Never concatenate user input into a path or import. Verify the loaded header and city before preparing anything. |

Mercaderes and Night share pilot.mercaderes revision 2. Portales selects revision 3 of that same pack. Keep the actual pilot ledger semantics. Do not deduplicate different payloads by pack and revision alone. Key compiled artifacts by city, city revision, selection ID and verified content digest. Retain GEN_05 resource keys including scope, kind, version and variant. Bump resource version when a registered asset changes. GEN_20 owns persistent campaign checkpoint migration and reward identity across revisions.

The proposed instance exposes a read-only catalog, a required anchor lookup, ground and clearance queries, and typed factories. Use the existing follow clearance signature through an adapter. No default flat terrain or global last-city fallback. The probe uses a stub height at the known plaza spawn (0,35) and synthetic terrain elsewhere in Harbor. Validate real elevation, step transitions, clearance, rotated anchors and reachable spawn on the accepted map.

## Activation and failure

1. Resolve selection and validate the full document, all references, capabilities and resource bindings before creating actors or writing state. The CLI and runtime must report the same failing field. Use explicit test mode for the GEN_03 inventory.
2. Stage a detached instance with SceneSession.prepare. Lease through the registry, defer each undo immediately and propagate the attempt signal. Keep the old city interactive and its camera, audio and saves intact.
3. Publish only a current ticket. Swap the host pointer synchronously. Retire the previous attempt and release owned resources. Never dispose borrowed assets. A stale result can release its own leases only.
4. On failed preparation or cancellation, retain the prior instance. On initial failure use the ordinary launch and GEN_34 recovery contract. For a bad release select the prior known-good registration, restore its manifest and disable the candidate selector. Do not purge saves or retry an incompatible save automatically.

[Tests](check.mjs) exercise 19 invalid manifest mutations, ownership of copied data, missing lookups, unknown resources, wrong city, same local start and stone IDs, a failed builder, stale tickets, cancellation, Arequipa → Harbor → Arequipa, double disposal and an acquisition finishing after replacement. They use real SceneSession and ResourceRegistry with fake resource payloads. They do not simulate mounted DOM controls, live actors, actual storage or GPU disposal.

## Migration and stop conditions

| Step | Owner and scope | Proof before proceeding |
|---|---|---|
| 1 | SL_01 contract owner, initially only the paths on its card | Freeze schema, two registrations, anchors, error semantics and lifecycle tests. Keep the current entry active. |
| 2 | SL_01 coordinator expands reservations for compile.mjs, packagePilot.mjs, pilotCity.ts, validation and city registrations | Compare valid and invalid cases across CLI, packaging and runtime. Include assembled Night, a new data-only variant, path traversal and header mismatch. Preserve bytes, default requests and old links. |
| 3 | SL_01 adapters, one subsystem at a time | Extract camera queries, frontage, parking and residents. Verify ground, camera handoffs, shared lighting, footprints and repeated teardown before changing boot. Revert the last adapter if parity fails. |
| 4 | Integration owner reserves main.ts after coordinating with GEN_34 and CORE_05 | Boot Harbor with no Arequipa registration or requests, swap back and inject load failures. Run npm test, matched desktop and touch views, WebGPU and WebGL 2, and device checks. Keep previous boot selectable until accepted. |
| 5 | GEN_20 and SL_02 consume the frozen interface | Exercise [M01 and M02](../SL_14/README.md) against product climates, objective events and rewards. Keep M17 waypoints city-owned, Cathedral encounters scoped to M27 and M29 and free climate choice gated on M31. |

## Cost and release checks

- **Transfer.** Existing gate under 30,000,000 bytes before control and zero unsolicited pilot requests. [CORE_23](../CORE_23/README.md) measured 20,557,288 bytes on Low and 24,968,427 on High. Rebase on the accepted runtime. Proposed manifest cap 64 KiB uncompressed, with regional catalogs deferred. These two examples occupy 549 and 390 bytes. Preserve the existing 1 MiB encounter and 8 MiB per file, 32 MiB aggregate local asset limits.
- **Memory.** Require zero retained extra owned resources, listeners, entities and leases after ten settled round trips. Record peak and settled CPU buffers, GPU estimates and registry counts independently. Proposed staging budget is one live instance plus one candidate, shared assets counted once. Cancel and drain older pending loads before allocating another large candidate. Measure the actual peak on phones before setting a numeric device ceiling.
- **Generation.** Proposed main-thread preparation slices at most 4 ms per frame after control, measured separately from async waits and driver work. Record cold and warm prepare duration, time to control, first draw and worst gap. Hold on new reproducible gaps above 100 ms, median paired p95 regression above 10%, changed parity draws or duplicate side effects. Target 60 fps laptop and 30 fps phone. Offline test duration cannot establish these figures.
