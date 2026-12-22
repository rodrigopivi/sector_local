# Sector Zone • Generative framework

[Board](README.md) · [Game brief](../TASK.md) · [City Immersion](CITY_IMMERSION.md) · [Example scene](generative/pilot.example.json) · 20 December 2026

**[GEN_32 stock isolation](evidence/GEN_32/README.md) is ready. GEN_04 passed review. [GEN_06 shop](evidence/GEN_06/README.md) passed. [GEN_09 camera](evidence/GEN_09/README.md) passed with stand-ins. [GEN_11 objective](evidence/GEN_11/README.md) passed. [GEN_10 dialogue](evidence/GEN_10/README.md) passed. [GEN_08 bicycle](evidence/GEN_08/README.md) passed. [GEN_07 keeper](evidence/GEN_07/README.md) passed. [GEN_12](evidence/GEN_12/README.md) integrated the greeting using [measured revision 2](../content/fixtures/gen31/mercaderes.json). [GEN_05 sessions](evidence/GEN_05/README.md) manage the pilot lifetime. [QA_28](done/QA_28_DECIDE_PILOT_ADOPTION.md) passed. Next is SZ_01.** First prove an author can change a playable scene entirely through local data. Keep the existing Three.js renderer, street builders, resident rigs, camera, physics and progression. The proposed framework describes content and coordinates these systems. Procedural construction needs no live AI service.

This framework powers the [Sector Zone engine and Arequipa campaign](SECTOR_ZONE.md). GEN_01–12 and QA_28 prove an isolated scene with reusable assets. SZ_01 then separates city bindings from the engine. GEN_20 is required for production missions. SZ_02 owns campaign capabilities, including climate and perspective. Broader generators, editor work and City Immersion stay optional. Keep CORE_18 and CORE_19 deferred.

## Pilot follow-ups

[SZ_15](evidence/SZ_15/README.md) documents the proposed city contract, two offline fixtures, migration stages and budgets. SZ_01 owns runtime implementation after adoption.

[QA_28](done/QA_28_DECIDE_PILOT_ADOPTION.md) approved pilot adoption after [GEN_33](done/GEN_33_ISOLATE_KEEPER_LIGHTING.md) integration. Preserve the measured baseline. These follow-ups map Iris’s six findings at fd81b86 to the board.

| Order | Work | Integration boundary |
|---|---|---|
| After adoption | [SZ_01](done/SZ_01_SEPARATE_CITY_PACKS_FROM_THE_RUNTIME.md) · B3 shared city policy | Establish the installed catalog before expanding authoring. |
| Accepted | [GEN_34](done/GEN_34_RECOVER_FROM_UNAVAILABLE_ENCOUNTERS.md) · B5 launch recovery | Preserve walking recovery when changing startup. Serialize main.ts edits with CORE_05. |
| Author tools | [GEN_35](todo/GEN_35_IDENTIFY_SOURCE_RECORDS_IN_VALIDATION_ERRORS.md) · B4 source diagnostics | Coordinate compiler edits with SZ_01. |
| After city bindings | [GEN_36](todo/GEN_36_BIND_DIALOGUE_GESTURES_AND_SPEAKER_NAMES.md) · B1 and B2 dialogue | Reserve pilot.ts separately from scenario wiring. |
| After city bindings | [GEN_37](todo/GEN_37_EXPOSE_RESIDENT_AND_BICYCLE_OVERRIDES.md) · B6 scenario overrides | Reuse GEN_04 and retain the existing pack format where possible. |

At f380958 the CLI rejects each published pilot pack at `/catalog/resources/0/source/key` while `packages()` reproduces all three byte for byte. The CLI reads the GEN_03 fixture inventory and the packager uses pilotCity.ts. For B3 compare complete packs, including the assembled night pack. The night source file alone is a preset.

[CORE_05](done/CORE_05_STREAM_AND_SCALE.md) tracks cold first visits separately from the lighting regression. Keep GEN_20 and SZ_02 on the campaign path after SZ_01. Optional authoring work does not gate M01–02.

## Kickoff

