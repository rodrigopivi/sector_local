# Roadmap • El Fuego del Apu

[Board and workflow](README.md) · [Requirements](../TASK.md)

Follow dependencies within each phase. The milestones below describe review points. Estimates for the five Parts describe player time, not development time.

| Milestone | Outcome | Work by stable ID | Exit |
| --- | --- | --- | --- |
| A1 • Prove the look | Scaled plaza blockout and one finished sunrise bay | REF_01–04, CORE_01–02, ART_01, QA_01, ENV_01–02 | QA_02 approves the sample |
| A2 • Reconstruct Arequipa | Walkable-scale landmarks, interior and skyline across lighting states | ENV_03–08, ART_02 | ART_02 supplies the baseline |
| A2P • Photorealism | Refine surfaces, landmarks, vegetation, light and night rain against the photos, then optimize | QA_08–09, ART_05–06, ENV_10–13, FX_04, ART_03, QA_03 | QA_03 approves the optimized scene before gameplay |
| A3 • Parts 1–3 | Sunrise, vendor, puzzles, quake and eruption | CORE_03–05, INPUT_01, UI_01, ART_04, QA_04, STORY_01–05, FX_01–03 | QA_05 passes before any Phase B work |
| B1 • Part 4 | Three plaza waves, protected nave and escape | PLAY_01–04 | PLAY_04 verifies wave progression |
| B2 • Part 5 and full run | Underground encounters, boss, dawn, credits and playtesting | ENV_09, PLAY_05–06, STORY_06, QA_06 | QA_07 accepts the entire game |
| R1 • Release | Reproducible static build, documentation and report | REL_01–02 | REL_02 signs off the tested build |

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
4. ART_03 optimizes the combined scene after FX_04 and QA_09. Log bytes and frame cost on each art change so the final comparison can identify regressions. Apply the delivery and hardware targets below.
5. QA_03 reviews each photo beside the frozen baseline and new render. Check silhouette, materials, light, scale and motion. Record remaining defects on the board and repeat affected views before approval. Matching hashes establish repeatability only.

Use option (b) until usable scan data arrives. Field records REF_02 and REF_03 remain separate from visual approval. Preserve the configurable bearing and arch count.

## Phase protocol for QA_05 and QA_07

Record build identity, date, browser, OS, CPU/GPU, device, resolution, pixel ratio, renderer and preset. Store a table of expected versus observed results with links to logs and captures. For every failure record a fix and the passing rerun. Missing hardware results remain open.

- **Visual review.** Repeat fixed camera poses and seeds at sunrise, afternoon, dusk and eruption. Include the nave and rain if enabled. Add tunnels, chamber and dawn in Phase B. Pair real locations with photo IDs and explain viewpoint differences. Check fictional scenes for scale, continuity and visibility.
- **Progression.** Use headless automation to complete every available Part through actual objective events. Use debug jumps for isolated retries only. Exercise reload at each checkpoint, wrong solutions, focus loss, denied storage, language changes and touch input. Verify zero console errors and no stalled objectives.
- **Collision.** Inventory every collider and test approach, sliding, corners, jumping and boundaries in intact and damaged states. Include falling props, door thresholds, spawn points and later tunnel transitions. Confirm safe traversal and the Cathedral restriction.
- **Performance.** Log Low and High separately on the same timed route after warmup. Record average fps, 95th-percentile frame time and worst scene. Test automatic High to Medium adjustment separately. Verify sustained 60 fps on a mid-range integrated-graphics laptop and 30 fps on a recent mid-range phone on Low. Label headless results separately from hardware measurements.
- **Delivery.** Measure cold-cache transferred bytes up to first control, under 30 MB. Check loading progress, streamed transitions, failed requests and local-only runtime assets. Verify WebGL2 fallback and WebGPU where available. Repeat on the final production build if packaging changes runtime behavior.
