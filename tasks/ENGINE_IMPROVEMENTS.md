# Sector Zone: Arequipa — Engine improvements roadmap

> **Accepted by Rodrigo on 24 December 2026.** The board decides status and dependencies: cards ENG_01–15. Measurements restart from the present main, not from `1f8f230`. Speed tests on phones follow after the roadmaps. See also the [state of the optimizations](OPTIMIZATION.md).
>
> **Clean core.** A finished experiment leaves one version behind. Adopted: remove the old path once nothing uses it. Rejected: remove the trial's code, switch and packages, and keep the evidence.

**Completed on 25 December 2026 • ENG_01–ENG_15 • Repository baseline `1f8f230`**

[Companion roadmap — Modularization](MODULARIZATION.md)

## Direction

Keep Three.js, TypeScript, WebGPU and WebGL 2. Borrow Godot's ideas for navigation, animation blending, background loading, diagnostics and visual editing. Select each addition through a playable experiment with a measured cost and a working fallback.

**First decision:** where does the game actually lose time on a landscape phone? **First gameplay experiment:** can a resident navigate from Plaza de Armas toward San Francisco, avoid a blocked sidewalk and reach a bench without stepping through scenery?

No engine migration or mandatory WASM rewrite is proposed. Preserve the existing authored routes, player controls, mission behavior and default map while evaluating alternatives.

## Existing systems to extend

| Current implementation | Reuse and protect |
|---|---|
| `src/textureLoader.ts` | Basis WASM transcoding through KTX2Loader with a two-worker limit. Count those workers and their memory when sizing additional jobs. |
| `src/sectors.ts`, `src/blocks.ts` | GEO_09 and CORE_34 manage GPU buffer residency by block. CPU geometry and collision remain available. Treat CPU generation, GPU upload and visibility as separate costs. |
| `src/gradualDraws.ts`, `src/framePacing.ts` | Existing pipeline preparation and frame pacing. Measure first-use material stalls separately from simulation time. |
| `src/traversal.ts`, `src/pedestrians.ts`, district walker modules | Collision, ground queries and authored paths provide the control for navigation and spatial experiments. |
| `src/generative/motion/`, `src/footPlant.ts`, `src/secondaryMotion.ts` | Preserve existing contact, posture and secondary motion behavior when adding blending. |
| `src/debug/` | Extend existing statistics, placement, labels and collider views. Keep editor capabilities development-only. |

Review CORE_30–35 and the current GEN, GEO, DCC and QA cards before opening overlapping work. Coordinate residency changes with GEN_22. The implemented GEO_09 card and source take precedence over any stale roadmap link.

## Where computation belongs

| Work | Start with | Escalate only when measured |
|---|---|---|
| Input, camera, missions and UI | Main-thread TypeScript | Reduce allocations and redundant updates first. Keep input responsive. |
| Static mesh simplification and navigation baking | Offline asset pipeline | Runtime generation only when content actually changes. |
| Geometry generation, route searches and crowd planning | Batched jobs in a Web Worker | Compare an optimized JS worker with a WASM worker, including startup, transfer and result application. |
| Immediate ground and collision queries | Local spatial index over nearby sectors | Evaluate WASM for batches. Avoid waiting on a worker for each movement step. |
| GPU uploads, material compilation and first draw | Budget work across frames and reuse pipelines | A CPU rewrite will not directly remove graphics-driver stalls. |
| Large independent visual updates | Existing shaders and instancing | Consider WebGPU compute only with a tested WebGL 2 path. |

**Worker contract.** Use a versioned message with job ID, sector ID, generation revision, priority and typed input buffers. Return the same identifiers, typed results, bounds and diagnostics. Specify ownership before transferring an ArrayBuffer. Never detach the only live collision or render buffer. Discard stale results, cancel obsolete jobs, bound queues and memory, and handle unsupported modules, worker failure and teardown. Budget the final main-thread integration separately. Keep a single-threaded fallback where practical.

