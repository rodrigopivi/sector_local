# City Immersion

[Board](README.md) · [Roadmap](ROADMAP.md) · [Proposals](IDEAS.md) · 20 December 2026

Resume after [Generative Framework](GENERATIVE.md) QA_28 with **ART_21**. The first playable result is **ART_22**, where two groups stop, face each other, talk and resume walking. Then bring a tray to an existing terrace table and let the player step through the café door. That short route tests crowd behavior, architecture, lighting and audio in a place the player already knows.

These five milestones form an optional A3 track. The order below is a delivery preference. Individual prerequisites control when work can begin. Each milestone ends in a review on the combined build. QA_27 ties the five together. QA_05 now requires the framework pilot review. The [campaign](SECTORLOCAL.md) owns mandatory mission locations. Coordinate shared geometry before claiming expansions. REF_02 and REF_03 remain optional field checks.

## Assignments after QA_28

These pairings apply when this track resumes. Reuse accepted resident, interaction, camera and location definitions. Keep ambient behavior separate from scripted mission dialogue. CORE_20 owns simulation time, and GEN_21 consumes time and overrides when available. Coordinate building work with GEN_13 and wardrobe work with GEN_14. Check for overlapping claims before dispatch.

| When | Codex | Iris |
|---|---|---|
| Once resumed | ART_21, deterministic conversation behavior | REF_10, public interior evidence |
| After those handoffs | ART_22, connect resident gestures | Review the café threshold plan |
| After the pilot plan | ART_23, walking and bicycle encounters | ENV_59, threshold data and tests |
| When ready | ENV_60, connect door interaction | ART_24, table service after ART_23 |

The last pair shares the café location. Agree on the entrance landing and service point before claiming both. ART_30, CORE_20 and REF_11 are independent alternatives if a handoff is delayed. Keep CORE_18 traversal profiling and CORE_19 mobile tuning deferred. Routine measurements on each card still apply. The old ENV_58 note about waiting for a CORE_18 baseline is superseded by this deferral. Compare Iris’s work to its own base and repeat the checks on the combined build before integration.

## Milestone index

Card links follow their initial todo locations. After moves, look up the stable ID with `find tasks -name 'ART_21_*.md'`. Leads are suggestions. Only a committed in-progress card reserves files.

### 1. Living City

Follow a group from a conversation to a clear sidewalk, pass a working terrace and hear the street change around the corner.

| Card | Deliverable | Depends on | Suggested lead |
|---|---|---|---|
| [ART_21](todo/ART_21_PLAN_STREET_CONVERSATIONS.md) | Plan street conversations | ART_15, ART_17, ART_18, ENV_50, ENV_57 | Codex |
| [ART_22](todo/ART_22_ANIMATE_SIDEWALK_CONVERSATIONS.md) | Animate sidewalk conversations | ART_21 | Codex |
| [ART_23](todo/ART_23_YIELD_TO_WALKERS_AND_BICYCLES.md) | Yield to walkers and bicycles | ART_22, VEH_04 | Codex |
| [ART_24](todo/ART_24_SERVE_THE_PASSAGE_TERRACES.md) | Serve the passage terraces | ART_22, ENV_27 | Iris |
| [ART_25](todo/ART_25_STAGE_A_VENDOR_AND_A_MUSICIAN.md) | Stage a vendor and a musician | ART_22 | Iris |
| [ART_26](todo/ART_26_LOCALIZE_STREET_SOUNDSCAPES.md) | Localize street soundscapes | ART_25, ART_12, CORE_14 | Codex |
| [QA_23](todo/QA_23_REVIEW_CITY_LIFE.md) | Review city life | ART_23, ART_24, ART_26 | Coordinator review |

### 2. Interactive Architecture

Enter a café, return to the same pavement and reuse that doorway and shelter model for the other sites.

