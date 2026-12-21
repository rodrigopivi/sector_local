# SZ_14 · Opening mission feasibility

**Decision.** Prototype the two missions on the existing plaza. Start with the flock event and chase simulation in isolation. The route works for a single player. Confirm the crowd, sightlines, pursuit timing and device performance before committing to it. QA_28 still controls framework adoption.

[Master design, rows 1–2](../../../GAME_DESIGN_PLAN.md#L50) · [Campaign rules](../../SECTOR_ZONE.md#campaign-rules) · [Two illustrative definitions](opening.json) · [Probe](check.mjs) · [Measurements](results.json)

The definitions are design examples only. All IDs except mission numbers are proposed. The examples omit manifest versions, resource catalogs and capability registration. Never ship them as pilot content. The pilot validator in [validate.ts](../../../src/generative/validate.ts) rejects non-null weather overrides and unsupported steps. Keep those checks intact. The city must supply a validated catalog and handlers under SZ_01, GEN_20 and SZ_02 before either mission can activate.

## M01 · Operation Clean Plaza

**Plaza de Armas · Bright Day.** Have the Cathedral administrator or mayor offer the job outside. Proposed staging is the south approach near the current spawn, away from the chain around the fountain. Check inactivity, refusal and touch prompt reach before locking an anchor. Accepting takes a checkpoint before granting the attempt's air rifle and contextual aiming. Default to third person, with an over-the-shoulder view while aiming. General FPS remains locked until M13.

1. Show a brief demonstration and an accessible target marker, then let players choose the order. Trial prompt *Apunta al grupo de palomas. Evita asustar a los turistas.* Demonstrate a safe target and a blocked one. Suppress aim/fire while dialogue, menus, traversal transitions or a vehicle own input.
2. Use the four current open-paving disks as candidate home IDs. South (0,18) has 9 birds, west (−15,0) has 7, east (18,−15) has 8 and north (0,−24) has 6. X and Z are metres in the plaza frame. These 30 ambient birds establish placement only. Benchmark a denser mission flock with instancing and reduced motion before setting the final count.
3. Proposed objective semantics for DESTROY_N are to clear distinct groups. Validate the active zone, actor, equipped action, visible home and unobstructed aim from camera and player. Block a shot if a bystander or intervening object is in the way. Let the authorized action cause a local scatter. Record one confirmed departure per home. An airborne group cannot be credited twice. Allow uncredited groups to resettle after incidental scares. Mark an approach outside the alarm radius and cue the player to step back, so standing on a home cannot block progression indefinitely. Keep credited groups away until exit. Count neither ambient footsteps, tremors, landing cycles nor unrelated events.
4. Model witness response independently from the success counter. Emit a civilian reaction on perceived disturbance, with visibility, sound, shelter and patrol awareness evaluated in the same simulation tick. Latch tourist panic and patrol detection for the attempt. Process these before settling a final qualifying shot. Panic removes the clean bonus, without resetting valid progress. Expose the change through text and an icon. Respect reduced motion and muted audio.
5. Grant the product's **Air Rifle / Silenced Pistol** reward and cash on completion. Keep the equipment selection policy unresolved until design specifies how the slash is interpreted. Require the silenced-air-rifle condition and no panicked tourists for the mission bonus. Apply the Act I patrol and heat rules separately and prevent overlapping bonuses from paying twice. Price, bonus, heat increments, disturbance distances and density are configurable. Never let missing values silently grant both weapons or zero cash.

## M02 · Tourist Takedown

**Plaza and Portales · Sunny Afternoon.** Restore M01 equipment and cash from its committed result. A tourist's gear is snatched beside the fountain. Use a short skippable shot that shows the runner's heading. Skipping and natural completion enter the same pursuit once, with the same lead. Start movement after player control is restored. Trial prompt *Sigue al carterista por el portal. Recupera el bolso.*

| Distance along proposed route | Action and location |
|---|---|
| 0–45 m | Start north of the fountain at (0, −12), go around the chain and take the east garden path. Keep the tourist and player offsets separate from the runner. |
| 45–75 m | Cross the open apron toward the middle bay of Portal de Flores. Hint at sprinting before the change of direction. |
| 75–126 m | Turn north inside the ground-floor arcade at local depth −2.6 m. Use the columns for short occlusions. |
| 126–188 m | Exit toward the San Francisco approach, then follow the east side of the Cathedral exterior. |
| 188–222 m | Turn west into the Cathedral passage. The proposed escape anchor is (39, −120.7). Keep the chase out of the nave. |

Use the [full coordinate list](results.json) in order. Each row gives X, ground Y, Z and cumulative horizontal metres. Derive positions along the route with `measure` and resample the terrain at each step. Preserve the current grade changes. Recheck the path when the layout changes. The route uses the game's [REF_01 frame](../REF_01/plan.json), © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The chase and all staging are fictional.

- Give the runner a stable identity, a distance along the path and bounded acceleration. Steer around moving residents within tested clearance, slow for corners and yield briefly when blocked. Never snap through a pier. Test two actors plus a pedestrian at the tightest point before permitting side-by-side motion. Keep the chase on foot. No roof vaults are needed here.
- Use a last-seen marker during brief occlusion. Reacquisition resets the loss timer. Pause timers under menus and loss of focus. Fail only on confirmed escape or sustained loss per tuning. Retry from the safe pre-theft state with a new attempt ID. Do not restart M01.
- Trial two stops, contextual sprint-tackle and an authorized disable action. Both require a valid runner, range, facing, line of sight, compatible ground and safe contact space. Grant temporary access to test the tutorial without requiring a permanent tackle unlock. Make the touch action generous without allowing interaction through a pillar. A successful stop secures the runner. Verify recovery of the same stolen gear before rewarding **Sprint-Tackle & Stamina Upgrade** and advancing to M03. No extra cash is specified.
- Tune lead, speed, loss grace, encounter boundary, tackle window and stamina together. Require an achievable intercept before escape with starter stamina on keyboard and touch. Compare acceleration and stopping distance against the current 8 m/s sprint. Do not derive a time limit from the probe.

## What the current game supplies

| Existing source | Reuse | Missing work |
|---|---|---|
| [Pigeons](../../../src/pigeons.ts), [main loop](../../../src/main.ts) | Seeded homes, instancing, motion reduction, walking and running alarm responses | Public scatter affects all groups. Add a scoped command, cause and completion evidence. Keep the ambient loop independent. |
| [Pedestrians](../../../src/pedestrians.ts) | Seeded looks, walking rigs, route sampling and clearance | Add attempt-owned tourist, witness and runner roles, controlled reactions, locomotion transitions and gear ownership. Ambient walkers do not establish panic or a chase result. |
| [Traversal](../../../src/traversal.ts), [portal transforms](../../../src/portalStairs.ts) | Continuous movement, radius 0.32 m, ground and static colliders, existing parked bicycles | Add swept checks for two actors, live obstacles, stop animation, stamina and line-of-sight checks. Travel time is sensitive to steering. |
| [Actions](../../../src/input.ts), [walk](../../../src/walk.ts), [camera](../../../src/follow.ts) | Keyboard sprint, touch pad, interact, mouse aim and shoot intents, reversible encounter handoff | Register mission permissions, touch aim and stop prompts, camera ownership and restoration. Input binding alone proves no objective. |
| [Lighting](../../../src/lighting.ts), [session](../../../src/generative/session.ts) | Existing transitions, staging and cleanup patterns | Author Bright Day and Sunny Afternoon profiles. Check lighting and dry conditions explicitly. Existing dawn and cloudy afternoon presets are insufficient proof. |
| [Prototype saves](../../../src/progression/storage.ts), [pilot ledger](../../../src/generative/mission/pilot.ts) | Validation, bounded reads, handling storage denial | Build a separate campaign transaction and checkpoint schema. Never reuse Part keys, pilot flags or a debug jump as campaign progress. |

## Event and save contract proposed for review

Pin the city, pack and content versions and seed before setup. Validate all handlers, prices, capabilities, resource IDs and anchors. Prepare off-scene, then acquire the snapshot and enter the trigger. If preparation fails, dispose the candidate and leave exploration unchanged.

Use simulation ticks and ordered event IDs scoped by city, campaign slot, mission, attempt and actor. First verify source and stage. Deduplicate transport IDs and also deduplicate semantic outcomes by home or gear ID. A cancelled attempt rejects queued effects. For the same tick, apply witness and patrol evidence before M01 settlement. For M02, compare swept intercept and escape times, with an exact tie provisionally favoring valid contact. Reject all further stops and escape after securing the runner.

Persist the reward ledger, cash, unlocks, heat, gear outcome and next safe checkpoint as one validated campaign record. Key irreversible grants by campaign and reward ID across attempts. On replay keep the prior ledger and prevent repeat grants. Restore the latest committed boundary on interrupted saves. Preserve unfamiliar versions. When writes are denied, retain the validated result in memory and signal that it will not survive reload. Never serialize shot cameras, transient loans or live actors.

On every exit, revoke only attempt grants, preserve permanent equipment, release actors, colliders, callbacks and input, and restore the previous lighting, camera and cursor. Reset held actions before restoring movement. Cancellation cannot commit pending objectives. Define separately how provisional heat rolls back on failure before balancing.

## Verification performed on 6623b40

From the root with the locked dependencies installed, run

```sh
node tasks/evidence/SZ_14/check.mjs | diff -u tasks/evidence/SZ_14/results.json -
node --test tests/pigeons.test.mjs tests/input.test.mjs tests/progression.test.mjs
```

The probe used the real simulation and traversal modules. Each fresh walk alarm scattered only the corresponding group. An immediate pair of global scatters returned 30 then 0. The 222.243 m polyline agreed with the pedestrian distance sampler. Samples every 5 cm or less had ground support. Minimum sampled clearance beyond one player radius was 0.630 m near (70.45, −71.8). A negative control straight across the fountain hit the barrier. All eight forward and reverse trials at 15, 30, 60 and 144 Hz reached every waypoint within 2 cm. The simulated sprint controller slowed at each point and took 33.23–33.86 seconds. All 27 focused existing tests passed.

This checks static placement and approach feasibility. The runner, active witnesses, paired motion, device budgets, visibility from the chase camera and actual campaign saves remain untested. No runtime change, browser benchmark or physical-device result is claimed.

## Acceptance scenarios for implementation

| Scenario | Expected result |
|---|---|
| Unsupported behavior, unknown city, missing target or malformed payout | Reject before actors, weather, storage or camera change. |
| Walk through four homes, tremor, return and landing | Zero credited groups. A subsequent authorized action can still earn credit. |
| Repeat one group under a different event ID, stale shot after retry, final shot and panic together | Only distinct authorized groups count. Finish once, award base payout only on panic. |
| Clear quietly and replay, patrol detects an action, cancel after accepting | Verify clean and detected outcomes separately. No repeat payout, no permanent trial loan. |
| Reload immediately before and after M01 settlement | Restore pre-job or M02-ready with exactly one grant. Reject a second M02 start while active. |
| Skip the theft, lose sight at a pier, reacquire, run out of stamina | One runner and one item. Short occlusion is recoverable. No permanent stamina upgrade yet. |
| Attempt through a wall, stop near a pedestrian, both stop inputs on the same tick | Reject unsafe contact. Admit one valid stop. No reward until the correct item is recovered. |
| Escape, retry, complete each route to recovery, replay | No carryover of the failed runner. Both resolutions lead to the same single M03-ready grant. |
| Pause, blur, abandon, denied storage, stale async callback | Restore the ordinary world, suppress stale input and preserve unrelated saves. |
| Combined QA_05 run | Normal desktop and touch controls, Spanish and English, reduced motion, wet/dry transitions, full camera and collision sweep, WebGPU and WebGL 2, physical-device costs and pilot/tour regressions. |

## Proposed work split after gates

These are proposals only. The coordinator must create and reserve separate cards before dispatch. Hold runtime implementation through QA_28 and SZ_01. Freeze the capability names, coordinate units, tie rules and transaction contract before parallel work.

| Sequence | Suggested owner and paths | Handoff |
|---|---|---|
| 1A | Codex, GEN_20 reserved graph, bridge and checkpoint files | Typed evidence, attempt invalidation, replay and atomic grant tests. Own scenario data. |
| 1B | Iris, SZ_02 reserved capability and profile files | Reversible access, lighting, heat, camera and inventory tests. Supply a fake world for graph tests. |
| 2A | Iris, proposed `src/encounters/flock/`, `src/pigeons.ts`, `tests/flockEncounter.test.mjs` | Scoped flock responses and civilian evidence using injected actor queries. No world wiring. |
| 2B | Codex, proposed `src/encounters/pursuit/`, `tests/pursuit.test.mjs` | Chase progression, occlusion, safe stop and recovery using supplied routes and collision queries. |
| 3 | Coordinator, split actor and presentation integration before reserving `src/main.ts`, `src/walk.ts`, input, cameras and resident files | Integrate one adapter at a time. SZ_03 still requires GEN_20, SZ_02 and CORE_05. Serialize GPU checks and complete QA_05 before later rollout. |

Before final content approval, confirm the M01 equipment choice, reward amounts and bonus stacking, encounter density, the M02 disable presentation and whether recovery is automatic or prompted. Keep these in city policy so the same handlers can serve another instance.
