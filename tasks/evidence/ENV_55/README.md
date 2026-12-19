# ENV_55 • Mercaderes to Colón

[Route and credits](../../MERCADERES.md) · [Original photo catalogue](../../../references/mercaderes/README.md)

The old rail at X 180.4 is gone. The player can cross Jerusalén, Rivero and Peral, turn into six named side streets and return to the plaza. Each arm continues visually beyond its rail. At X 549.1 the last rail leaves Colón's axis 5.2 m beyond the boundary. The background now ends at X 634. An earlier capture showed the old eastern backdrop passing through block two at X 230. A regression ray hit it twice before the fix and now clears the street.

## Visual review

| View | Before | Open route |
| --- | --- | --- |
| East toward Jerusalén | [Rail](views/before-verified-gpu-0-115east.jpg) | [Crossing](views/verified-gpu-0-115east.jpg) |
| West toward the plaza | [Morning](views/before-verified-gl-0-65west.jpg) | [Morning](views/verified-gl-0-65west.jpg) |
| Second block | Outside old limit | [Corrected sightline](views/verified-gpu-0-135east.jpg) |
| Rivero | Outside old limit | [North](views/verified-gl-0-Rivero.jpg) · [Rain](views/verified-gpu-4-Rivero.jpg) |
| Peral | Outside old limit | [Dusk](views/verified-gl-2-Peral.jpg) · [West](views/verified-gpu-4-383west.jpg) |
| Colón | Outside old limit | [Limit](views/verified-gpu-0-Colón.jpg) · [Looking back](views/verified-gpu-2-480west.jpg) |

The two dark drainage lines and pale paving carry the eye east across the junctions. The return retains the Cathedral sightline nearer the plaza. Wet paving picks up the shop lamps well into block four. The side streets are darker, with fewer visible fixtures. The [Piérola photograph](../../../references/mercaderes/pierola.jpg) shows a chamfered corner, delicate wraparound iron balcony and deep eaves. The current square corners and repeated timber galleries miss that silhouette. ENV_56 should vary the properties and resolve those details. Beyond the rails the background is deliberately shallow. Widths and heights remain estimates. The street is sparsely populated until ENV_57.

## Traversal and bicycle compatibility

- The existing CORE_13 rider keeps its controls, surface rules and parking. No new bicycle routes or parking were enabled. The ENV_53 cycle centre at X 186.8 sits 1.7 m east of the road axis. The dashed edges enclose a clear 1.5 m strip. The existing bicycle simulation crossed both ways at the centre and 42 cm each side. Iris owns the separate QA_21 rides.
- The south gallery locations at X 238.6, 260.1 and 481.1 have closed grilles. No level change or public entry is assumed.
- The movement tests run along both strips and the centre, return through the old closure, jump into the terminal barrier and orbit the camera. The expanded perimeter flood tests connected gaps. The six arms have independent checks for names, collision, paving heights, rainfall and retreat.
- Camera range is 42 km. Local fog still softens distant buildings. The scene uses the existing nearby camera and tour behavior. No new tour stops, resident routes or minimap were added.

## Measurements

[Capture script](views.mjs) · [Geometry counts](geometry.mjs)

Headless Chrome at 960 × 600, seed 33, 68° field of view and low texture mode. Matched cameras at 15, 65 and 115 m on f8a6117 and the extension, plus both directions at 135, 235, 259, 359, 383 and 480 m on the extension. Each set includes morning, dusk and wet night. Baseline uses the bicycle controls merge. Production size compares against ffbf70b including Iris's later animation changes. The review server prebundles Three.js with its addons to avoid duplicate shader stacks observed in the initial development capture. No shared server settings changed.

Run `node tasks/evidence/ENV_55/views.mjs verified-gpu . gpu`, substituting `gl` for `gpu` for the fallback. Use the tag `before-verified-gpu` with an archived baseline root. The `trace-gpu` and `trace-gl` tags produce three fresh-page runs each. The first visit follows 5.5 s of spawn preparation. The second repeats the same camera placements on the same page. This measures abrupt changes in Caminar, separately from continuous traversal tests.