## P1 — Measure and prove

| ID | Depends on | Experiment and acceptance |
|---|---|---|
| ENG_01 | — | Profile CPU, GPU, memory, loading and input on repeatable routes. Identify the dominant stalls and establish budgets before trialing replacements. Deliver traces and a ranked list of causes with confidence levels. |
| ENG_02 | 01 | Implement a small worker queue around one real, cancellable job. Compare main-thread JS and worker JS with identical inputs. Stress rapid sector changes, worker termination, duplicate messages and resource disposal. |
| ENG_03 | 01, 02 | Add an isolated WASM loader and benchmark harness. Test cold and warm startup, local asset delivery, memory growth, call overhead, fallback and malformed or missing modules. Record download and worker costs. |
| ENG_04 | 02, 03 | Trial Recast and Detour on one route with locally baked walkable surfaces. Compare with authored routes. Check avoidance, replanning, steps, crossings, slope limits, a blocked entrance, unreachable destinations and final bench alignment. |
| ENG_05 | 01, 03 | Compare Rapier and Jolt with current movement in the same small scene. Include curbs, walls, stairs, bicycle contacts and movable props. Compare fixed-step stability, contact errors, CPU, memory and startup. Adopt at most one library, and only for demonstrated needs. |
| ENG_06 | 01 | Compare a simple TypeScript grid or other spatial index against existing collision queries. Replay walking and riding paths in both directions. Match blocker IDs, ground and corner behavior within agreed tolerances. Reject gains that introduce missed contacts. |
| ENG_07 | 01 | Test offline meshoptimizer on one building and one repeated street asset. Compare download bytes, decode time, GPU buffers, draws, visual seams, silhouette and LOD transitions against CORE_35. Keep collision stable. |

Dependencies in the tables use the ENG prefix. Priority describes the investigation order. Adoption remains a separate decision. ENG_06 and ENG_07 can run independently of the WASM experiment after profiling.

## P2 — Improve gameplay and authoring

| ID | Depends on | Experiment and acceptance |
|---|---|---|
| ENG_08 | 02, MOD_02 | Move one measured runtime geometry workload to a worker. Compare prebuilt, synchronous and worker outputs. Test approach, retreat, re-entry and rapid travel. Preserve content IDs, collision availability, material reuse and fallback. Use ENG_03 only if comparing WASM. |
| ENG_09 | 01 | Prototype a declarative animation graph with locomotion, upper-body aim and procedural foot and hand placement. Replay standing, walking, sitting, interrupted sitting, mounting and aiming. Check continuity, root height, planted feet, weapon alignment and reduced motion. |
| ENG_10 | 01, MOD_02 | Define ownership for scene creation, activation, suspension, unloading and cancellation. Reuse GEN_05 and align with MOD_06. Repeat failed and successful mounts. Verify no leaked controls, lights, subscriptions, workers or mission state. |
| ENG_11 | 01 | Add a development-only profiler view for frame percentiles, worker queue, material preparation, sector residency, collision counts and resource growth. Verify diagnostics stay out of ordinary play and measure profiling overhead. |
| ENG_12 | 10, 11 | Extend the existing editor with selection, transform handles, property editing, collision overlays and undo/redo. Export a validated definition patch and reload it in a clean session. Preserve stable IDs. Do not write into production content automatically. |
| ENG_13 | 04, 06, 10 | Add destination selection, safe local avoidance and simulation detail by distance. Test narrow sidewalks, bench reservations, crossing traffic, stair-free alternatives and recovery from deadlocks. Compare several crowd sizes and keep authored mission actors deterministic. |

## P3 — Specialized acceleration

| ID | Depends on | Experiment and acceptance |
|---|---|---|
| ENG_14 | 01, 11 | Prototype WebGPU compute for one measured visual workload such as rain. Compare GPU time, frame pacing, transfers, visual quality and battery impact where measurable. Retain WebGL 2 behavior, indoor rain exclusions and reduced motion. |
| ENG_15 | 03, 11 | Consider custom Rust/WASM only for a remaining CPU hotspot. Compare optimized TypeScript, a maintained library and custom code on the same fixtures. Require end-to-end improvement, reproducible builds, license review and an identified maintainer. |

