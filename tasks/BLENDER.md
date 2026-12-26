# Blender production workflow

[Board](README.md) · [Roadmap](ROADMAP.md) · [Generative framework](GENERATIVE.md) · [Engine contract](SECTOR_ZONE.md#runtime-contract)

**The [offline bootstrap](evidence/DCC_01/README.md) is verified on Apple silicon.** Production adoption awaits QA_32. The [exchange contract](../tools/blender/contract/README.md) is verified with the measured doorway. The [GLB round trip](evidence/DCC_03/README.md) is verified for this untextured fixture. The [offline material study](evidence/DCC_04/README.md) compares sillar, timber and iron separately. Keep ordinary development, CI for the game and static deployment independent of the authoring environment. The [existing head verifier](../tools/generative/heads/verify.mjs) demonstrates GLB inspection in tooling. It does not establish a production building loader.

## First decision

Can a detailed San Francisco Church portal improve the pedestrian view enough to justify its download, rendering and maintenance costs? Compare one replaceable part before committing to a Cathedral or convent rebuild. Keep the procedural church playable throughout.

1. **Foundations.** DCC_01 pins the offline tools. DCC_02 defines exchange independently using an asymmetric door with a marked hinge. Agree on the fixture before exporting.
2. **Prove the round trip.** DCC_03 exports and reads the fixture back in Three.js. DCC_04, DCC_05 and DCC_13 then cover materials, geometry and review automation in parallel. Serialize performance captures. The [matched door review](evidence/DCC_13/README.md) documents the capture and evidence checks for the next study.
3. **One opt-in landmark study.** DCC_08 uses the accepted SZ_01 boundary. Try [the closed portal](evidence/DCC_08/README.md) with `?play&portal=study` and press O to compare. QA_32 independently compares both versions. A hold keeps the current portal as the default.
4. **Expand only after approval.** DCC_06 supplies the architectural kit. DCC_07, DCC_09 and DCC_10 use it for streets, Cathedral details and Santa Catalina. DCC_11 and DCC_12 test whether the approved exchange process also works for characters and vehicles. Each new family needs its own evidence before shipping.

All cards are optional for the campaign. QA_32 is mandatory for adopting this pipeline. The coordinator removes the explicit blockers on DCC_06, DCC_11 and DCC_12 only for approved uses. A completed review alone does not authorize deployment. Keep SZ_01 and GEN_34 on their current assignments.

## Order set by Rodrigo on 23 December 2026

1. At the same time: CORE_39 releases every street, CORE_40 shares repeated house parts, DCC_06 models the kit and DCC_09 models the Cathedral. Copied parts would raise memory, so sharing comes before the kit goes on the houses.
2. DCC_26 puts the kit on the houses (done), and DCC_27 the Cathedral in the square. ENV_90 clears the overlaps that ENV_89 found.
3. GEN_54 shows real houses from `world-builder` records, and GEN_55 opens data streets anywhere. DCC_07 adds more house types.
4. DCC_25 models the arcades.

The phone test of 24 December 2026 can change the order.

## Work index

| Card | Direct dependencies | Outcome |
|---|---|---|
| [DCC_01](done/DCC_01_PIN_THE_BLENDER_TOOLCHAIN.md) | none | Pin the Blender toolchain |
| [DCC_02](done/DCC_02_DEFINE_THE_ASSET_EXCHANGE_CONTRACT.md) | GEN_03, GEN_05 | Define the asset exchange contract |
| [DCC_03](done/DCC_03_EXPORT_AND_VALIDATE_GLB_ASSETS.md) | DCC_01, DCC_02 | Export and validate GLB assets |
| [DCC_04](done/DCC_04_BAKE_AND_COMPRESS_ARCHITECTURAL_MATERIALS.md) | DCC_03, ART_05 | Bake and compress architectural materials |
| [DCC_05](done/DCC_05_VALIDATE_DETAIL_LEVELS_AND_COLLISION_PROXIES.md) | DCC_03, ENV_42 | Validate detail levels and collision proxies |
| [DCC_06](done/DCC_06_BUILD_THE_AREQUIPA_ARCHITECTURAL_KIT.md) | QA_32, ENV_39 | Build the Arequipa architectural kit |
| [DCC_07](todo/DCC_07_GENERATE_MODULAR_COLONIAL_FACADES.md) | DCC_06, GEN_13 | Generate modular colonial facades |
| [DCC_08](done/DCC_08_PROTOTYPE_THE_SAN_FRANCISCO_CHURCH_PORTAL.md) | DCC_04, DCC_05, DCC_13, ENV_36, SZ_01 | Prototype the San Francisco church portal |
| [DCC_09](done/DCC_09_REFINE_CATHEDRAL_ARCHITECTURAL_DETAILS.md) | DCC_06, ENV_10, ENV_13 | Refine Cathedral architectural details |
| [DCC_10](todo/DCC_10_BUILD_SANTA_CATALINA_CLOISTER_MODULES.md) | DCC_06, ENV_47, REF_07 | Build Santa Catalina cloister modules |
| [DCC_11](todo/DCC_11_VERIFY_RIG_AND_ANIMATION_INTERCHANGE.md) | QA_32, GEN_39, GEN_41 | Verify rig and animation interchange |
| [DCC_12](todo/DCC_12_VERIFY_VEHICLE_AND_PROP_INTERCHANGE.md) | QA_32, VEH_04, GEN_08 | Verify vehicle and prop interchange |
| [DCC_25](todo/DCC_25_MODEL_THE_ARCADES_IN_BLENDER.md) | DCC_27, CORE_40 | Model the arcades of the square |
| [DCC_26](done/DCC_26_PUT_THE_KIT_ON_THE_HOUSES.md) | DCC_06, CORE_39, CORE_40 | Put the kit on the houses |
| [DCC_27](done/DCC_27_PUT_THE_NEW_CATHEDRAL_IN_THE_SQUARE.md) | DCC_09, CORE_39 | Put the new Cathedral in the square |
| [DCC_13](done/DCC_13_AUTOMATE_MATCHED_ASSET_REVIEWS.md) | DCC_03, QA_28 | Automate matched asset reviews |
| [QA_32](todo/QA_32_DECIDE_BLENDER_PIPELINE_ADOPTION.md) | DCC_08 | Decide Blender pipeline adoption |

## From references to a playable asset

| Step | Author or tool | Handoff |
|---|---|---|
| Establish a control | Environment owner | Pin the current builder, photos, approved map anchors, camera poses and uncertainties. Distinguish measured values from estimates. Do not ship reference images as textures without rights. |
| Model | Blender artist or trusted Python recipe | Handcraft landmark silhouettes and distinctive carving. Use Geometry Nodes for repeatable modules with bounded parameters. Keep a high-detail master and separate export meshes. |
| Bake | Material author | Preserve projecting relief, cutouts and silhouettes in geometry. Bake fine ornament and surface variation into tangent-space normals and material maps. Leave sun direction, rain, wet reflections and time of day to the game. |
| Export | Offline build | Evaluate modifiers and node graphs. Export approved meshes and sockets to a local GLB candidate. Record material bindings, LODs, bounds and source identity separately. Inspect the result in Three.js. |
| Validate and package | Asset validator and GEN_03 | Check budgets, rights, digests, structure and alignment before publishing a complete revision. Keep the last good revision available. Register an approved local resource key and resolve it through the existing catalog. |
| Place and release | SZ_01 city adapter and GEN_05 | Resolve placement from installed anchors. Prepare off the interaction path, activate once and release owned resources on cancellation or exit. Restore the existing builder if preparation fails. |

### Planned file boundaries

- `assets-source/blender/<family>/` holds authoring recipes and source manifests. Record the source revision, tool versions, input hashes, licenses, attribution, seed and settings. Decide how large masters are retained in DCC_01. Use a recoverable versioned store before relying on any master. Keep large binaries, backups and caches out of normal Git history and the web root.
- `tools/blender/` holds trusted automation. Document the exact tested background command, executable discovery, clean-run procedure and exit codes in DCC_01. Keep experimental output under the assigned worktree's ignored `qa-output/<ID>/`. Do not commit environment-specific absolute paths.
- `content/fixtures/dcc02/` holds small contract examples. Proposed `content/assets/<family>/` entries describe approved exports. Only validated package output may enter the static distribution. Never copy a source directory wholesale. No new npm commands or storage services are assumed.
- `tasks/evidence/<ID>/` holds the review record, baseline provenance, measurements and licensed comparison views. Retain original evidence. Reserve any shared loader, pack schema, integration or build files before editing.

### Exchange and runtime rules

**Coordinates.** Author at real scale. Convert Blender Z-up to engine metres, Y-up and forward −Z exactly once. For the door fixture, author +Y forward and check that (x, y, z) arrives as (x, z, −y). Verify the hinge side and a nonzero yaw in the target renderer. Use a local threshold origin and an explicit city transform. Keep grade and ground sampling in the city. Reject ambiguous scale, unapproved mirroring or a second axis conversion.

**Identifiers.** DCC_02 owns the interchange description. Include stable asset ID, version, variant, content digest, local bounds, named anchors, material slots, LOD references and rights record. Keep IDs separate from paths. Blender object names are authoring labels. Preserve GEN_04 deterministic choices and GEN_05 resource sharing. A pack cannot grant itself a new resource or execute Python. Changes to shared schemas require a separate reservation and migration test.

**Geometry and shading.** Reuse accepted sillar, iron and wood materials where possible. Measure material splits and draw calls after export. Batch compatible static parts and instance repeated modules where it helps. Compare uncompressed controls with KTX2 textures and Meshopt or Draco geometry including local decoder bytes, first use and fallback behavior. Keep the same anchor and openings across detail levels. A proxy is diagnostic until explicitly approved by the collision owner. The [portal detail study](evidence/DCC_05/README.md) records projected-size thresholds and checks the closed doorway, stairs and ramp.

**Gameplay authority.** Street widths, building plots, elevation, shelter, crowd routes, navigation, physics and mission triggers stay in the game. Never render the detailed surface on top of its procedural duplicate. Preserve ordinary walking, bicycle access and camera clearance through changes in visual detail. Keep campaign access and activation rules in the [master plan](../GAME_DESIGN_PLAN.md).

## San Francisco portal review

Use the [ENV_36 studies](evidence/ENV_36/README.md), [ENV_42 steps](done/ENV_42_RAISE_CHURCH_STEPS.md) and [current church builder](../src/sanFrancisco/church.ts). Recapture the control on the integration base because the street grade has changed since the original study. Retain the old images as historical evidence.

| Compare | Required observations |
|---|---|
| Control and candidate | Same base, seed 33, route, lens, viewport, weather, quality and actual backend. Include disabled, enabled and failed-load runs. |
| Views | Forecourt close-up, oblique threshold, Zela, street approach and distant Moral sightline. Record the walk in both directions through each LOD transition. |
| Conditions | Dry sunrise and rainy night on WebGPU and WebGL 2 at Low and High. Include desktop and touch views. Report real laptop and phone measurements separately from headless checks. |
| Visual benefit | Judge carved profiles, sillar scale, timber depth, jamb seams, silhouette, contact shadows, glare and motion shimmer against available photographs. Explain which details remain legible from normal play distance. |
| Gameplay parity | Check steps, ramp, closed doorway, fence, collision, follow camera and uninterrupted pedestrian movement. Cancel a pending load, switch detail and repeat visits. |
| Cost | Record build and compressed transfer bytes, local decoder cost, time to control and first draw, triangles, draws, CPU and GPU memory estimates, p95 and worst gaps, resource counts and authoring time. |

Apply the [framework decision gates](GENERATIVE.md#decision-gates). Run at least three fresh paired starts per renderer and ten visits for teardown. Keep transfer before control under 30 MB and target 60 fps on laptop and 30 fps on phone. Hold a tier for missing evidence, unresolved rights, altered traversal, leaks, a median paired p95 regression above 10% or a new reproducible interaction gap above 100 ms. Investigate repeated stalls even below the threshold. Require a human-readable visual gain. A rollback must restore the procedural surface without reloading the city or changing saves.

## Downstream integration

- **Streets and landmarks.** GEN_13 owns parcel composition. DCC_07 supplies evaluated components. Keep façade widths, sidewalk clearances and street returns configurable. Preserve Cathedral access for M27 and M29 and Santa Catalina's M20 traversal. Treat unverified interiors as provisional.
- **Characters.** Use DCC_11 to inspect GEN_14 clothing, GEN_27 head seams and GEN_39–41 rig and motion exchange. Return corrections to the [character pipeline](GENERATIVE.md#character-bodies-and-motion). Preserve QA_30 for faces and QA_31 for character and motion adoption.
- **Vehicles and props.** GEN_08, GEN_15 and GEN_16 consume visual variants and sockets. Existing vehicle controls own motion, steering and collision. Reuse the same prop across local anchors.

For implementation research, start with the [Blender manual](https://docs.blender.org/manual/en/latest/), [glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) and [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html). Pin documentation for the chosen tool versions during DCC_01.
