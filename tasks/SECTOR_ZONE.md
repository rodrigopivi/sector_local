# Sector Zone engine and Arequipa campaign

[Product design](../GAME_DESIGN_PLAN.md) · [Framework](GENERATIVE.md) · [Board](README.md)

**Planning status.** The product table owns mission titles, locations, weather, objectives and rewards. The ranges below cover M01–31 exactly once. The shipped traversal preview provides streets, stairways, rooftops, actors, bicycles and weather transitions. Verify actual routes and interiors before treating a named location as playable. Existing five-Part fixtures remain isolated regression tools.

## Delivery

Start GEN_01 and GEN_02 together. Keep the Mercaderes greeting as a small reversible test of authoring and cleanup. It earns no campaign progress. QA_28 must demonstrate a second data-only city fixture before adoption. Then run SZ_01 and CORE_05 as their dependencies allow. GEN_20 and SZ_02 can work independently against the frozen city contract. Integrate at SZ_03. QA_05 gates rollout on a playable opening with two different objectives. Later rows are review gates requiring smaller scoped cards before implementation.

| Gate | Requires | Coverage | Deliverable |
|---|---|---|---|
| [SZ_01](todo/SZ_01_SEPARATE_CITY_PACKS_FROM_THE_RUNTIME.md) | QA_28 | City contract | Load one versioned city catalog with local resources, climate, factions, anchors and mission capabilities. Adapt the existing Arequipa builders through an instance entry point. |
| [SZ_02](todo/SZ_02_BIND_WORLD_AND_PLAYER_CAPABILITIES.md) | SZ_01 | Runtime | Attach reversible time, weather, camera, movement, faction, heat and inventory services. Keep aiming separate from locomotion and cinematic ownership. |
| [SZ_03](todo/SZ_03_PLAY_THE_PLAZA_OPENING.md) | GEN_20, SZ_02, CORE_05 | M01–02 | Count distinct flock events, civilian panic and cash, then run the theft, pursuit and recovery through the portales. Integrate UI and input on both renderers. |
| [SZ_04](todo/SZ_04_BUILD_THE_STREET_ENCOUNTERS.md) | QA_05 | M03–05 | Add the courtyard, counter timing, three rounds, four distinct deliveries, patrol detection, timed routes and the vehicle ambush. |
| [SZ_05](todo/SZ_05_CONNECT_ROOFTOP_AND_INVESTIGATION_MISSIONS.md) | SZ_04 | M06–10 | Verify roof access and sightlines. Add scoped identification, armor, rooftop defense, the terrace duel, tailing and the garage search. |
| [SZ_06](todo/SZ_06_FINISH_AND_REVIEW_ACT_I.md) | SZ_05 | M11–13 | Add motorcycles, car arrivals, storefront defense and the rainy escort. Integrate full FPS toggle and clean-shot economy. |
| [SZ_07](todo/SZ_07_STAGE_UNREST_AND_THE_ROOFTOP_CHASE.md) | SZ_06 | M14–18 | Budget crowd tiers, smoke and fire for extraction, looting and the office ledger. Implement the phone chase with fixed 3D waypoints, authored vault boxes and forgiving tackle distance. Add balcony identification. |
| [SZ_08](todo/SZ_08_BUILD_THE_CONVENT_AND_DISTRICT_ROUTES.md) | SZ_07 | M19–24 | Verify courtyard, cloisters, safehouse, opposite roof, van route and substation. Add stealth, cousin dialogue, evidence, fog, escort interception and timed defusal. |
| [SZ_09](todo/SZ_09_FINISH_AND_REVIEW_ACT_II.md) | SZ_08 | M25–27 | Stage blackout, exterior steps, three distinct totems, first tremor and perimeter door state. Gate any protected boundary change on recorded approval. |
| [SZ_10](todo/SZ_10_STAGE_ERUPTION_AND_RESOLVE_THE_SIEGE.md) | SZ_09 | M28–29 | Create orange sky, ash, tremors, damage states, rescues, chaos and bounded wave encounters. Record the protected-space decision before implementing M29. |
| [SZ_11](todo/SZ_11_RESTORE_THE_BEACON_AND_DEFEAT_THE_BOSS.md) | SZ_10 | M30–31 | Carry and return the unique Tuturutu, defend its ring, pulse shockwaves and break boss armor. Close the portal and restore bright daylight. |
| [SZ_12](todo/SZ_12_UNLOCK_AND_EXIT_FREE_ROAM.md) | SZ_11 | Postgame | Gate climate selection and endless Plaza survival on M31 completion. Separate session state, spawn budgets and pooled resources from campaign state. |