1. At the canonical checkout run `git status -sb`, `git worktree list`, `python3 tasks/check.py` and `node tasks/generative/probe.mjs`. Inspect the [pilot example](generative/pilot.example.json), [GEN_01](done/GEN_01_FREEZE_THE_PILOT_CONTRACT.md), TASK.md and [progression contract](../src/progression/README.md). Check the active board and commit the next claim before editing. Keep code in the assigned checkout. The example is a design fixture, not yet accepted game content.
2. Use the [GEN_01 conformance corpus](evidence/GEN_01/README.md) for the compiler. Build no player-facing features on an unsettled format. The current TypeScript build is strict. Start with JSON and existing tooling. If a validator needs a new package, decide scope explicitly before changing dependencies. Defer YAML until it can normalize to the same validated representation.
3. Use main with [ENV_58](evidence/ENV_58/README.md) integrated for GEN_02. Capture the real pilot reference in a separate worktree. Check the shop and bike anchors before GEN_06.
4. At every handoff, check dependencies and literal write paths again. Use [dispatch and review rules](PARALLEL.md). Only committed claims reserve files. Keep independent output roots and ports. Serialize GPU timing runs even with isolated checkouts. If both workers need a shared change, the coordinator assigns one owner and records the interface first.

| Sequence | Codex | Iris |
|---|---|---|
| A | GEN_01 schema and fixtures | GEN_02 integrated reference |
| B | GEN_03 validator | Complete GEN_02 clearance and timing checks |
| C | GEN_05 session and resource lifetime | GEN_04 identity and resolver after GEN_01 |
| D | GEN_06 existing shop | GEN_07 keeper and clothing |
| E | GEN_09 camera transition | GEN_08 bicycle |
| F | GEN_11 objective and recovery | GEN_10 dialogue |
| G | GEN_12 single integration owner | Review the combined route read-only |
| Gate | Coordinator records QA_28 | Reproduce the data-only change independently |

If GEN_02 measurements delay GEN_06, advance GEN_09 or GEN_11 once prerequisites pass. GEN_04 can precede GEN_02. QA reviews require an explicit owner and evidence. Lead suggestions do not assign future work.

## Pilot and baseline

Use the existing first-block north display parcel, X 116.6–129 m on the plaza map. These coordinates describe the current model, not a verified street number. GEN_02 confirms a visible, unobstructed shopkeeper spot beside the storefront, approach area, safe bike placement and sightlines. The counter anchor is an outdoor interaction point. No enterable shop is assumed. If space is insufficient, document another evidenced display lot and revise the fixture before integration.

**Route.** Enter Mercaderes on foot. Approach the shop, inspect the parked bicycle, greet the keeper, blend to an over-the-shoulder shot, read or skip two lines, receive a pilot-only flag and return to the previous follow camera. Leave, reload, ride an existing bicycle and revisit. A second author changes the display seed, outfit, bike paint, framing and dialogue with no source edits. Rebuild only the content pack. Verify that the player, other buildings and production checkpoints remain unchanged.

On main at fc7d56b the [repeatable Node probe](generative/probe.mjs) round-tripped 54 **resolved** parcels across seven styles. JSON was 11,398 bytes and gzip 2,395 bytes. Both builds matched on eight meshes with 28,750,280 bytes of geometry buffers and 54 light records. A seed change produced different geometry. This checks a single process with placeholder materials. It does not measure network savings, texture quality, GPU memory or frame time. The current game already generates the geometry. Use the current production build as the cost baseline and include resources and generators in all comparisons.

**Post-ENV_58 reference (b7f7744, 20 December).** The combined probe again matched all 54 parcels, eight meshes and 54 lights. Changing the seed still changed geometry. The JSON sizes stayed fixed while geometry grew by 614,296 bytes to **29,364,576 bytes**. The combined production build measured 27,343,795 bytes across 31 files. [GEN_02](evidence/GEN_02/README.md) pinned the outputs and both renderers at 4acb08b (27,343,798 bytes). Use [GEN_31](evidence/GEN_31/README.md) for placement. The frozen GEN_01 pack is an off-floor regression control. Only 810 triangles remain under the Mercaderes building cap.

## Campaign handoff

The [pilot example](generative/pilot.example.json) declares an Arequipa greeting. Its trigger is the frontage entry, its weather inherits the active scene, and its sole reward is a pilot flag. Validate a second synthetic city by changing the catalog and data alone. Keep world coordinates, faction names, dialogue, assets and reward tables in the pack. The compiler must reject city-specific dependencies in shared fixtures.

