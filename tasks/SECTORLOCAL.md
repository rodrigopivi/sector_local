# SectorLocal engine and Arequipa campaign

[Product design](../GAME_DESIGN_PLAN.md) · [Framework](GENERATIVE.md) · [Board](README.md)

**Planning status.** The product table owns mission titles, locations, weather, objectives and rewards. The ranges below cover M01–31 exactly once. The shipped traversal preview provides streets, stairways, rooftops, actors, bicycles and weather transitions. Verify actual routes and interiors before treating a named location as playable. Existing five-Part fixtures remain isolated regression tools.

## Delivery

Start GEN_01 and GEN_02 together. Keep the Mercaderes greeting as a small reversible test of authoring and cleanup. It earns no campaign progress. QA_28 approved the pilot. Preserve [GEN_34](done/GEN_34_RECOVER_FROM_UNAVAILABLE_ENCOUNTERS.md) walking recovery during SL_01 startup integration. CORE_05 follows GEN_34 and UI_01. GEN_20 and SL_02 can work independently against the frozen city contract. Implement the opening through SL_16 (flock), SL_17 (pursuit), SL_18 (session), SL_19 (live M01) and SL_20 (live M02). Integrate at SL_03. QA_05 gates rollout on a playable opening with two different objectives. Later rows are review gates requiring smaller scoped cards before implementation.

| Gate | Requires | Coverage | Deliverable |
|---|---|---|---|
| [SL_01](done/SL_01_SEPARATE_CITY_PACKS_FROM_THE_RUNTIME.md) | QA_28, [GEN_33](done/GEN_33_ISOLATE_KEEPER_LIGHTING.md), [SL_13](evidence/SL_13/README.md), [SL_15](evidence/SL_15/README.md) | City contract | Load one versioned city catalog with local resources, climate, factions, anchors and mission capabilities. Adapt the existing Arequipa builders through an instance entry point. |
| [SL_02](done/SL_02_BIND_WORLD_AND_PLAYER_CAPABILITIES.md) | SL_01, CORE_22 | Runtime | Attach reversible time, weather, camera, movement, faction, heat and inventory services. Keep aiming separate from locomotion and cinematic ownership. |
| [SL_03](todo/SL_03_PLAY_THE_PLAZA_OPENING.md) | GEN_20, SL_02, CORE_05, [SL_14](evidence/SL_14/README.md) | M01–02 | Count distinct flock events, civilian panic and cash, then run the theft, pursuit and recovery through the portales. Integrate UI and input on both renderers. |
| [SL_04](todo/SL_04_BUILD_THE_STREET_ENCOUNTERS.md) | QA_05 | M03–05 | Add the courtyard, counter timing, three rounds, four distinct deliveries, patrol detection, timed routes and the vehicle ambush. |
| [SL_05](todo/SL_05_CONNECT_ROOFTOP_AND_INVESTIGATION_MISSIONS.md) | SL_04 | M06–10 | Verify roof access and sightlines. Add scoped identification, armor, rooftop defense, the terrace duel, tailing and the garage search. |
| [SL_06](todo/SL_06_FINISH_AND_REVIEW_ACT_I.md) | SL_05 | M11–13 | Add motorcycles, car arrivals, storefront defense and the rainy escort. Integrate full FPS toggle and clean-shot economy. |
| [SL_07](todo/SL_07_STAGE_UNREST_AND_THE_ROOFTOP_CHASE.md) | SL_06 | M14–18 | Budget crowd tiers, smoke and fire for extraction, looting and the office ledger. Implement the phone chase with fixed 3D waypoints, authored vault boxes and forgiving tackle distance. Add balcony identification. |
| [SL_08](todo/SL_08_BUILD_THE_CONVENT_AND_DISTRICT_ROUTES.md) | SL_07 | M19–24 | Verify courtyard, cloisters, safehouse, opposite roof, van route and substation. Add stealth, cousin dialogue, evidence, fog, escort interception and timed defusal. |
| [SL_09](todo/SL_09_FINISH_AND_REVIEW_ACT_II.md) | SL_08 | M25–27 | Stage blackout, exterior steps, three distinct totems, first tremor and perimeter door state. Breach the doors of the old house above El Inframundo in M27 and persist their state into Act III. |
| [SL_10](todo/SL_10_STAGE_ERUPTION_AND_RESOLVE_THE_SIEGE.md) | SL_09 | M28–29 | Create orange sky, ash, tremors, damage states, rescues, chaos and bounded wave encounters. Run the M29 FPS siege inside El Inframundo through the altar encounter. |
| [SL_11](todo/SL_11_RESTORE_THE_BEACON_AND_DEFEAT_THE_BOSS.md) | SL_10 | M30–31 | Carry and return the unique Tuturutu, defend its ring, pulse shockwaves and break boss armor. Close the portal and restore bright daylight. |
| [SL_12](todo/SL_12_UNLOCK_AND_EXIT_FREE_ROAM.md) | SL_11 | Postgame | Gate climate selection and endless Plaza survival on M31 completion. Separate session state, spawn budgets and pooled resources from campaign state. |

After SL_12 run QA_06 player sessions, QA_07 through all three acts and postgame, QA_18 device and visual approval, then REL_01 and REL_02. A failed gate stays open. Revert the affected pack to the last compatible version and keep the tour usable.

## Runtime contract

The [offline Blender plan](BLENDER.md) keeps visual assets separate from gameplay authority. SL_01 supplies installed city anchors and ground queries. A visual swap must preserve navigation, shelter, collision, interaction volumes and mission access. Keep current builders available during the opt-in portal study. QA_32 governs authoring adoption independently of the campaign gates.