## Benchmark protocol

Use the same revision, camera path, seed, crowd count, weather, viewport, resolution scale and quality tier for each A/B comparison. Record any intentional differences. Save traces and a short critique under `tasks/evidence/ENG_XX/` after the card is claimed.

| Scenario | What to inspect |
|---|---|
| Cold launch and return visit | Compressed transfer bytes, initialization, time to playable control and first input response |
| Plaza → passage → San Francisco → return | Worst frame and place, pipeline preparation, upload bursts, missing geometry and collision |
| Dry → rain → dry near the Cathedral | First wet frame, transition continuity, shader stalls and dry interior |
| Walk and cycle through a busy crossing | CPU time, nearby blockers, frame pacing, camera stability and contact correctness |
| NPC detour and bench arrival | Route success, solve latency, recovery, visible sliding and final seat height |
| Repeat sector entry, cancellation and unloading | Live workers, queue depth, CPU and GPU memory estimates, stale results and retained objects |

1. Compare the existing implementation with the candidate behind an opt-in switch. For WASM, include a JS worker control so moving work off the main thread is measured separately.
2. Run alternating trials, starting with five matched pairs per scenario. Separate cold starts from warmed runs. Increase samples if noise obscures the difference. Report sample sizes, median, p95, p99, worst frame and frames exceeding the selected budget.
3. At 60 fps the entire frame has about 16.7 ms. At 30 fps it has about 33.3 ms. Allocate a share to each subsystem after measuring the current build. A refresh-rate cap can conceal extra GPU work.
4. Test WebGPU and WebGL 2 where supported, plus representative physical phones in landscape. Record browser, OS, device, thermal conditions and missing measurements. Label headless results separately. Never invent a GPU time or phone result.
5. Confirm rendered output, route behavior, saves, input and mission transitions. For runtime changes run the [checks for one card](../AGENTS.md#tests) and repository board and scope checks. Compare failures against the pinned control.

## Adoption rule and rollback

Before each experiment, declare the user-visible target, allowed regressions, memory and download ceilings, correctness checks and fallback. Compare total cost including initialization and data transfer.

- **Adopt** when the benefit exceeds measurement noise, correctness holds, budgets pass and the fallback works.
- **Hold** when device evidence is missing, results are mixed or the change adds unresolved risks.
- **Reject** when the simpler control wins, the gain is immaterial or the maintenance burden is unjustified.

Keep experiments off by default. Verify rollback by disabling the switch, cancelling queued work, disposing worker and WASM resources, restoring the original route or renderer path and replaying the same scenario. Avoid persistent format changes during a trial.

## Reading list for investigation

- Godot's [AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html), [navigation agents](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationagents.html) and [background loading](https://docs.godotengine.org/en/stable/tutorials/io/background_loading.html)
- [Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) and [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js)
- [Rapier](https://github.com/dimforge/rapier), [Jolt Physics JS](https://github.com/jrouwe/JoltPhysics.js), [meshoptimizer](https://github.com/zeux/meshoptimizer) and [Manifold](https://github.com/elalish/manifold) for a future offline geometry study

These are candidates. Review current versions, browser compatibility, licensing, distribution requirements and maintenance before adding dependencies.

## Coordinator handoff

Start ENG_01 alongside MOD_01. Choose the next experiment from the measured bottleneck. If simulation is already inexpensive, prioritize a navigation quality trial or first-draw improvements over a rewrite. Keep worker transport private and agree with MOD_02 on plain data and typed buffers. A negative experiment is a valid completed study.

These IDs are proposals. Reconcile them with the board, reserve paths and commit assignments before implementation. This roadmap changes no runtime defaults.
