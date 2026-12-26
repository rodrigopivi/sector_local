# CORE_54 — The first car on Calle Moral

26 December 2026. Control 43e0c4bc. Laptop, Chrome with Metal, High, 1440 × 900 at 2×. No phone. First visits can only be imitated here. These numbers measure ordinary starts, with a persistent local browser profile per renderer. La Marina remains dark at night and its road stays dry in rain. The first turn can still hitch for about 0.2 s.

## Diagnosis

[Trace](long.jsonl) rows are relative to the first controllable frame. In the ordinary WebGL 2 build at +3,006 ms the frame took 91 ms, with two program waits of 40.5 and 41.4 ms. [Trace build](trace.mjs) logs material, object path and whether the call was asynchronous. It found the same pair on both renderers, under Calle Moral, at +2,948 and +2,989 ms on WebGL 2 and +2,997 and +2,999 ms on WebGPU. The latter submits the work quickly but still shows a 47 ms gap.

The hatchback in src/sanFrancisco/traffic.ts has exactly two MeshBasicMaterial children. They are the **lamp lenses** (vertex colours, material 1780) and **contact shadow** (transparent plane, 1783). The car can arrive even if the player never walks. Waiting for an actual step to prepare the street therefore misses both. Submit the car once alongside the plaza, restore simulation visibility immediately and wait for completion before play. The tests exercise pending and failed requests.

The initial fix removed the car spike but WebGL 2 still took over 50 ms in the opening frames. The texture trace showed the resident atlases arriving then. The first scheduling experiment ('after') began decoding at stage 7, too late for a warm start.

## Timing protocol

The outer gap is the interval between consecutive page callbacks measured with performance.now(), including all work between callbacks. Start at QA_35's first controllable frame and keep every interval that begins in the first 10 seconds. The five longest per launch and frame counts are in [measure.jsonl](measure.jsonl). Control time includes the first callback's work. No pauses were subtracted.

## What changed

- Stage 5 starts the crowd after the plaza has installed open doorways. Both atlas uploads can overlap loading. A failed plaza releases the crowd. On WebGPU, issue the first picture and let the crowd read the camera while waiting for the device, with zero simulation time.
- On desktop WebGL 2, space initial bodies across frames and give the first three frames to ordinary residents before inviting the visitor. The existing paced mobile branch takes precedence. The normal render loop picks up new paving without a second draw. A paused game still gets an explicit redraw.
- A startup CPU profile found many samples inside the café floor's ray and box test. Eliminate temporary arrays inside the loop without changing any slab calculation. A Node comparison of the café and shop took about 213 + 62 ms before and 28 + 16 ms after. This isolated check is illustrative. Tests compare every byte via the two pre-change digests. Production scripts grew 496 bytes in total.

## Earlier trials

All observations are retained. The name 'final' in the raw log was an intermediate candidate. 'early', 'view', 'parallel', 'stagger' and 'split' varied the crowd launch order. Alternating builds produced mixed warm and cold starts, even with separate profiles. In rounds 21–25 the WebGL 2 control had three short starts and the candidate had two. WebGPU also showed early gaps up to 70 ms. Consecutive starts still missed the limit, so this version was rejected. [Its images](pictures.json) matched.

'paced' and 'overlap' tested concurrent loading. 'five' passed frame timing but cost 130–182 ms of startup and [changed WebGL paving](five.json). The separate paving uploads were removed. 'direct' skipped character preparation and was rejected. 'floor' recovered startup time and [matched the pictures](floor.json), but opening WebGL frames still ran long. 'later' postponed the visitor. 'spread' also spaced out the initial crowd. 'ready' applies the latter scheduling only to WebGL 2, preserving the WebGPU and touch paths for initial body creation. Two WebGL starts still had early spikes. [The first WebGPU view](ready.json) also differed in 790 pixels. A prior trace showed a late synchronous Rostro program. 'stage' moves the same stage 7 browser yield until after creating the player, giving its texture a chance to finish before compilation. There is no new wait for a file. The production output of the scheduling experiment and the final source matched byte for byte. The trace does not prove that every early spike came from the face.

## Reproduction

In an isolated task checkout build 43e0c4bc and the candidate with Vite into qa-output/CORE_54/before and stage respectively. Run series.sh in the shared serial queue on AC power without players. It uses the QA_35 probe and a separate persistent Chrome profile for each build and renderer. Each series starts with one primer, then five consecutive launches. Controls are rounds 61–65 and the candidate 121–125. The control series was retained across subsequent trials. Keep production frames separate from traces and frozen images. The timing probes measure local browser starts, not network downloads. Copy the resulting measure.jsonl beside summary.py and run it with Python 3. Run pictures.mjs with Node for frozen comparisons against the same revision. For diagnosis run trace.mjs on the control then pass long webgl trace 0 to run.mjs, then repeat with webgpu. Trace rounds 1 and 2 are scheduling experiments. rounds.sh records the earlier alternating protocol.

## Results for the shipped schedule

Longest frame in each ten-second run, in milliseconds. Startup is median time to control, also in milliseconds. The first launch of each group is a primer. The labels below match the raw rows.

| API | Group | Startup | Longest frames |
|---|---|---:|---|
| WebGL 2 | before 61–65 | 4165 | 82.4, 88.6, 82.8, 85.5, 80.1 |
| WebGL 2 | stage 121–125 | 4119 | 38.1, 36.9, 38.2, 37.3, 38.2 |
| WebGPU | before 61–65 | 4047 | 67.2, 65.9, 67.1, 68.5, 67.5 |
| WebGPU | stage 121–125 | 4017 | 52.9, 41.6, 44.5, 45.9, 46.4 |

The 52.9 ms outlier was 62 ms into control, not near the car. We scheduled one additional full set in reverse renderer order on the same build. No evidence of startup regression. These small median differences are within normal variation.

[All twelve controlled images](stage.json) match pixel for pixel. The plaza path, people, church, corner shadows and cobbles remain continuous in the matched daytime views. This verifies the frozen scene, not crowd arrival timing. Type checking passed. npm test passed 1,399, skipped 7, no failures.

| Confirmation | Group | Startup | Longest frames |
|---|---|---:|---|
| WebGPU | stage 131–135 | 4040 | 46.7, 43.2, 41.5, 46.1, 40.9 |
| WebGL 2 | stage 131–135 | 4142 | 38.5, 39.1, 39.4, 38.7, 37.8 |

All ten confirmation starts passed the 50 ms target. Across both sets 19/20 passed. The measurements cannot guarantee that no launch will ever stutter.
