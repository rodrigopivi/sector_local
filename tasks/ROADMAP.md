# Roadmap • SectorLocal: Arequipa

[Board and workflow](README.md) · [Requirements](../TASK.md) · [Agent assignments](PARALLEL.md) · [Ideas](IDEAS.md)

**Current priority** — [SectorLocal engine and campaign](SECTORLOCAL.md) · [Product plan](../GAME_DESIGN_PLAN.md) · [Generative framework](GENERATIVE.md). Keep the city recognizable and the ordinary tour usable during migration. The release target is one 31-mission Arequipa instance with three acts and postgame. Run [GEN_25 facial research](GENERATIVE.md#facial-identity-and-animation) independently. GEN_26–30 and QA_30 are optional and do not block the campaign.

| Milestone | Deliverable | Review |
|---|---|---|
| A3 framework | GEN_01 and GEN_02 in parallel, then GEN_03–12. Author a shop encounter, validate a second city fixture, prove rollback and retest GEN_33. See the [pilot follow-ups](GENERATIVE.md#pilot-follow-ups). | QA_28 |
| A3 campaign opening | SL_01 city boundary, GEN_34 launch recovery, GEN_20 saves and graph, SL_02 capabilities, UI_01 settings, CORE_05 streaming, SL_03 playable M01–02 | QA_05 |
| A3 optional [character bodies and motion](GENERATIVE.md#character-bodies-and-motion) | GEN_38–40 evaluate bodies, rig mapping and motion sources. GEN_41–44 demonstrate reusable clips and grounded interactions. GEN_45–47 extend fitting and performance. Keep the opening playable with current residents. | QA_31 per adopted feature, plus QA_30 for faces |
| A3 optional [Blender production workflow](BLENDER.md) | DCC_01–05 establish offline tools and exports. DCC_13 automates comparisons. DCC_08 tests the San Francisco portal. After approval, DCC_06–07 and DCC_09–12 extend the kit to streets, landmarks, characters and vehicles. | QA_32 per workflow and quality tier |
| A3 optional [Downtown geography](GEOGRAPHY.md) | GEO_01–07 calibrate sources and generate terrain, streets, blocks and frontages. GEO_09–10 stream and expand approved sectors. | GEO_08 northern pilot review |
| B1 Act I | SL_04–06 finish M03–13 and replay from M01 | SL_06 |
| B2 Act II | SL_07–09 deliver M14–27 including the rooftop chase and convent | SL_09 |
| B2 Act III | SL_10–12 deliver M28–31 including the Siege of El Inframundo, restored daylight, free roam and survival | QA_06 and QA_07 |
| R1 | Verify art, physical performance, distribution and credits | QA_18 → REL_01 → REL_02 |

Use [board dependencies](README.md) and the [mission breakdown](SECTORLOCAL.md#delivery). Split each campaign gate into scoped work before dispatch. Core and instance work may proceed independently after agreeing on IDs, units, events and integration ownership. Serialize GPU measurements. [City Immersion](CITY_IMMERSION.md) and broader authoring tools remain optional. CORE_18 and CORE_19 remain deferred.

The former puzzle, tunnel and five-Part encounters are retained only for history and possible reuse. Their cards cannot gate the campaign. REF_02 and REF_03 still require field evidence if revived. Follow the [campaign rules](SECTORLOCAL.md#campaign-rules) for each Cathedral encounter. The master design authorizes M29 inside the Cathedral.

## Existing environment baselines

A1 and A2 established the provisional map references, renderer and materials. QA_03 approved traversal development. Preserve these comparisons for regression review.

### A2P • Historical photorealism sequence

1. [QA_08 comparison gallery](evidence/QA_08/index.html) fixes the starting views. QA_09 investigates the ART_02 capture drift. Keep the original baseline unchanged.
2. Start ART_05 with one portal and one stretch of street. Check scale, wear, repetition and cost before rolling materials out. ENV_10–13 can then proceed independently. Review the architecture, gardens, fountain and nave in that order when working solo.
3. ART_06 tunes light and reflections on the refined geometry. FX_04 proves wet and dry night visually. The campaign requires rain through SL_02. Keep the dry path available throughout.
4. QA_10 records cold startup transfer through first control. QA_11 indexes the photos, historic baselines and latest captures without issuing visual approval. Both can proceed alongside QA_09 after FX_04.
5. After QA_11, ENV_14 addresses street depth, ENV_15 refines nave lighting and ENV_16 improves arcade finishes and ENV_17 adds the buildings behind them. ENV_18 extends rain, brightens night and closes the street exits. ENV_19 refines the fountain and ENV_20 varies the garden edges and palms before optimization. CORE_06 corrects the desktop animation ceiling. FX_05 tests culling hidden wet paving reflections. ART_03 optimizes the combined scene after FX_04, QA_09, QA_10, ENV_14, ENV_15, ENV_16, ENV_17, ENV_18, ENV_19, ENV_20, CORE_06 and FX_05. Log bytes and frame cost on each art change so the final comparison can identify regressions. Apply the delivery and hardware targets below.
6. QA_12 checks WebGL 2 repeatability on the enhanced build while ART_03 proceeds. ENV_21 stabilizes foliage before visual approval. QA_13 bounded the remaining water variation. QA_14 localized the water variation to the falling sheet. QA_15 linked variation to the combined mipmap settings. QA_16 separated mipmap generation and sampling with inconclusive planned comparisons. QA_17 found a reduction on instrumented WebGL 2 at rainy Catedral. [FX_06](done/FX_06_PROTOTYPE_STABLE_FOUNTAIN_VEIL.md) reduced variation at Catedral but increased visible shimmer. Keep the current fountain. QA_18 uses the QA_12 findings and the QA_11 index and reviews each photo beside the frozen baseline and new render. Check silhouette, materials, light, scale and motion. Record remaining defects on the board and repeat affected views before approval. Matching hashes establish repeatability only.

Use option (b) until usable scan data arrives. Field records REF_02 and REF_03 remain separate from visual approval. Preserve the configurable bearing and arch count.

## Phase protocol for QA_05 and QA_07

Record build identity, date, browser, OS, CPU/GPU, device, resolution, pixel ratio, renderer and preset. Store a table of expected versus observed results with links to logs and captures. For every failure record a fix and the passing rerun. Missing hardware results remain open.

- **Visual review.** Repeat fixed camera poses and seeds at sunrise, afternoon, dusk and eruption. Include the dry nave, rainy night, blackout, smoke, eruption and restored sunlight as each becomes available. Pair real locations with photo IDs and explain viewpoint differences. Check fictional scenes for scale, continuity and visibility.
- **Progression.** Use headless automation to complete every available mission through actual objective events. Use debug jumps for isolated retries only. Exercise reload at each checkpoint, aborted objectives, focus loss, denied storage, language changes and touch input. Verify zero console errors and no stalled objectives.
- **Collision.** Inventory every collider and test approach, sliding, corners, jumping and boundaries in intact and damaged states. Include falling props, door thresholds, spawn points and roof links and interior transitions. Verify M27 main-door collision, M29 interior combat and safe traversal after leaving the encounter. Check that climate changes alone cannot trigger combat.
- **Performance.** Log Low and High separately on the same timed route after warmup. Record average fps, 95th-percentile frame time and worst scene. Test automatic High to Medium adjustment separately. Verify sustained 60 fps on a mid-range integrated-graphics laptop and 30 fps on a recent mid-range phone on Low. Label headless results separately from hardware measurements.
- **Delivery.** Measure cold-cache transferred bytes up to first control, under 30 MB. Check loading progress, streamed transitions, failed requests and local-only runtime assets. Verify WebGL2 fallback and WebGPU where available. Repeat on the final production build if packaging changes runtime behavior.

See the [Santa Catalina west walk](SANTA_CATALINA.md) for REF_07 and ENV_47.

## Mercaderes • east walk

[Route, photos and review contract](MERCADERES.md) · REF_08 → [REF_09 review](evidence/REF_09/README.md) → ENV_53 layout → ENV_54 first block → ENV_55 crossings → ENV_56 façades → ENV_57 street life → QA_22. Keep the layout independent of bicycles. Check live reservations before opening the plaza rail.