| Block | Stone and glass array bytes | Triangles |
| --- | ---: | ---: |
| 1 | 6,277,132 | 73,000 |
| 2 | 7,041,456 | 82,206 |
| 3 | 6,654,880 | 78,866 |
| 4 | 7,678,784 | 89,396 |

Shared signs and textures are excluded from these geometry counts. The 31-file production build grew from 27,314,363 to 27,316,227 bytes. JavaScript at gzip level 6 grew by 805 bytes. All four blocks use existing local assets. No per-block downloads or physical phone measurements.

[WebGPU baseline](views/before-verified-gpu.json) · [WebGPU extension](views/verified-gpu.json) · [WebGL 2 baseline](views/before-verified-gl.json) · [WebGL 2 extension](views/verified-gl.json)

Both renderers completed the 168 captures without logged errors. The static samples peaked at 16.8 ms. At station 65 facing east the morning view grew from 28 draws and 102,894 triangles to 40 draws and 370,338 triangles. The long sightline keeps all four blocks visible. This increase is significant even with a capped headless frame rate. The WebGPU rain switch peaked at 16.8 ms, WebGL 2 at 49.9 ms. Both baselines peaked at 33.4 ms.

### Moving camera

[WebGPU keyboard run](views/walk-gpu.json) · [WebGL 2 keyboard run](views/walk-gl.json)

Using Shift + W, the player ran across the former rail at X 180.4, from X 160 to 200 and back. Both renderers showed a 100 ms maximum gap on the outbound leg and 16.8 ms on return. The 95th percentile in each direction was 16.8 ms or less. The outbound render callback itself peaked at 7.5 ms on WebGPU and 8.3 ms on WebGL 2. The measurements do not establish the cause of the longer frame interval.

| Three fresh Caminar sessions | First east view | First instant west turn at Colón | Repeat visits, worst |
| --- | --- | --- | --- |
| WebGPU [1](views/trace-gpu-0.json) [2](views/trace-gpu-1.json) [3](views/trace-gpu-2.json) | 100 / 100 / 100 ms | 66.7 / 66.6 / 66.6 ms | 16.8 ms |
| WebGL 2 [1](views/trace-gl-0.json) [2](views/trace-gl-1.json) [3](views/trace-gl-2.json) | 100 / 99.9 / 99.9 ms | 266.6 / 100 / 100 ms | 16.8 ms |

### Investigation of the first-turn pause

The WebGL 2 trace exceeded the 100 ms review threshold. To isolate the change, we repeated the same camera sequence at X 175 with Chrome CPU sampling on the archived [ffbf70b build](views/profile-base.json) and [extended map](views/profile-east.json), then repeated at [Colón](views/profile-colon.json). The first reversal took 233.3 and 233.4 ms at the matched position. Both recorded 119 samples in WebGL getProgramParameter, the dominant non-idle function during the turn. At Colón the profiled run reached 150 ms with 40 such samples. These results point to shader program preparation on the first westward view. Profiling adds overhead. The extension also increased profiled east entry from 116.5 to 133.4 ms. The first-view hitch remains a performance risk. Follow up on prewarming westward draws and reducing distant façade geometry before adding more detail.

To repeat, use `profile-base` with ffbf70b as the root, then `profile-east` and `profile-colon` on the current tree, all with `gl`. Use `walk-gpu` or `walk-gl` for the keyboard runs.

### Checks

The first npm test identified the wrong approach side in the all-rail test. After fixing that test, the browser traversal process stalled under default concurrency. Traversal passed 16/16 in isolation. The combined production build and full suite passed 521/521 with `npm run build && node --test --test-concurrency=4 --test-timeout=120000 tests/*.test.mjs`. Focused Mercaderes, layout, barriers and street checks passed 22/22. Board and staged scope checks passed.
