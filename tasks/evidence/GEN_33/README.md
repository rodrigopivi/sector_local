# GEN_33 • Keeper lighting

Runtime candidate `197266f` on `f380958`. The baseline is the integrated GEN_12 pilot. See [Iris’s original measurements](../QA_28/README.md) for the light removal experiment and the adoption thresholds.

The keeper previously added a point light even at zero intensity. That changed the shader configuration for other objects, including the stock bicycle. The keeper now owns one cloned standard face material. It samples the borrowed face texture again for warm emission, capped at 0.20 at full night after 400 ms. Reduced motion applies the target immediately. Daylight and release set the contribution to zero. Clothing, crowd materials, textures and scene lighting are untouched. The clone is disposed on rollback and teardown. No new geometry, texture download or draw pass is required.

## Reproduce

Use a clean checkout with dependencies installed and Chrome available. The recorded before runs used the archived source of f380958 with the original build. The pre-pilot comparison uses 0438ec5. Run from the repository root, using fresh output directories to preserve previous results.

```sh
q=qa-output/GEN_33
for pair in pre:0438ec5 old:f380958; do
  root="$q/${pair%:*}"
  mkdir -p "$root"
  git archive "${pair#*:}" src public index.html package.json content vite.config.js | tar -x -C "$root"
  for name in assets tasks node_modules; do ln -s "$PWD/$name" "$root/$name"; done
  node node_modules/vite/bin/vite.js build "$root"
done
npm run build
node --test tests/gen_12.test.mjs tests/gen_33.test.mjs
for phase in before ride cold checks views; do
  node tasks/evidence/GEN_33/run.mjs "$phase" "$q/replay/$phase"
done
```

The runner uses the existing QA_28 harness for rides, WebGL 2 cold launches in both orders, jumps and lifecycle checks. The GEN_12 play script captures the views. Ride and jump controls run without the pilot on the same development server. Cold launches use production previews with a fresh browser per sample. Machine shader caches may persist between processes. All runs use headless Chrome. Touch is emulated. No physical device or uncapped GPU results are inferred.

## First pedal

Worst frame gap in milliseconds on first pedaling after a greeting. All paired ordinary controls were 16.8 ms. The [baseline](before/) reproduced the original issue. See [candidate runs](results/) for the three repeats per renderer.

| Renderer | Before | Candidate | Control |
| --- | ---: | --- | ---: |
| WebGPU | 300 | 16.8, 16.8, 16.8 | 16.8 |
| WebGL 2 | 450 | 66.6, 33.4, 16.8 | 16.8 |

All six candidate runs stayed below 100 ms. WebGL 2 still exceeded control twice. These runs do not establish a completely smooth first ride on every device.

The production build grew from 27,414,338 to 27,414,584 bytes, 38 files in both builds. Summed JavaScript gzip size at level 6 grew from 478,009 to 478,082 bytes.

## Cold WebGL 2 greetings

Each row is three first greetings in fresh processes, in milliseconds. Each cycle included a pre-pilot ordinary page and the current ordinary page. Reverse starts with the pilots, so the first reverse cycle follows an already warmed pilot.

| Launch order | Mercaderes | Portales |
| --- | --- | --- |
| Ordinary pages, Mercaderes, Portales | 133.4, 99.9, 99.9 | 16.8, 16.8, 16.8 |
| Portales, Mercaderes, ordinary pages | 16.8, 16.8, 16.8 | 16.8, 100, 116.7 |

Two of twelve greetings exceeded 100 ms, one in each order. Both occurred on the first pilot after an ordinary page. Timing alone cannot identify the remaining work. Completion stayed at or below 33.4 ms. The original 200–233 ms spikes are smaller, but the adoption gate stays on hold.

## Jumps and cleanup

48 rapid jumps per renderer. Worst gaps were 16.8 ms on both pilot pages versus 283.3 ms WebGPU and 350 ms WebGL 2 on ordinary controls. These development jumps deliberately overlap startup and are order-sensitive. They are not evidence that the pilot makes jumping faster. Jumping away during the conversation closed the dialog. The lifecycle probes record zero warm point lights across mount, camera handoffs and disposal. Both pilot blockers and the keeper and bicycle nodes were removed. Texture counts stayed at 60.

## Visual review

Compare the [GEN_12 views](../GEN_12/) with the [candidate](results/) at the same scripted approach and greeting. Daytime Mercaderes retains the brown jacket, framing and facial detail on both backends. Portales retains the striped shirt and alternate background on WebGPU. The new WebGL 2 Portales view matches that composition, without an archived GEN_12 WebGL 2 Portales pair. At rainy night the eyes, nose and moustache remain legible in both desktop views and the emulated touch view. The face has less directional contrast and the shoulder, hair and wall lose the original lamp spill. The storefront remains the brightest part of the shot. This is a tradeoff for local fill.

## Checks and diagnostics

Focused GEN_12 and GEN_33 tests passed 6/6. The production build and type check passed. The full npm test run passed 676/679, with the optional GNM_INPUT model check skipped, a debug menu timeout and a bicycle frame interval failure. Both files passed all 15 tests when rerun together with node --test --test-concurrency=1 tests/debug.test.mjs tests/riding.integration.test.mjs.

Scratch diagnostics are separate from acceptance. Scaling the face color instead of using emissiveMap still produced three 100 ms first greetings. A trace of one candidate greeting found a 100 ms gap without a new WebGL compileShader, linkProgram, first useProgram or PerformanceObserver long task during that interval. Suppressing the subsequent shot updates in a scratch build reduced one sample to 16.8 ms. These small probes help isolate the camera transition but do not prove a driver-level cause.

Hiding the Cathedral interior alone in scratch still left a 116.7 ms greeting. Preparing meshes in a preview shot at mount produced the same three 16.8 ms greetings as the instrumented unmodified candidate, with higher median pilot readiness time (5,975 vs 4,782 ms). Neither experiment justifies changing camera behavior or the shared scene. The temporary experiments are excluded from the release comparison.

## Independent review

Iris's QA_28 branch at fd81b86 defines a reproducible greeting failure as at least two of three gaps strictly above 100 ms for the same route and order. In the first matrix the maximum was one of three. Keep the two spikes in the review, including the exact 100 ms and near-threshold samples. This is a candidate for Phase 2, not an adoption decision. Run the independent suite against 197266f, including plain and greeted rides, eye luminance and contrast checks, cold starts on both renderers, route variants and teardown. Expect zero pilot point lights throughout. Retain the original baseline with one.

The [unchanged protocol recheck](recheck/) used 24 more launches. All twelve greeting gaps were 16.8 ms across both orders. The faster readiness times in these runs suggest warmer system caches. Retain both matrices and repeat independently on a cold machine when available.
