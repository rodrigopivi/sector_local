# Roadmap • El Fuego del Apu

[Board and workflow](README.md) · [Requirements](../TASK.md) · [Agent assignments](PARALLEL.md) · [Ideas](IDEAS.md)

**Current priority — [Generative Framework](GENERATIVE.md).** Deliver the versioned Mercaderes pilot before expanding City Immersion. Begin with GEN_01 and run GEN_02 independently on the integrated ENV_58 build. QA_28 decides adoption before QA_05. The extended tools and generators depend on pilot acceptance. The historical development sequence below still defines the game and story.

Follow dependencies within each phase. The milestones below describe review points. Estimates for the five Parts describe player time, not development time.

| Milestone | Outcome | Work by stable ID | Exit |
| --- | --- | --- | --- |
| A1 • Prove the look | Scaled plaza blockout and one finished sunrise bay | REF_01–04, CORE_01–02, ART_01, QA_01, ENV_01–02 | QA_02 approves the sample |
| A2 • Reconstruct Arequipa | Walkable-scale landmarks, interior and skyline across lighting states | ENV_03–08, ART_02 | ART_02 supplies the baseline |
| A2P • Photorealism | Refine surfaces, landmarks, vegetation, light and night rain against the photos, then optimize | CORE_06, QA_08–17, ART_05–06, ENV_10–21, FX_04–06, ART_03, QA_03 | QA_03 checks readiness for traversal |
| A3 • [Generative Framework](GENERATIVE.md) | One data-authored scene with a shop, resident, bicycle, conversation, camera and objective | GEN_01–12 pilot, then GEN_13–24 by evidence | QA_28 required for pilot acceptance. QA_29 reviews optional expansion. |
| A3 • Parts 1–3 | Sunrise, vendor, puzzles, quake and eruption | CORE_03–05, CORE_07–09, ART_07–09, INPUT_01, ANIM_01–07, UI_02, UI_01, ART_04, ART_10–12, REF_05, ENV_24, ENV_26–27, QA_19, QA_04, STORY_01–05, FX_01–03 | QA_05 passes before any Phase B work |
| A3 • [City Immersion](CITY_IMMERSION.md) | Optional track for city life, interactive buildings, visual fidelity, daily schedules and connected streets | ART_21–32, REF_10–15, ENV_59–70, CORE_20, FX_07 | QA_23–27 review the five milestones. Begins after QA_28. Story dependencies stay in place. |
| B1 • Part 4 | Three plaza waves, protected nave and escape | PLAY_01–04 | PLAY_04 verifies wave progression |
| B2 • Part 5 and full run | Underground encounters, boss, dawn, credits and playtesting | ENV_09, PLAY_05–06, STORY_06, QA_06 | QA_07 accepts the entire game |
| R1 • Release | Reproducible static build, documentation and report | QA_18, REL_01–02 | REL_02 signs off the tested build |

## Parallel work by milestone

Use `python3 tasks/check.py` for current availability. This map describes dependencies and integration boundaries. Completed cards retain their evidence.