| Card | Deliverable | Depends on | Suggested lead |
|---|---|---|---|
| [REF_10](todo/REF_10_SURVEY_PUBLIC_INTERIORS.md) | Survey public interiors | REF_05, REF_07, REF_08 | Iris |
| [ENV_59](todo/ENV_59_DEFINE_INTERIOR_THRESHOLDS.md) | Define interior thresholds | REF_10, ENV_40 | Iris |
| [ENV_60](todo/ENV_60_OPERATE_DOORS_AND_CROSS_THRESHOLDS.md) | Operate doors and cross thresholds | ENV_59, INPUT_01, VEH_04 | Codex |
| [ENV_61](todo/ENV_61_OPEN_A_SHELTERED_CAFE.md) | Open a sheltered café | ENV_60, ART_24 | Codex |
| [ENV_62](todo/ENV_62_OPEN_A_MERCADERES_SHOP.md) | Open a Mercaderes shop | ENV_61, ENV_58 | Codex |
| [ENV_63](todo/ENV_63_CONNECT_A_COURTYARD_AND_LOBBY.md) | Connect a courtyard and lobby | ENV_61 | Codex |
| [ENV_64](todo/ENV_64_VISIT_THE_PUBLIC_CONVENT_ROUTE.md) | Visit the public convent route | ENV_63 | Codex |
| [ART_27](todo/ART_27_ROUTE_RESIDENTS_THROUGH_DOORS.md) | Route residents through doors | ART_23, ENV_62, ENV_63 | Codex |
| [QA_24](todo/QA_24_REVIEW_PUBLIC_INTERIORS.md) | Review public interiors | ART_27, ENV_64 | Coordinator review |

### 3. Visual Fidelity

Compare a working doorway, shop glass and nearby residents against matched photographs at normal walking distance.

| Card | Deliverable | Depends on | Suggested lead |
|---|---|---|---|
| [ART_28](todo/ART_28_WEATHER_SILLAR_AND_PAVING.md) | Weather sillar and paving | ART_05, ENV_56, ENV_58 | Iris |
| [ENV_65](todo/ENV_65_REFINE_DOORS_AND_IRONWORK.md) | Refine doors and ironwork | ART_28, ENV_61 | Iris |
| [ART_29](todo/ART_29_IMPROVE_GLASS_AND_GROUND_CONTACT.md) | Improve glass and ground contact | ART_06, ENV_62, ART_28 | Codex |
| [ART_30](todo/ART_30_REFINE_RESIDENT_FACES_AND_CLOTHING.md) | Refine resident faces and clothing | ART_16, ART_17 | Iris |
| [QA_25](todo/QA_25_REVIEW_VISUAL_FIDELITY.md) | Review visual fidelity | ENV_65, ART_29, ART_30, QA_24 | Coordinator review |

### 4. Dynamic World

Spend a day in free exploration, then return to the scripted tour or story without altering progress.

| Card | Deliverable | Depends on | Suggested lead |
|---|---|---|---|
| [CORE_20](todo/CORE_20_DEFINE_THE_EXPLORATION_CLOCK.md) | Define the exploration clock | CORE_04, ART_02 | Iris |
| [FX_07](todo/FX_07_BLEND_DAYLIGHT_AND_WEATHER.md) | Blend daylight and weather | CORE_20, FX_04, CORE_11 | Codex |
| [ART_31](todo/ART_31_SCHEDULE_DAILY_STREET_ACTIVITY.md) | Schedule daily street activity | CORE_20, QA_23, QA_24 | Codex |
| [ART_32](todo/ART_32_SCHEDULE_TRAFFIC_AND_DELIVERIES.md) | Schedule traffic and deliveries | ART_31, ART_19 | Codex |
| [QA_26](todo/QA_26_REVIEW_A_SIMULATED_DAY.md) | Review a simulated day | FX_07, ART_32, QA_25 | Coordinator review |

### 5. Geographic Expansion

Turn existing dead ends into verified circuits. Route names are candidates. REF_11 determines attachment points and order.

