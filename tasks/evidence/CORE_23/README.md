# CORE_23 · Loading and streaming plan

**Recommendation.** First make launch recoverable and keep the active lighting configuration stable. Next test a smaller local environment and bronze preview. Defer distant street detail only after separating it from traversal and shared lighting. The present build fits the transfer budget, but an optional visual asset can prevent movement and an already loaded material can still stall on first use.

Planning revision 9f86ea0, same game as 8d6ece3. No changes to the runtime, QA_28, asset licenses or release gates. [Per-file inventory](inventory.md) · [WebGPU](gpu.json) · [WebGL 2](gl.json) · [Repeat](gl-repeat.json)

## What users can do today

Headless Chrome 159.0.8154.110, local Vite production preview, 960 × 600, fresh contexts, direct walk with the feet audit. Times are navigation to the first observed movement over 1 cm after pressing W. The test waits for the walk control and then presses the key. This is a reproducible upper bound on input readiness that includes automation delay. It does not time the physical display. Transfer counts sum navigation and same-origin Resource Timing transferSize entries completed by that observation. In-flight bytes are excluded. Check the settled totals as well. These totals can differ from CDP accounting.

| Case | WebGPU ms | WebGL 2 ms | Bytes by move, both | Observed result |
|---|---:|---:|---:|---|
| Low | 3,129 | 9,630 | 20,557,288 | 21 requests including document |
| High | 3,035 | 3,672 | 24,968,427 | 27 requests, paving upgrade completed by observation |
| Low, residents.bin delayed 3 s | 2,904 | 3,418 | 16,523,916 | Movement before file completion, crowd later ready, settled 20,557,288 |
| Low, HDR aborted | — | — | — | Plaza unavailable, footer asks for page reload |
| Low, residents.bin aborted | 2,871 | 3,467 | 16,523,916 | Movement works, residents report failed |
| High, packed paving aborted | 3,077 | 3,743 | 23,729,282 | Movement works, preview retained |

Three more WebGL 2 Low starts took 3,899, 3,683 and 3,714 ms. Keep the original 9,630 ms outlier. In that run the HDR transfer finished at 684 ms but the residents request began at 8,650 ms. The gap warrants CPU, upload and pipeline tracing before assigning a cause. The other launches are single observations. They cannot establish a speedup, percentile or mobile result. No external HTTP requests, unsolicited pilot requests or uncaught page errors were observed in these direct-walk probes. Blocked resources intentionally exercised handled errors. No successful in-game retry exists for the failed HDR in this study.

## Cost and dependency map

- **Boot.** [main.ts](../../../src/main.ts) starts the renderer. The ordinary route skips the opt-in pilot. Pilot mode resolves the pack before selecting the storefront. Keep this branch opt-in. The JS shell is about 0.41 MB transferred with local compression. Disk total is 27,414,338 bytes across 38 files including notices and optional content.
- **Plaza.** [plaza.ts](../../../src/plaza.ts) generates slab maps, awaits sillar, JPEG street preview and skyline together, then garden resources. The garden supplies trees and furniture to district builders. The current San Francisco, Santa Catalina, cross-street and Mercaderes groups are built eagerly. Visibility tests and later draw preparation do not avoid this construction. District lamps feed common paving materials. Split their descriptions before deferring geometry, otherwise the road could lose light pools.
- **Fountain.** [fountain.ts](../../../src/fountain.ts) awaits bronze maps and HDR. Together they transfer 9,032,051 bytes, about 44% of Low. The HDR also sets scene.environment and feeds the water and bronze. Replacing the fountain alone would not remove this dependency. Trial a local, compatible lower-resolution environment and bronze set using the same material slots. Preserve the silhouette, local reflections, exposure and color space. Validate before swapping the whole set. These bytes are an opportunity ceiling, not a predicted saving.
- **Walking and crowds.** The existing character pass includes color and shadow preparation. [Pedestrians](../../../src/pedestrians.ts) request body data and two atlases concurrently, then assemble residents incrementally. Faces and clothes alone represent about 69.3 MiB as mipmapped RGBA8 despite only 1.42 MB of transfers. The binary adds 4.03 MB on the wire. Delaying only that binary still requests both atlases. Keep the player and collision active without crowds. A required encounter must await a usable actor or explicitly return to exploration.
- **Deferred paths.** [High paving](../../../src/textureLoader.ts) fetches KTX2 maps and decoder after the first scheduled frame. It already disposes partial results. Current High is a paving setting, not a universal quality tier. [Rain](../../../src/rain.ts) is imported on demand and yields during generation. Keep the dry route free of rain downloads. Preserve the existing wet and dry material replacement together. Street preparation begins after walking and Mercaderes skins after the east approach and resident readiness. Inspect interrupted work because a started flag alone cannot prove completion.
- **Memory limits of this audit.** The inventory sums one allocation per image at the stated format. It includes both paving tiers even though preview maps are released after replacement. Low image estimates total about 147 MiB before generated maps. The procedural slab trio adds about 16 MiB. High KTX2 at 8 bits per pixel with mipmaps would take about 4 MiB instead of the 16 MiB uncompressed estimate. Count both sets during swaps. These figures exclude decoded CPU copies, geometry, skeletons, lighting prefilters, render targets, shader programs and temporary allocations. Instrument these independently before setting a device memory cap.