| Stage | Independent work | Integration point |
| --- | --- | --- |
| A2P after FX_04 | QA_09 capture stability, QA_10 startup measurement and QA_11 reference indexing | ENV_14–16 follow QA_11. ART_03 uses QA_09, QA_10, ENV_14, ENV_15, ENV_16, ENV_17, ENV_18, ENV_19, ENV_20, CORE_06 and FX_05. QA_12 isolates WebGL 2 capture drift alongside ART_03. ENV_21 follows QA_12. QA_13 isolates rainy fountain drift after ENV_21. QA_03 combines ART_03, QA_11, QA_12, QA_13 and ENV_21 with QA_01. |
| A3 after QA_03 | CORE_03 traversal, then city life in ART_04 pigeons, ART_10 pedestrians, ART_11 vegetation sway and ART_12 audio after UI_02 | Assign a single owner to scene wiring. Keep colliders and animated props in separate modules. |
| A3 • [Cathedral passage](evidence/REF_05/README.md) | REF_05 maps the loop. ENV_24 opens both side streets and the rear lane. ENV_26 adds sidewalks and dining. ENV_27 adds lighting and weather. ENV_28 widens the approaches, adds open gates and revises residents before menus and story. ENV_29 corrects gate placement and connects both front sidewalks. ART_15 seats residents at the cafés after ART_14. ART_16 refines faces and configurable body shapes. ART_17 adds families and clothing variety. ENV_30 stabilizes facade edges. ENV_31 repairs end joints and supports. ENV_25 is optional and deferred until requested. QA_19 checks the full loop before QA_05. | Integrate in order. Coordinate shared collision, rain and scene files with other A3 owners. |
| A3 after ART_07 | INPUT_01 actions and CORE_04 state | INPUT_01 reports player intent. Story code validates interactions and supplies objective events to CORE_04. |
| A3 • [Calle San Francisco](SAN_FRANCISCO.md) | Next map expansion before missions, audio and cinematics. REF_06 → ENV_32 layout → ENV_33 playable route → ENV_39 shared plaza components → ENV_34–36 buildings, planters and church exterior → ENV_40 graded approaches → ENV_37 park → ENV_38 integration → ART_18 pedestrians → ART_19 Moral crossing → QA_20. | Separate builders after ENV_39. QA_20 verifies the full round trip before QA_05. |
| A3 after INPUT_01 | ANIM_01–03 movement and UI_01 controls | Keep movement in traversal and pose code. Review acceleration, gait and turns before STORY_01. Finish ANIM_04–07 by QA_05. |
| After QA_05 | ENV_09 environment and PLAY_01 planning | Keep the environment and design deliverables isolated. Check dependencies before subsequent assignments. |
| B2 and R1 | Independent review of evidence and reproduction steps | QA_07 and REL_02 remain sequential sign-offs. |

REF_02 and REF_03 can receive independently collected field records at any time. One coordinator reconciles the evidence before making any shared brief changes. Keep unresolved values out of puzzle answers.

## First development sequence

1. REF_01 establishes the origin, scale and matched camera positions. Start gathering the two field records early. REF_02 and REF_03 can remain open through the visual reviews. REF_04 is needed for the skyline.
2. CORE_01 → CORE_02 provides the renderer. QA_01 adds repeatable captures. ENV_01 uses the plan and renderer for the blockout.
3. ART_01 supplies the material library for ENV_02. Review the sample in QA_02 before multiplying its cost across the plaza.
4. Complete the A2P sequence below. After QA_03, build the playable route. Keep unresolved bearings and bay counts configurable. Never ship guesses or let a test fixture supply a final puzzle solution.
5. Decide on optional FX_01 before QA_05. Preserve the dry route if rain hurts readability or performance. Recheck both routes if rain ships.

## A2P • Photorealism before gameplay

1. [QA_08 comparison gallery](evidence/QA_08/index.html) fixes the starting views. QA_09 investigates the ART_02 capture drift. Keep the original baseline unchanged.
2. Start ART_05 with one portal and one stretch of street. Check scale, wear, repetition and cost before rolling materials out. ENV_10–13 can then proceed independently. Review the architecture, gardens, fountain and nave in that order when working solo.
3. ART_06 tunes light and reflections on the refined geometry. FX_04 proves wet and dry night visually. FX_01 remains optional for gameplay integration. Keep the dry path available throughout.
4. QA_10 records cold startup transfer through first control. QA_11 indexes the photos, historic baselines and latest captures without issuing visual approval. Both can proceed alongside QA_09 after FX_04.
5. After QA_11, ENV_14 addresses street depth, ENV_15 refines nave lighting and ENV_16 improves arcade finishes and ENV_17 adds the buildings behind them. ENV_18 extends rain, brightens night and closes the street exits. ENV_19 refines the fountain and ENV_20 varies the garden edges and palms before optimization. CORE_06 corrects the desktop animation ceiling. FX_05 tests culling hidden wet paving reflections. ART_03 optimizes the combined scene after FX_04, QA_09, QA_10, ENV_14, ENV_15, ENV_16, ENV_17, ENV_18, ENV_19, ENV_20, CORE_06 and FX_05. Log bytes and frame cost on each art change so the final comparison can identify regressions. Apply the delivery and hardware targets below.
6. QA_12 checks WebGL 2 repeatability on the enhanced build while ART_03 proceeds. ENV_21 stabilizes foliage before visual approval. QA_13 bounded the remaining water variation. QA_14 localized the water variation to the falling sheet. QA_15 linked variation to the combined mipmap settings. QA_16 separated mipmap generation and sampling with inconclusive planned comparisons. QA_17 found a reduction on instrumented WebGL 2 at rainy Catedral. [FX_06](done/FX_06_PROTOTYPE_STABLE_FOUNTAIN_VEIL.md) reduced variation at Catedral but increased visible shimmer. Keep the current fountain. QA_18 uses the QA_12 findings and the QA_11 index and reviews each photo beside the frozen baseline and new render. Check silhouette, materials, light, scale and motion. Record remaining defects on the board and repeat affected views before approval. Matching hashes establish repeatability only.