After SZ_12 run QA_06 player sessions, QA_07 through all three acts and postgame, QA_18 device and visual approval, then REL_01 and REL_02. A failed gate stays open. Revert the affected pack to the last compatible version and keep the tour usable.

## Runtime contract

- **Ownership.** The engine owns validation, event ordering, scheduling, streaming, physics, save transactions and capability policy. The city pack supplies local asset IDs, builders, factions, weather profiles, route anchors, text, encounters and conditional rewards. Bind approved TypeScript adapters at startup. Content cannot import code or grant itself permissions. Move one existing builder at a time with output parity.
- **Manifest.** Pin cityId, pack id, contentVersion, schemaVersion, generatorVersion, seed and requiredCapabilities. Resolve IDs within the city and declared shared libraries. Validate the whole graph offline. Load only the local catalog and next required region before entry. Prewarm models, shaders and rain incrementally. Cancel stale jobs on retry. Measure first entry, warm return, rain transitions and disposal against GEN_02.
- **Mission.** Each ID has triggerZone, nullable weatherOverride (null inherits), objectiveType and unlockReward. A typed handler owns objective parameters and completion evidence. Check INTERACT first. Introduce DESTROY_N, TAIL_AND_BREACH, SNIPE_IDENTIFY, WAYPOINT_CHASE and WAVE_SURVIVE only with registered handlers and tests. Add count, delivery, escort, extraction, timed defense, carry and boss phases as needed. Validate reachability, safe retries, terminal edges and prerequisite unlocks. Reject unsupported types before moving the player.
- **Execution.** Validate → preload → arm trigger → snapshot and apply overrides → run steps → verify result → commit reward and next checkpoint together → release scene. Scope events by city, mission, attempt and actor. Ignore stale and duplicate events. On failure or cancellation discard provisional rewards, restore the prior scene and return to a safe anchor. Save versioned IDs, seed, objective counters, evidence, unlock ledger, cash, heat or chaos and durable world changes. Keep transient camera and particle state out. Validate saves before restore. Preserve unknown versions and fall back to memory on denial. Isolate campaign, pilot, debug and sandbox stores.
- **Player and world.** Third person by default. Resolve temporary shots, OTS, FPS, scoped and thermal modes against allowed actions, equipment and location. Restore prior rig, input and cursor after every exit. Separate time, precipitation, smoke, power, ash and shaking. Bind product variants from clear afternoon through fog, protest, storm, blackout and full orange eruption to named profiles. Blend and cancel safely. Keep shelter dry, support reduced motion, and preserve dry exploration. Budget nearby interactive agents separately from distant visual crowds. Test CPU, GPU, draw calls, pool growth and cold bytes before raising caps.

## Design issues to settle before the affected work

| Decision | Proposed handling and verification |
|---|---|
| Tutorial abilities precede their unlocks | Loan the required ability for M01, M02, M06, M17, M24 and M27 when needed. Confirm M01 weapon choice and bonus rules with product. Distinguish M06 scoped access from the M13 general FPS toggle. Cancelled attempts must revoke loans. |
| Narrative continuity | Confirm the M16 night to M17 afternoon time jump, the M21 safehouse location, and how the statue moves from M10 theft to M30 recovery. Keep the M24 backup failure independent of successful defusal. Track each item by one durable ID. |
| Active Cathedral | M22, M25 and M27 require precise exterior boundaries. M29 explicitly calls for combat inside. Current project rules prohibit it. Hold that encounter until product resolves the conflict. Options include a fictional separate siege space or an explicitly approved policy change. No pack may bypass the restriction. |
| Scale and fidelity | Verify convent interiors, office, terrace links, garage, substation and vehicle paths. Reconcile pedestrian streets with temporary traffic. Establish crowd and weather budgets on physical devices before committing to visible density. No survey or device results assumed. |