## Proposed contract for CORE_05

1. **Observe first.** Record navigation, shell visible, dependency fetch, decode, CPU construction, upload submission, pipeline completion, first controlled frame and first movement separately. Tag backend, effective quality, region, content revision and attempt. Log both the currently usable tier and requested upgrade. Never equate fetch completion with readiness.
2. **Launch the safe view.** Validate local manifests and register the always-available fallback first. Pin input, camera, safe spawn, walkable ground, collisions, boundaries, player and the minimum visible plaza. Retain landmarks and silhouettes seen from the default tour. Use existing small paving, stable lighting and cheap replacements for nonessential detail. Prewarm a controllable frame before dropping the loading layer. Do not expose a blank street or remove colliders while walking.
3. **Prepare nearby detail.** Resolve region dependencies from the city catalog. A request carries region ID, dependency IDs, priority, quality, estimated bytes, deadline and cancellation generation. Use a bounded queue with three priorities. Schedule visible or required work first, imminent neighbors second and optional improvements last. A required task can supersede speculative work. Start with one expensive decode or upload batch per frame. Slice CPU builders at natural boundaries and check the frame budget between slices. A single large synchronous builder needs subdivision.
4. **Predict movement.** Combine the visible camera footprint with player position and measured horizontal velocity. For each accessible street exit estimate seconds to cross using distance along the route divided by speed toward the exit. Start preparation when this falls below measured p95 preparation time plus a safety margin. For example, a provisional 2 s horizon at 8 m/s reaches 16 m ahead. Use actual bicycle speed and heading, including reverse. At rest use camera visibility and adjacency. Keep the previous region through a short reversible grace interval. Reprioritize on a sharp turn. A tour jump, upper arcade view or mission cut must prepare the destination explicitly. Do not predict across walls.
5. **Publish once.** Use the existing [registry](../../../src/generative/resources.ts) and [scene session](../../../src/generative/session.ts) where their ownership model applies. Share one in-flight load per validated key. Include version and variant. Isolate renderer-specific GPU state. Keep any temporary cache as an explicit bounded lease, since the registry releases at zero references. Prepare candidates detached, validate all outputs and compile the actual light, shadow and reflection variants. Before activation check the generation, owner, device and selected tier. Swap on a frame boundary. Roll back on any failed prerequisite.
6. **Release safely.** Pin shared ground, lights and actor dependencies while any active view, reflection, region or mission uses them. Retire old residents, observers, event handlers, camera overrides, colliders, materials, geometry and GPU targets in reverse ownership order after replacement. Never dispose a borrowed texture or decoder still serving another load. Abort unused fetches, dispose late results and cancel superseded warmups. On device loss invalidate GPU-only entries and rebuild the safe view before restoring the previous tier.

## Progress, failure and quality

Use a fixed launch dependency list with named phases. Report known transfer totals and completed preparation work separately. Unknown totals get a stage label and activity indicator. Do not reset progress when a speculative task is added. Reach 100% only on the first controllable frame. Later upgrades must not take control. Keep text accessible with a status region, reduced motion, keyboard focus and large touch targets. UI_01 owns final translations.

| Failure | Player-facing response | Recovery invariant |
|---|---|---|
| Essential shell, missing spawn or invalid ground | *No se pudo preparar la plaza. Reintentar* | Keep input suspended. Retry only the failed dependency chain under a new generation. If the shell itself is missing, use static HTML recovery. |
| HDR or detail map unavailable | *Usando calidad básica* | Keep the verified local fallback, offer retry, retain the previous material if replacement fails. |
| Crowds missing | *Preparando personajes* then an explicit failure and retry action | Permit ordinary walking. Do not start an encounter with a missing participant or grant its reward. |
| Rain or High upgrade fails | Preserve previous setting and show available quality | Revert the requested toggle, allow another attempt, release partial maps and preserve the dry interior. |
| Route change or restart during retry | Dismiss the old request without an error prompt | No stale callbacks, duplicate actors or old lighting. Preserve the last compatible campaign checkpoint. |