After QA_28, run GEN_20 and SZ_02 against SZ_01. Reuse GEN_09 camera takeover, GEN_10 dialogue and GEN_11 objective events. Camera timelines, generated voices and extra vehicles can evolve separately. Optional GEN_21 profiles must delegate to SZ_02. Mission-specific validation, safe restoration and input parity belong to each mandatory gate. Use SZ_03 to verify the opening before scaling to the other 29 missions.

## Shared contracts

| Boundary | Owner and rule |
|---|---|
| Pack | GEN_01 defines cityId, contentVersion, schemaVersion, generatorVersion, pack ID, seed, requiredCapabilities and records. See the [runtime contract](SECTOR_ZONE.md#runtime-contract). GEN_03 normalizes the author's JSON into an immutable local manifest. Reject duplicate keys or IDs, unknown capabilities, unsafe paths, remote resources, recursive expansion and unbounded lists. No scripts, eval, arbitrary imports or action code in definitions. |
| References | GEN_04 resolves stable IDs against a typed catalog. Exact record IDs and explicitly declared anchors occupy one checked namespace. Do not split IDs on dots to guess ownership. The player, follow rig, market slot, outfits and voice presets are catalog entries. Register anchors before resolving consumers. Defaults → instance → permitted scenario overrides. Distinguish missing, false and zero. |
| Reproducibility | Pin the seed algorithm and vectors across processes. Derive per-record and per-feature streams from version, world seed, pack ID, record ID and optional seed. Sort by stable ID where order is immaterial. Preserve ordered shots, lines and steps. Never depend on creation order or global Math.random. |
| Space and time | Use plaza metres, Y up, forward −Z at yaw zero, yaw in radians and vertical field of view in degrees. Store durations in seconds. Use named anchors with explicit local frames, ground sampling and clearances. Derive visual placement, interaction and collision from one resolved transform. Preserve authored grades, landmark identity and available survey evidence. |
| Assets | Keep high-quality meshes, textures and optional clips shared and local. Build heavy art offline. Deduplicate by immutable resource ID, version and variant. Use runtime generators for assembly and parameters. Report licenses, attribution and actor voice rights. No dependence on browser speech or network voices. |
| Lifetime | GEN_05 owns prepare → activate → release. Prepare a candidate without touching the live scene, await all critical passes and commit once. Cancel stale requests and free only owned resources. On failure retain the previous scene, release modal input and surface the precise field or missing asset. No new renderer or parallel game loop. |
| Story | GEN_11 validates events from known actor, location and objective IDs. Only named actions may run. Validate reachability, exits and bounded retries. A deliberate dialogue skip completes once. Cancellation returns to interaction without reward. The pilot uses a separate versioned key and memory fallback. Packs declare encounter requirements. The engine validates mission, stage and area using the [campaign rules](SECTOR_ZONE.md#campaign-rules). Packs cannot bypass those checks or write storage. GEN_11 implements INTERACT and delegates one terminal unlockReward to the pilot ledger. GEN_20 owns campaign checkpoints independently of CORE_04. |
| Presentation | One active camera owner. Save pose, projection, input focus, cursor and movement state before takeover. Restore on completion, abort, missing target or failed load. Accessibility, collision and the active encounter policy constrain mode requests. Exploration defaults yield to authored mission and temporary shots. First-person investigation and later weapon controls are separate capabilities. |

## Authoring to runtime

The [Blender workflow](BLENDER.md) supplies optional local assets upstream of GEN_03. DCC_02 defines exchange metadata and DCC_03 verifies exported geometry. GEN_13 assembles approved architectural modules against city parcels. Preserve the existing catalog, deterministic resolver, resource leases and city placement. QA_32 gates adoption of the offline process.

Author local records → check syntax and schema → resolve IDs, anchors and typed dependencies → compile a canonical pack plus a resource manifest → prepare required assets off the interaction path → activate one scene session → release or restore. Keep the existing map builder as the default. A local opt-in entry such as `?scenario=mercaderes-greeting` selects a registered pack ID. Never use an input string as a filesystem path. Fetch only the selected packaged content. Support a separate content build with no engine source or bundle edits. Verify the normal build cannot load unvalidated data.

GEN_01 defines the record kinds and a typed extension point. GEN_03 owns validation and packaging. GEN_06–11 each deliver one authored record and independently test their adapter using fixtures. GEN_12 owns the pack index, catalog bindings and the only pilot connection to production startup. Add additional capabilities under the appropriate family's own schema and fixture paths after QA_28. For shared version changes, reserve the schema and compiler paths with a coordinator-approved card first. Maintain an explicit old-version fixture and reject future packs safely.

## Decision gates

- **Contract** — GEN_01 fixes field limits and stable IDs. GEN_03 must reject missing references, unsupported versions, malformed numbers, conflicting anchors, bad file paths, cycles and excess resource counts with source locations. Mutate one field per negative fixture. Valid output must match across clean processes.
- **Parity** — GEN_02 is the accepted baseline. Unchanged frontage inputs must preserve geometry buffers, lighting and collision. Local edits must affect only declared dependents. Test camera clearance, primary and touch controls, rainy shelter, reduced motion, dry sunrise, the closed Cathedral rear and peaceful nave in the pilot. Campaign QA separately exercises M29 indoor combat and cleanup. Preserve debug isolation. Compare screenshots manually as well as with automated checks.
- **Cost** — compare production builds with the feature off, on and with a second pack. Count compressed transfer before control, full build bytes, incremental pack size, asset sharing, cold generation and first draw, p95 and worst callback gap, triangles, calls, resource counts and memory where available. Log first visit separately from repeat. Use the same device, browser, seed 33, camera, viewport, route and quality. Run at least three fresh paired starts per renderer without other benchmarks and document variability. Repeat ten visits to detect leaks.
- **Acceptance** — under 30 MB transferred before control, zero unsolicited pilot downloads on the default route, zero uncaught errors, no duplicate side effects and no growth in owned resources after warmup and disposal. Keep draw count stable in parity mode. Investigate any repeatable new stall. Proposed pilot thresholds are a hold for median paired p95 regression above 10% or a new reproducible interaction gap above 100 ms. Report existing spikes separately, including CORE_17. Keep laptop 60 fps and phone 30 fps targets, document hardware gaps and never infer physical performance from headless runs.
- **Rollback** — keep the legacy path selectable until the replacement passes. Disable the pilot and replay the baseline with no stale entities, assets, flags or camera state. If a gate fails, stop dependent work, keep fixtures and captures, fix the smallest failing component and repeat. Do not silently regenerate reference outputs.
- **Scale** — QA_28 requires a data-only revision of the pilot. QA_29 requires a genuinely different scenario by a second author, regional crossings and a version migration. Compare author effort, reusability and cost with the existing builders before adopting each family. Preserve single ownership of gameplay, input, world state and progression.

## Board index

The eleven workstreams are numbered by domain. Execute the dependency graph and kickoff order. Links point to initial card locations. After a move, use `find tasks -name 'GEN_01_*.md'`.

### Pilot • prove one complete scene

| Card | Workstream | Deliverable | Needs | Suggested lead |
|---|---|---|---|---|
| [GEN_01](done/GEN_01_FREEZE_THE_PILOT_CONTRACT.md) | 1. Definition format and validation | Freeze the pilot contract | CORE_17, QA_22, CORE_04 | Codex |
| [GEN_02](done/GEN_02_PIN_MERCADERES_REFERENCE_OUTPUTS.md) | 1. Definition format and validation | Pin Mercaderes reference outputs | ENV_58, CORE_17 | Iris |
| [GEN_31](done/GEN_31_BIND_MEASURED_PILOT_PLACEMENT.md) | 1. Definition format and validation | Bind measured pilot placement | GEN_02, GEN_03 | Codex |
| [GEN_03](done/GEN_03_COMPILE_AND_VALIDATE_PACKS.md) | 1. Definition format and validation | Compile and validate packs | GEN_01 | Codex |
| [GEN_04](done/GEN_04_RESOLVE_STABLE_IDENTITIES_AND_DEFAULTS.md) | 2. Determinism and resource ownership | Resolve stable identities and defaults | GEN_01 | Iris |
| [GEN_05](done/GEN_05_OWN_SCENE_RESOURCES_AND_TEARDOWN.md) | 2. Determinism and resource ownership | Own scene resources and teardown | GEN_01, CORE_17 | Codex |
| [GEN_32](done/GEN_32_ISOLATE_DISPLAY_STOCK.md) | 3. Architecture | Isolate display stock | GEN_02, GEN_31, ENV_58 | Codex |
| [GEN_06](done/GEN_06_ADAPT_AN_EXISTING_MERCADERES_SHOP.md) | 3. Architecture | Adapt an existing Mercaderes shop | GEN_02, GEN_03, GEN_04, GEN_31, GEN_32 | Codex |
| [GEN_07](done/GEN_07_ASSEMBLE_A_PERSISTENT_SHOPKEEPER.md) | 4. Characters and clothing | Assemble a persistent shopkeeper | GEN_03, GEN_04, ART_16, GEN_31 | Iris |
| [GEN_08](done/GEN_08_RESOLVE_ONE_PARKED_BICYCLE.md) | 5. Transport | Resolve one parked bicycle | GEN_03, GEN_04, VEH_04, GEN_31 | Codex |
| [GEN_09](done/GEN_09_BLEND_A_CONVERSATION_CAMERA.md) | 6. Camera and cinematics | Blend a conversation camera | GEN_03, GEN_04, CORE_07, GEN_31 | Codex |
| [GEN_10](done/GEN_10_PLAY_A_SHORT_BILINGUAL_EXCHANGE.md) | 7. Dialogue and voices | Play a short bilingual exchange | GEN_03, GEN_04, ART_12 | Codex |
| [GEN_11](done/GEN_11_INTERPRET_THE_PILOT_OBJECTIVE.md) | 8. Missions and scenes | Interpret the pilot objective | GEN_03, GEN_04, CORE_04 | Codex |
| [GEN_12](done/GEN_12_INTEGRATE_THE_PLAYABLE_PILOT.md) | 8. Missions and scenes | Integrate the playable pilot | GEN_05, GEN_06, GEN_07, GEN_08, GEN_09, GEN_10, GEN_11 | Codex |
| [QA_28](done/QA_28_DECIDE_PILOT_ADOPTION.md) | 8. Missions and scenes | Decide pilot adoption | GEN_12, CORE_21 | Review |

### After QA_28 • GEN_20 required, other extensions optional

| Card | Workstream | Deliverable | Needs | Suggested lead |
|---|---|---|---|---|
| [GEN_13](done/GEN_13_COMPILE_A_FULL_STREET_BLOCK.md) | 3. Architecture | Compile a full street block | QA_28 | Codex |
| [GEN_14](todo/GEN_14_COMPOSE_BODIES_AND_WARDROBES.md) | 4. Characters and clothing | Compose bodies and wardrobes | QA_28 | Iris |
| [GEN_15](todo/GEN_15_CONFIGURE_RIDEABLE_BICYCLE_VARIANTS.md) | 5. Transport | Configure rideable bicycle variants | QA_28 | Iris |
| [GEN_16](todo/GEN_16_BUILD_CAR_AND_MOTORBIKE_FAMILIES.md) | 5. Transport | Build car and motorbike families | GEN_15, ART_19 | Iris |
| [GEN_17](todo/GEN_17_DIRECT_SHOTS_AND_CAMERA_TIMELINES.md) | 6. Camera and cinematics | Direct shots and camera timelines | QA_28 | Codex |
| [GEN_18](todo/GEN_18_SUPPORT_FIRST_PERSON_INSPECTION.md) | 6. Camera and cinematics | Support first person inspection | GEN_17 | Codex |
| [GEN_19](todo/GEN_19_RESOLVE_DIALOGUE_AND_VOICE_PROFILES.md) | 7. Dialogue and voices | Resolve dialogue and voice profiles | QA_28 | Iris |
| [GEN_20](done/GEN_20_BRIDGE_MISSIONS_TO_PROGRESSION.md) | 8. Missions and scenes | Bridge missions to progression | SZ_01 | Codex |
| [GEN_21](todo/GEN_21_COMPOSE_WORLD_AND_GAMEPLAY_PROFILES.md) | 9. World and gameplay modes | Compose world and gameplay profiles | GEN_13, GEN_14, GEN_16, GEN_18, GEN_20, SZ_02 | Codex |
| [GEN_22](todo/GEN_22_STREAM_REGIONAL_CONTENT_SAFELY.md) | 10. Streaming and caching | Stream regional content safely | GEN_21 | Codex |
| [GEN_23](todo/GEN_23_BUILD_AUTHORING_CHECKS_AND_PREVIEWS.md) | 11. Authoring and review | Build authoring checks and previews | QA_28 | Iris |
| [GEN_24](todo/GEN_24_EDIT_A_SCENE_VISUALLY.md) | 11. Authoring and review | Edit a scene visually | GEN_23, GEN_21 | Iris |
| [QA_29](todo/QA_29_ACCEPT_THE_AUTHORING_WORKFLOW.md) | 11. Authoring and review | Accept the authoring workflow | GEN_22, GEN_24 | Review |

## Facial identity and animation

[GEN_25](evidence/GEN_25/README.md) evaluated GNM and [GEN_26](evidence/GEN_26/README.md) produced the offline head compiler. GEN_27 can test attachment once GEN_14 provides the wardrobe contract. Keep GEN_07 on existing residents. The offline [GNM Shape](https://github.com/google/GNM/tree/main/gnm/shape) experiment must add zero startup bytes and no browser dependencies. Use fictional faces. Retain existing rigs, shared atlas and deterministic identities as controls. Gate runtime adoption on QA_30 and scope integration files before claiming. Keep the campaign playable without optional head assets.

| Card | Requires | Deliverable |
|---|---|---|
| GEN_25 | ART_14 | Evaluate GNM Head offline |
| GEN_26 | GEN_25 | Compile portable head assets |
| GEN_27 | GEN_26, GEN_14 | Fit heads to resident rigs |
| GEN_28 | GEN_27 | Measure and compress face variants |
| GEN_29 | GEN_28 | Animate expressions and gaze |
| GEN_30 | GEN_29, GEN_19 | Synchronize dialogue and lips |
| QA_30 | GEN_30 | Decide facial system adoption |

## Character bodies and motion

**First experiment.** Use one fictional adult, three statures and the same outfit on the current resident rig. Walk from the plaza, climb and descend the Cathedral side steps, greet another resident, approach a bench, turn, sit, stand and resume walking. Repeat on a graded surface with a different seat. Use the existing crowd, procedural gait and seated poses as controls. Keep this an opt-in demonstration outside campaign progression.

**Order.** GEN_34 is complete. SZ_01 continues with startup integration. GEN_38 to GEN_44, GEN_48 and GEN_49 are complete. A first QA_31 pass recommends a hold. GEN_50 fixed its findings, and the owner then adopted greeting, normal walking and sitting. Next, GEN_51 brings them into the plaza. The wardrobe and expression experiments can arrive separately.

| Card | Direct dependencies | Outcome |
|---|---|---|
| [GEN_38](done/GEN_38_COMPARE_ANNY_WITH_RESIDENT_BODIES.md) | ART_14, GEN_07 | Compare Anny with resident bodies |
| [GEN_39](done/GEN_39_DEFINE_THE_RESIDENT_RETARGETING_CONTRACT.md) | ART_14, GEN_07, ANIM_06 | Define the resident retargeting contract |
| [GEN_40](done/GEN_40_EVALUATE_MOTION_GENERATION_SOURCES.md) | GEN_01, QA_28 | Evaluate motion generation sources |
| [GEN_41](done/GEN_41_COMPILE_SHARED_MOTION_CLIPS.md) | GEN_39, GEN_40 | Compile shared motion clips |
| [GEN_42](done/GEN_42_RESOLVE_SEMANTIC_CHARACTER_ACTIONS.md) | GEN_41, SZ_01, GEN_07 | Resolve semantic character actions |
| [GEN_43](done/GEN_43_CORRECT_RESIDENT_FOOT_CONTACT.md) | GEN_42, ANIM_06, ART_18 | Correct resident foot contact |
| [GEN_44](done/GEN_44_ALIGN_SITTING_WITH_SEAT_ANCHORS.md) | GEN_43 | Align sitting with seat anchors |
| [GEN_45](todo/GEN_45_EVALUATE_AUTOMATIC_GARMENT_FITTING.md) | GEN_14, GEN_38, GEN_39 | Evaluate automatic garment fitting |
| [GEN_46](todo/GEN_46_FIT_GNM_HEADS_ACROSS_BODY_VARIANTS.md) | GEN_27, GEN_45 | Fit GNM heads across body variants |
| [GEN_47](todo/GEN_47_VARY_EMOTIONAL_CHARACTER_PERFORMANCES.md) | GEN_42, GEN_36, GEN_29 | Vary emotional character performances |
| [GEN_48](done/GEN_48_TRY_KIMODO_MOTION_GENERATION.md) | GEN_40, GEN_41 | Try Kimodo motion generation |
| [GEN_49](done/GEN_49_ADOPT_GENERATED_WALK_AND_SIT.md) | GEN_41, GEN_48 | Adopt the generated walk and sit |
| [GEN_50](done/GEN_50_PREPARE_RESIDENT_MOTION_FOR_ADOPTION.md) | GEN_07, GEN_41, GEN_44 | Prepare resident motion for adoption |
| [QA_31](done/QA_31_DECIDE_CHARACTER_AND_MOTION_ADOPTION.md) | GEN_38, GEN_44, GEN_50 | Decide character and motion adoption |
| [GEN_51](done/GEN_51_BRING_ADOPTED_MOTION_INTO_THE_PLAZA.md) | QA_31, GEN_44, SZ_01 | Bring adopted motion into the plaza |
| [GEN_52](done/GEN_52_GREET_THE_PLAYER_EARLY.md) | GEN_51 | Greet the player early |
| [GEN_53](in-progress/GEN_53_BRING_MORE_RESIDENTS_INTO_THE_PLAZA.md) | GEN_52, CORE_26 | Bring more residents into the plaza |

### Integration boundaries

| Existing owner | Extension and limit |
|---|---|
| [Resident body basis](../src/residents/model.ts), GEN_07 and GEN_14 | Preserve stable identity, stature, rig, wardrobe slots and shared atlas. Compare Anny against the same MakeHuman-derived resident. GEN_45 consumes the wardrobe matrix. Keep GEN_37 overrides constrained by GEN_04. |
| GEN_01, GEN_03 and GEN_04 | Version the rig map and clip format separately. Resolve actor, action, style and target IDs from a bounded catalog. Derive a separate deterministic motion stream so changing a gesture cannot change a face or outfit. Validate through the existing compiler before activation. Any pack schema change needs a migration and explicit reservations. |
| GEN_05 and SZ_01 | Use local shared clip leases and city-provided ground, clearance and seat anchors. Follow the [shared units and lifecycle](#shared-contracts). Before runtime wiring, agree on the city query interface and reserve its files. Keep the ordinary route free of new startup assets. |
| ANIM_06, ART_18 and navigation | Navigation owns world movement, collision and occupancy. The pose solver consumes a root trajectory once and corrects limbs relative to it. Preserve player foot planting, bicycle controls and existing seating fallback. A clip cannot teleport the actor or reserve a seat. |
| GEN_36, GEN_29 and GEN_30 | The dialogue director schedules one cue per line. GEN_47 varies presentation within that cue. Preserve gaze, jaw timing and reduced motion. GEN_27 owns basic head attachment. GEN_46 tests the same attachment across body shapes. |
| GEN_11, GEN_20 and SZ_02 | Motion markers are presentation events. Mission completion, saved rewards, player control and camera ownership remain with the established systems. Missing optional motion must leave the encounter playable. |

### Offline sources and adoption

[DCC_11](todo/DCC_11_VERIFY_RIG_AND_ANIMATION_INTERCHANGE.md) can inspect clothing fit, neck seams and animation contacts after GEN_39 and GEN_41. Keep Blender corrections reproducible through the shared compiler. The hand-keyed control and QA_31 demonstration must run independently of DCC_11.

Start with original hand-keyed clips and approved local assets. Evaluate [Anny](https://github.com/naver/anny) with the native rig and topology first. Treat [SMPL-X](https://github.com/vchoutas/smplx#license) as a reference pending appropriate rights. Check [HY-Motion output restrictions](https://huggingface.co/tencent/HY-Motion-1.0/blob/main/LICENSE.txt) against intended territories and review [MoMask](https://github.com/EricGuo5513/momask-codes) checkpoints and source datasets independently of its code license. Keep an input and output rights record per artifact. No generator, weights, runtime inference service or unreviewed asset enters the browser.

Before comparing candidates, pin the control revision, route, sizes, contact tolerances and failure cases. Include an interrupted sit and a deliberately broken foot or pelvis track to prove the tests catch regressions. Report contact errors in centimetres, timings in milliseconds, build and transfer bytes separately, plus author cleanup time per accepted clip. Compare repeated uses of a shared clip with unique exports. Storage savings must be measured.

QA_31 is required to ship any part of this optional track. Apply the [decision gates](#decision-gates) per tier and document a rollback to current residents. An offline study can finish with a hold. A passing motion review covers only the tested features. If GEN_45–47 arrive later, give each a scoped follow-up review under the same criteria before enabling it. QA_30 remains required for facial adoption. Neither review substitutes for QA_29 authoring or campaign QA.