- **Ownership.** The engine owns validation, event ordering, scheduling, streaming, physics, save transactions and capability policy. The city pack supplies local asset IDs, builders, factions, weather profiles, route anchors, text, encounters and conditional rewards. Bind approved TypeScript adapters at startup. Content cannot import code or grant itself permissions. Move one existing builder at a time with output parity.
- **Manifest.** Pin cityId, pack id, contentVersion, schemaVersion, generatorVersion, seed and requiredCapabilities. Resolve IDs within the city and declared shared libraries. Validate the whole graph offline. Load only the local catalog and next required region before entry. Prewarm models, shaders and rain incrementally. Cancel stale jobs on retry. Measure first entry, warm return, rain transitions and disposal against GEN_02.
- **Mission.** Each ID has triggerZone, nullable weatherOverride (null inherits), objectiveType and unlockReward. A typed handler owns objective parameters and completion evidence. Check INTERACT first. Introduce DESTROY_N, TAIL_AND_BREACH, SNIPE_IDENTIFY, WAYPOINT_CHASE and WAVE_SURVIVE only with registered handlers and tests. Add count, delivery, escort, extraction, timed defense, carry and boss phases as needed. Validate reachability, safe retries, terminal edges and prerequisite unlocks. Reject unsupported types before moving the player.
- **Execution.** Validate → preload → arm trigger → snapshot and apply overrides → run steps → verify result → commit reward and next checkpoint together → release scene. Scope events by city, mission, attempt and actor. Ignore stale and duplicate events. On failure or cancellation discard provisional rewards, restore the prior scene and return to a safe anchor. Save versioned IDs, seed, objective counters, evidence, unlock ledger, cash, heat or chaos and durable world changes. Keep transient camera and particle state out. Validate saves before restore. Preserve unknown versions and fall back to memory on denial. Isolate campaign, pilot, debug and sandbox stores.
- **Player and world.** Third person by default. Resolve temporary shots, OTS, FPS, scoped and thermal modes against allowed actions, equipment and location. Restore prior rig, input and cursor after every exit. Separate time, precipitation, smoke, power, ash and shaking. Bind product variants from clear afternoon through fog, protest, storm, blackout and full orange eruption to named profiles. Blend and cancel safely. Keep shelter dry, support reduced motion, and preserve dry exploration. Budget nearby interactive agents separately from distant visual crowds. Test CPU, GPU, draw calls, pool growth and cold bytes before raising caps.

## Campaign rules

The [master design](../GAME_DESIGN_PLAN.md) governs the campaign. Apply its mission rows directly. The engine checks the active mission, stage and encounter area before enabling an action. The Arequipa pack supplies these bindings. Keep city-specific mission numbers out of the reusable runtime.

| Mission or mode | Required behavior |
|---|---|
| Tour, pilot and ordinary exploration | Preserve the active church, visitors and dry interior. No siege actors or combat in the nave. |
| M22 | Use a rooftop viewpoint opposite the old house above El Inframundo, with lookouts on its roof, in fog. Thermal access comes from M18. Night vision is earned here. |
| M25 | Enable combat on the exterior steps during the blackout. Restore the previous lighting and encounter state on abort. |
| M27 | Breach the locked doors of the old house. Save their changed collision and appearance on completion. Opening them does not start the siege. The state is still called `mainDoors` in the scenario. |
| M28 | Run Plaza rescues, tremors and the chaos meter. Preserve the door state across checkpoints. |
| M29 | Run the Siege of El Inframundo in the basement club during full orange eruption. Use FPS waves of cultists and underworld creatures through the club to the High Priest at the altar on the dance floor. Grant the Cult Relic Blaster once on victory. |
| M30 and M31 | End interior waves and return to the Plaza. Restore the unique Tuturutu, activate the shockwave, defeat the Main Demon and return to bright sunlight. |
| Postgame | Completion of M31 unlocks all climate choices and endless demon survival in the Plaza. Selecting eruption weather alone never restarts M29 or the campaign. |

On checkpoint restore, reconstruct durable state first, then activate only the correct encounter. On cancellation, retry, failure or completion, clear old actors, hit events, input ownership and temporary effects. Restore the destination mode’s camera, collision and population. Shelter remains independent of combat. Keep indoor rain excluded.

### Where the cult meets

Decision of the owner of 2026-12-31: the story of the cult does not happen inside the Cathedral. It happens in **El Inframundo**, a fictional nightclub in the basement of an old house on Calle Santa Catalina. The house is across the street from Pasaje de la Catedral, about five houses past the fight of mission 5. No real business or house is named or copied. M25 stays on the outer steps, with the protest. The Cathedral keeps its peaceful visits through the whole campaign.

### Progression and continuity

- Follow the mission table for time and place. M16 ends at night and M17 starts on a sunny afternoon. M20 takes place in the convent and M21 proceeds to the safehouse in heavy night rain. M24 success still leads to the backup grid failure in M25.
- When a mission needs a capability before its reward, provide it for the attempt. Revoke temporary access on abort and persist only the listed payoff on completion. Cover M01, M02, M06, M17, M24 and M27. Separate scoped rooftop access in M06 from general FPS aiming in M13. Keep unspecified reward choices, bonus values and timing thresholds configurable.
- Apply heat, clean-shot bonuses and civilian response in Acts I–II. Use volcanic chaos in Act III. Track one Tuturutu from the M10 theft through M30 recovery, carrying and placement. The obsidian seal clue is a separate item. Keep the exact recovery handoff configurable.
- Verify campaign interiors, roof links, garage, substation and vehicle routes against references. Preserve normal pedestrian streets outside scripted traffic. Measure crowd and weather budgets on physical devices before committing to density.