Bound automatic retries for transient network errors to one initial retry with backoff. Stop retrying malformed content and unsupported codecs until the version or fallback changes. Offer manual retry after connectivity returns. No external asset fallback.

## Budgets and rollout

The current project targets are **under 30,000,000 transferred bytes before control**, 60 fps on the reference laptop and 30 fps on a recent mid-range phone on Low. All other values here are proposed starting limits for experiments. Outstanding hardware measurements must remain open.

| Proposed measurement | Laptop | Phone Low |
|---|---:|---:|
| First-control transfer warning | 25 MB | 21 MB |
| Frame interval target | 16.7 ms | 33.3 ms |
| Optional main-thread work per frame, maximum before yielding | 2 ms | 1 ms |
| Background network concurrency while moving | 2 | 1 |
| Speculative neighboring regions beyond visible ones | 2 | 1 |

Use spare frame time only. Pause upgrades when frames miss budget. Begin by testing automatic High to Medium after three consecutive two-second windows over target in active gameplay. Exclude background tabs, loading and pauses. Require at least 20 seconds of stable headroom before considering an upgrade. Respect manual quality limits. Trial Medium with preview paving and reduced distant detail, keeping traversal, actors needed for objectives, weather readability and input intact. Tune against matched camera motion before deciding tier contents. Report p50, p95 and worst intervals and upload bursts separately. Investigate repeatable regressions, especially any new gap above 100 ms. Require steady owned counts after warmup over five identical out-and-back loops.

**Keep QA_28 on hold.** Iris's branch at `6e27f2f` reports a first-pedal gap of 83–417 ms and a WebGL 2 first-greeting gap of 200–233 ms. The pilot creates a shared point light, initially at zero intensity. The review identifies it as the likely pipeline issue. This is separate from transfer and these direct-walk probes did not reproduce the pilot. Before adopting the framework, trial a keeper-only material adjustment that preserves the scene light count. Compare face readability in daylight and night. Rerun Iris's ride, cold greeting in both orders, jumps and cleanup on the same controls. Do not mask the stall by delaying input or changing thresholds.

### Proposed sequence after prerequisites

- **First, resolve QA_28 separately.** Keep UI_01 and QA_28 as CORE_05 prerequisites. Reserve actual implementation files only once ownership is agreed. The following are suggested task boundaries.
- **Loading status and retry.** One owner handles main boot, renderer readiness, telemetry and accessible controls. Test delayed, failed and malformed essential dependencies, repeated clicks, offline recovery and stale cancellation. Confirm no external requests or uncaught errors.
- **Material fallback.** One owner handles fountain, shared environment and texture adapters. Compare full and fallback states from the same fountain, distant arcade, Cathedral interior and wet street poses. Test a failed HDR, partial KTX set, interrupted rain and quality swaps in both directions. Review any new local asset's rights, bytes and memory.
- **Regions and ownership.** Separate district descriptors and lighting from mesh construction. Preserve existing ground and navigation. Integrate one street at a time through a single owner of plaza.ts. Exercise plaza to San Francisco, Mercaderes reversal, Santa Catalina links, the SL_14 chase path, upper tour jumps, bike reverse and fast weather toggling. Reject empty views, duplicate shadows, actor pops and rising resource counts.
- **Quality and acceptance.** Test manual Low, Medium, High and automatic downgrade under sustained load on both renderers. Recheck progress on throttled networks, real devices, unsupported compression, device loss and replay. Archive matched production bytes, CPU and GPU timings, reference views and repro steps. Disable a failing stage independently and return to the previous working path.

## Reproduce

From the repository root with the locked dependencies, Node 22 and local Chrome installed, run the commands below serially. The scripts write fresh traces to ignored scratch. The inventory uses the archived samples and rejects a different request path set across backends or absent files in dist.

```sh
mkdir -p qa-output/CORE_23
npm run build
node tasks/evidence/CORE_23/start.mjs qa-output/CORE_23/gpu.json
node tasks/evidence/CORE_23/start.mjs qa-output/CORE_23/gl.json --gl
node tasks/evidence/CORE_23/start.mjs qa-output/CORE_23/gl-repeat.json --gl --repeat-low
python3 tasks/evidence/CORE_23/inventory.py | diff -u tasks/evidence/CORE_23/inventory.md -
```

The file classifier intentionally requires review when new asset families appear. Do not compare fingerprints from a later build to archived traces without regenerating the inventory for that revision. Browser timings vary. The probes test failure behavior in isolated contexts, not network throughput, recovery implementation, real hardware or sustained gameplay.