Use option (b) until usable scan data arrives. Field records REF_02 and REF_03 remain separate from visual approval. Preserve the configurable bearing and arch count.

## Playable route first

QA_03 releases the scene for development when loading, renderer fallback, landmark visibility and connected routes support traversal. Follow CORE_03 with CORE_07 for one visible third-person protagonist and an orbiting follow camera, then ART_07–09 for character detail, camera controls, leg rigging and facial detail, then INPUT_01 and CORE_04. Connect UI_01 and the minimum city activity, the ART_04 pigeons, for STORY_01. ART_10 pedestrians must clear the plaza before FX_02. The first playable goal is to walk from sunrise to the vendor, receive the manuscript and unlock the first riddle. Fix defects that impede this route before optional cosmetic work.

QA_05 and QA_07 retain their phase checks. After QA_07, required QA_18 owns the full photographic comparisons, drift replays, historical evidence and device verification before REL_01. Keep balcony wear and extra ironwork detail in the backlog unless they obstruct play.

## Phase protocol for QA_05 and QA_07

Record build identity, date, browser, OS, CPU/GPU, device, resolution, pixel ratio, renderer and preset. Store a table of expected versus observed results with links to logs and captures. For every failure record a fix and the passing rerun. Missing hardware results remain open.

- **Visual review.** Repeat fixed camera poses and seeds at sunrise, afternoon, dusk and eruption. Include the nave and rain if enabled. Add tunnels, chamber and dawn in Phase B. Pair real locations with photo IDs and explain viewpoint differences. Check fictional scenes for scale, continuity and visibility.
- **Progression.** Use headless automation to complete every available Part through actual objective events. Use debug jumps for isolated retries only. Exercise reload at each checkpoint, wrong solutions, focus loss, denied storage, language changes and touch input. Verify zero console errors and no stalled objectives.
- **Collision.** Inventory every collider and test approach, sliding, corners, jumping and boundaries in intact and damaged states. Include falling props, door thresholds, spawn points and later tunnel transitions. Confirm safe traversal and the Cathedral restriction.
- **Performance.** Log Low and High separately on the same timed route after warmup. Record average fps, 95th-percentile frame time and worst scene. Test automatic High to Medium adjustment separately. Verify sustained 60 fps on a mid-range integrated-graphics laptop and 30 fps on a recent mid-range phone on Low. Label headless results separately from hardware measurements.
- **Delivery.** Measure cold-cache transferred bytes up to first control, under 30 MB. Check loading progress, streamed transitions, failed requests and local-only runtime assets. Verify WebGL2 fallback and WebGPU where available. Repeat on the final production build if packaging changes runtime behavior.

See the [Santa Catalina west walk](SANTA_CATALINA.md) for REF_07 and ENV_47.

## Mercaderes • east walk

[Route, photos and review contract](MERCADERES.md) · REF_08 → [REF_09 review](evidence/REF_09/README.md) → ENV_53 layout → ENV_54 first block → ENV_55 crossings → ENV_56 façades → ENV_57 street life → QA_22. Keep the layout independent of bicycles. Check live reservations before opening the plaza rail.