| Card | Deliverable | Depends on | Suggested lead |
|---|---|---|---|
| [REF_11](todo/REF_11_COMPARE_EXPANSION_CORRIDORS.md) | Compare expansion corridors | REF_09, ENV_52, QA_22 | Iris |
| [REF_12](done/REF_12_MAP_SAN_AGUSTIN.md) | Map San Agustín (superseded) | ENV_84 | Iris |
| [ENV_66](done/ENV_66_OPEN_SAN_AGUSTIN.md) | Open San Agustín (superseded) | ENV_84 | Codex |
| [REF_13](todo/REF_13_MAP_LA_MERCED.md) | Map La Merced | REF_11 | Iris |
| [ENV_67](todo/ENV_67_OPEN_LA_MERCED.md) | Open La Merced | REF_13, QA_24, GEN_55 | Codex |
| [REF_14](todo/REF_14_MAP_ALVAREZ_THOMAS.md) | Map Álvarez Thomas | REF_11 | Iris |
| [ENV_68](todo/ENV_68_OPEN_ALVAREZ_THOMAS.md) | Open Álvarez Thomas | REF_14, QA_24, GEN_55 | Codex |
| [REF_15](todo/REF_15_MAP_JERUSALEN.md) | Map Jerusalén | REF_11 | Iris |
| [ENV_69](todo/ENV_69_OPEN_JERUSALEN.md) | Open Jerusalén | REF_15, QA_24 | Codex |
| [ENV_70](todo/ENV_70_COMPLETE_CONNECTING_ROUTES.md) | Complete connecting routes | ENV_67, ENV_68, ENV_69, ENV_84, GEN_55, QA_26 | Codex |
| [QA_27](todo/QA_27_REVIEW_EXPANDED_CIRCUITS.md) | Review expanded circuits | ENV_70 | Coordinator review |

## Interfaces and parallel work

- **Residents.** ART_21 owns the pure planner. Use stable IDs, world X/Z in metres, elapsed simulation seconds, seeded choices and explicit cancel/release events. ART_22 owns the first adapter in `src/pedestrians.ts`. Serialize subsequent edits there, including visitors, service and schedules. No parallel copies of crowd state.
- **Doors.** REF_10 identifies the frontage and public boundary. ENV_59 owns local-to-world placement, sill and floor heights, door sweep and the roof footprint. ENV_60 owns interaction and collision. ENV_61 consumes the same footprint for rain and sound. Agree on IDs and units before wiring. Keep the Cathedral rear closed and the nave dry. Ordinary visits remain peaceful. Preserve the [campaign encounters](SECTORLOCAL.md#campaign-rules), including M29 inside the Cathedral.
- **World.** CORE_20 supplies elapsed time and reversible phase overrides. FX_07 owns the clock connection to the game loop. Scheduled activities consume that time. Explicit story, tour and emergency states take precedence. Free exploration must never solve a seal or start a disaster.
- **Streets.** Each survey links to existing approach coordinates, direction, elevations and reference IDs. Preserve adjustable dimensions and existing street widths. REF_12–15 can collect evidence independently once REF_11 is accepted. Build ENV_66–69 one at a time because they modify the same map and collision files. Where a connector is missing, split it out and add the dependency before claiming the affected street.
- **Integration.** Use the [parallel guide](PARALLEL.md). One coordinator owns board changes, scope adjustments and integration. Check paths and shared contracts before each claim. Use separate worktrees, ports, outputs and capture tags. Avoid simultaneous browser benchmarks. No changes to a sibling’s active scope. Recheck the combined build at each handoff.

## Evidence and performance protocol

1. **References.** Save local source IDs, source URLs or supplied file identifiers, author and reuse terms, location, capture direction, date where known and coverage gaps. Separate visual studies from distributable assets. Preserve map attribution. Label estimates and invented activities. A missing view cannot establish a route, address, business schedule or private interior.
2. **Behavior.** Reproduce the card’s edge cases with deterministic tests. Record commands, revision, fixtures and results. Run the [checks for one card](../AGENTS.md#tests), the board checker and scope checks. Keep failed results alongside reruns.
3. **Visuals and sound.** Preserve matched before and after views with identical camera, seed, viewport, preset, renderer and lighting. Use daylight and wet night where applicable. Include an oblique moving view for doors, crowds and crossings. Compare with named reference images, explain differences and list visible defects. For sound include an audible route sample and a muted control.
4. **Cost.** On WebGPU and WebGL 2 record cold and warmed runs separately. Report transferred and build bytes, draw calls, triangles, average fps, p95 and worst frame gap at the changed location. Compare against the same route on the integration base. Record new assets and leaks after repeated visits. Investigate regressions before acceptance. Keep under 30 MB transferred before control and target sustained 60 fps on the reference laptop and 30 fps on a recent mid-range phone on Low. Report missing hardware coverage explicitly. Headless measurements cannot certify device targets.
5. **Handoff.** Each QA review lists routes, expected and observed results, unresolved issues, evidence links and a rerun for each correction. Reviewers report findings to the coordinator. Preserve prior baselines and avoid closing any unresolved gate.
