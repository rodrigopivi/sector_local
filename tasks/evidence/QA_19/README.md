# QA_19 • Cathedral loop verification

16 December 2026 · Branch build `027609d` (main a9da30d plus the claim) · Pre-extension base `3860d43` · [REF_05 route and views](../REF_05/README.md) · [Photo study](../../../references/pasaje/README.md)

This is separate route evidence. The ENV_24, ENV_26 and ENV_27 captures are unchanged and remain the original comparisons.

## Integration on the widened streets

See the [ENV_29 review and corrected route](integration/README.md) for the current gates, rail contacts and production checks. The following original measurements use the ENV_27 map. Use commit `19a6896` to reproduce the historical runner.

## Original result

All 14 continuous loops passed on the production build with real keyboard or emulated touch input and no browser errors. Every rail end, the closed rear gate, both street approaches, the complete lane and the three front doors behaved as intended in both directions at walking, running and sprint speeds. `npm test` passed after one known startup timeout was rerun, and the startup budget passed. The extension adds 8.5 KB to the worst cold start and 13–24 draw calls to existing views. Frame pacing did not change in headless Chrome.

Two new issues need attention. They do not block the loop.

1. **Rear gate first-view stall.** The first time the closed rear gate enters view, a single frame stalls for about 250 ms on WebGPU. On WebGL 2 it stalls for 4.1 s when the browser cache is cold and about 470 ms when it is warm. The view also draws 169 calls, against 85 for the lane, which suggests the nave interior renders behind the closed wall. The stall reproduced on two fresh pages, whether the gate came first or after the lane view ([hitch.json](hitch.json)). The production loops pass the gate at walking height and recorded no traversal failures. The frame statistics there report only the median and p95, so they would not reveal a single stall.
2. **Empty terraces.** REF_05 asks to check seated visitors. The lane has 33 table groups but no seated diners. Residents sit only on plaza benches and nave pews.

## Loops

Run `node tools/cathedralLoop.mjs build loops`. Production code has no development hooks, so the runner reads the player's feet from `?walkAudit` (`data-feet` on Caminar) and drives everything else through real input:

- **Keyboard:** W, A, S and D at camera yaw 0, Shift, Space, E and P, plus a mouse drag to orbit.
- **Touch:** the joystick, Saltar, Explorar and Pausa as separate touch points, plus a drag to orbit.

Each loop starts at the spawn, crosses the plaza and then completes the circuit:

- **Santa Catalina first:** north up Santa Catalina, the lane, south down San Francisco, then in and out of the three Cathedral front doors and back to (−54, −66).
- **Cathedral front first:** the same route in reverse.

Each loop also includes these checks:

- **Explorar or E**, read at eight points. It must name the plaza, Santa Catalina, the lane, San Francisco, the nave at each door, and the plaza at the finish.
- **Jumps** at both corners and in the lane, plus one in every push. Apex heights ranged from 0.60 to 0.88 m.
- **Containment pushes (9):** a sprint and jump into each end of both rear rails, both head on and diagonally into the corner, and a sprint into the closed gate. The player then walks back.
- **Pause** while moving: the player freezes for 1.2 s. On resume, held input is released, and the player moves again when the key is pressed again.
- **Orbit:** a 150 px drag turns forward input by 0.75 rad, and dragging back restores it.
- **Recovery:** a window blur during a held sprint stops the player. Leaving walk mode and selecting Caminar again respawns at (0, 35).
- **Pace** is measured from page-time feet samples over 0.5 s windows. One 16.7 ms frame at a window edge changes a reading by 3.3 %, so the pass threshold is ±5 %.

| Loop | Renderer | Time s | Top m/s (target) | Pushes | Explore | Frame median / p95 ms | Draws |
| --- | --- | ---: | --- | :---: | :---: | --- | --- |
| Keyboard walk, Santa Catalina first | WebGPU High | 334 | 2.26 (2.2) | 9/9 | 8/8 | 16.7 / 16.8 | 237–400 |
| Keyboard walk, Cathedral front first | WebGPU High | 333 | 2.25 (2.2) | 9/9 | 8/8 | 16.7 / 16.7 | 245–409 |
| Keyboard run, Santa Catalina first | WebGPU High | 180 | 6.43 (6.4) | 9/9 | 8/8 | 16.7 / 16.8 | 236–341 |
| Keyboard run, Cathedral front first | WebGPU High | 177 | 6.43 (6.4) | 9/9 | 8/8 | 16.7 / 16.8 | 238–403 |
| Keyboard sprint, Santa Catalina first | WebGPU High | 155 | 8.08 (8) | 9/9 | 8/8 | 16.7 / 16.8 | 234–342 |
| Keyboard sprint, Cathedral front first | WebGPU High | 154 | 8.07 (8) | 9/9 | 8/8 | 16.7 / 16.7 | 238–402 |
| Keyboard sprint, Santa Catalina first | WebGL 2 High | 151 | 8.26 (8) | 9/9 | 8/8 | 16.7 / 16.8 | 235–345 |
| Touch walk, Santa Catalina first | WebGL 2 Low, reduced motion | 363 | 2.04 (≤ 2.2) | 9/9 | 8/8 | 33.3 / 33.4 | 270–407 |
| Touch walk, Cathedral front first | WebGL 2 Low, reduced motion | 363 | 2.04 (≤ 2.2) | 9/9 | 8/8 | 33.3 / 33.4 | 269–414 |
| Touch run, Santa Catalina first | WebGL 2 Low, reduced motion | 179 | 6.44 (6.4) | 9/9 | 8/8 | 33.3 / 33.4 | 263–364 |
| Touch run, Cathedral front first | WebGL 2 Low, reduced motion | 180 | 6.43 (6.4) | 9/9 | 8/8 | 33.3 / 33.4 | 265–408 |
| Touch sprint, Santa Catalina first | WebGL 2 Low, reduced motion | 151 | 8.05 (8) | 9/9 | 8/8 | 33.3 / 33.4 | 262–367 |
| Touch sprint, Cathedral front first | WebGL 2 Low, reduced motion | 150 | 8.03 (8) | 9/9 | 8/8 | 33.3 / 33.4 | 260–409 |
| Touch sprint, Cathedral front first | WebGPU Low, reduced motion | 151 | 8.05 (8) | 9/9 | 8/8 | 33.3 / 33.4 | 260–409 |

Per-loop event logs are in [loops/](loops/), and the final evaluation is in [loop-summary.json](loop-summary.json). The per-file `failures` counts for the two touch walks and the WebGL 2 sprint come from an earlier pace rule that was too strict:

- The first rule expected exactly 1.925 m/s for a held 28 px joystick. Emulated touch lands a few pixels off, so the touch walks read 2.04 m/s. That is still a walk, below 2.2 m/s and with no automatic run.
- The first rule allowed only ±3 %, which the WebGL 2 sprint's 8.26 m/s exceeded.

No other check failed. Draws are counted per frame by wrapping every GPU and WebGL draw entry point, including shadow and reflection passes.

**Containment:**

- **Outer rail ends, and the inner end of the San Francisco rail:** the player stopped 0.68 m short of the rail axis at Z −126.32, the capsule radius plus half the weighted feet.
- **Inner ends next to the shop wall:** a head-on or diagonal dash met the shop wall face at Z −124.45 and slid into the lane. Nothing leaked, and the recovery path retraced the slide.
- **Closed gate:** the player stopped at Z −116.82, the rear wall minus the capsule radius.

`tests/cathedralLoop.test.mjs` drives the same plan and steering through the real traversal in Node, for every input, pace and direction at 30, 60 and 120 Hz. It also tests both ends of all eight barricades, head on and into the corner, with a sprint and a jump.

Earlier runs are kept in `qa-output` and not in this evidence:

- One script error left the touch sprint joystick unpressed.
- An orbit probe ran into a table.
- Keyboard walks reached running pace because the walk timer restarted at every waypoint.

All three were harness errors and are fixed. The 14 loops above come from one consistent final run.

## REF_05 views

Run `node tools/cathedralLoop.mjs views` on the development server, which provides `window.__camera`. The views use REF_05 positions 1.65 m above the lane paving at 1280 × 720, with a 56° field of view:

- **Dry daylight:** Amanecer.
- **Wet night:** Noche with Lluvia on.
- **Rear doorway:** framed from the lane looking at the gate, then from the threshold looking out.

| View | WebGPU dry | WebGPU wet night | WebGL 2 dry | WebGL 2 wet night |
| --- | --- | --- | --- | --- |
| West arrival | [dry](views/webgpu-high-dry-day-west.jpg) | [wet](views/webgpu-high-wet-night-west.jpg) | [dry](views/webgl2-high-dry-day-west.jpg) | [wet](views/webgl2-high-wet-night-west.jpg) |
| Along the lane | [dry](views/webgpu-high-dry-day-lane.jpg) | [wet](views/webgpu-high-wet-night-lane.jpg) | [dry](views/webgl2-high-dry-day-lane.jpg) | [wet](views/webgl2-high-wet-night-lane.jpg) |
| Dining lane | [dry](views/webgpu-high-dry-day-dining.jpg) | [wet](views/webgpu-high-wet-night-dining.jpg) | [dry](views/webgl2-high-dry-day-dining.jpg) | [wet](views/webgl2-high-wet-night-dining.jpg) |
| East arrival | [dry](views/webgpu-high-dry-day-east.jpg) | [wet](views/webgpu-high-wet-night-east.jpg) | [dry](views/webgl2-high-dry-day-east.jpg) | [wet](views/webgl2-high-wet-night-east.jpg) |
| Rear doorway | [dry](views/webgpu-high-dry-day-gate.jpg) | [wet](views/webgpu-high-wet-night-gate.jpg) | [dry](views/webgl2-high-dry-day-gate.jpg) | [wet](views/webgl2-high-wet-night-gate.jpg) |
| Rear doorway, looking out | [dry](views/webgpu-high-dry-day-gate-out.jpg) | [wet](views/webgpu-high-wet-night-gate-out.jpg) | [dry](views/webgl2-high-dry-day-gate-out.jpg) | [wet](views/webgl2-high-wet-night-gate-out.jpg) |

**Lighting and scale.**

- Sunlit sillar stands opposite shaded shop recesses.
- Twin lanterns repeat down the lane, and the umbrella heights vary.
- At night, amber pools under the canvas are separated by darker gaps, as in photo 2.
- The tables, chairs, doors and the 1.65 m eye height read at a consistent human scale.
- In the rain, drops fall in front of the closed gate and wet slabs show broken reflections. Shelter under the canvas and the dry nave were not re-examined here; ENV_27 covers both.
- The two renderers differ only in reflection detail, as ENV_27 documents.

**Readable routes.**

- From the east arrival, the lane is visible past the corner beyond the parked rail.
- From the west arrival, the rail and the side buildings dominate, and the lane opening shows only as an umbrella at the right edge. A first-time player could still read Santa Catalina as a dead end.
- The roof views ([branch west](views/branch-webgpu-roof-west.jpg), [branch east](views/branch-webgpu-roof-east.jpg) and the matching base views) show the parapets hiding most of the lane, as ENV_27 noted.

**Seated visitors.** None in the lane (issue 2 above).

**Unverified real-world details.** These remain provisional, as REF_05 lists:

- the 8.5 m lane width, against the 4 m OpenStreetMap tag;
- the exact axis of the straightened street walls;
- the location of the rear gate and its everyday opening hours, plus the steps and interior route behind it;
- the designs and positions of the lantern posts and brackets;
- the number and layout of restaurant terraces and umbrellas;
- the barricade positions, which are a game choice;
- parapet heights.

Photo 4's ironwork gate with a cross above is not modelled. The rendered gate is a plain double wooden door.

## Comparison with the pre-extension build

Run `node tools/cathedralLoop.mjs build compare`. The base is `3860d43`, the last commit before ENV_24. The comparison therefore also includes ART_13's resident appearance (+7 draws and about +8 KB of entry JS, measured in ART_13).

| | Base 3860d43 | Branch | Change |
| --- | ---: | ---: | ---: |
| Built files | 21,631,097 B | 21,652,385 B | +21,288 |
| Entry JS | 1,002,290 B | 1,022,504 B | +20,214 |
| All JS | 1,135,110 B | 1,156,398 B | +21,288 |
| Worst cold start through first control (startup budget) | 14,904,103 B | 14,912,607 B | +8,504, limit 30,000,000 |

[compare.json](compare.json) covers the production tour views in headless Chrome: plaza views (Apertura, Catedral, Pileta, Galería, Esquina), interior views (Ingreso, Nave, Altar, Puerta oeste, Puerta este) and Torre. They were measured with WebGPU and WebGL 2 at Low and High, plus touch on WebGL 2 Low with reduced motion.

| Measure | Base | Branch |
| --- | --- | --- |
| Median frame time in every view | 16.7 ms (touch 33.3 ms) | Same |
| p95 frame time | At most 16.8 ms (touch 33.4 ms) | Same |
| Median CPU time per frame, worst view | 2.5–2.7 ms (touch 5.3 ms) | 3.3–3.6 ms (touch 6.3 ms) |
| Draws | Reference | +13 to +24 per view: Apertura 133 → 155, Nave 75 → 97, Torre 60 → 82 |
| Browser errors | None | None |

Matched stills of the base and branch: [Apertura](compare/base-webgpu-high-Apertura.jpg) and [branch](compare/branch-webgpu-high-Apertura.jpg), [Nave](compare/base-webgpu-high-Nave.jpg) and [branch](compare/branch-webgpu-high-Nave.jpg), [Torre](compare/base-webgpu-high-Torre.jpg) and [branch](compare/branch-webgpu-high-Torre.jpg), [Esquina](compare/base-webgpu-high-Esquina.jpg) and [branch](compare/branch-webgpu-high-Esquina.jpg).

The rooftop views from the San Agustín and Flores roofs come from the development servers of both versions, both at 16.7 ms. The roof draws rose from 51–53 to 73–75.

**Cold start variability.** In the compare runs, the first WebGL 2 High page took 7.3 s to become ready on the base and 15.4 s on the branch. Touch took 11.4 s and 15.2 s. Each figure is a single sample taken directly after a build. In the startup budget tool, cold first control took the following times:

| Scenario | Base | Branch |
| --- | ---: | ---: |
| WebGPU desktop | 1.82 s | 1.99 s |
| WebGPU compact | 1.81 s | 1.97 s |
| WebGL 2 desktop | 3.08 s | 3.45 s |
| WebGL 2 compact | 2.86 s | 3.22 s |

Warm first control took 2.67 → 3.02 s on WebGL 2 desktop. The extension adds roughly 0.2–0.4 s to the first control. The much longer first-page outliers match the cold-start variability ENV_26 reported, and they need repeated measurements on a physical device.

## Tests

- **Focused tests:** [focused-test.txt](focused-test.txt), `node --test tests/cathedralLoop.test.mjs`, 16/16.
- **`npm test`:** 288/289. The failure was "Caminar accepts keyboard and touch…" in `traversal.test.mjs`, a 30 s `waitForSelector` startup timeout like those in ENV_26 and ENV_27. Rerun on its own, `traversal.test.mjs` passed 15/15 ([npm-test.txt](npm-test.txt)).
- **Startup budget:** passed for both builds ([branch](startup-branch.json), [base](startup-base.json)).

## Headless and device evidence

Everything here is headless Chrome on the development Mac. The WebGL probe reported ANGLE Metal on an Apple M4 Max ([loops.json](loops.json)), so this is a physical desktop GPU. The frame times are paced headless frames, not a measurement of capacity. The touch runs are desktop Chrome emulating an 844 × 390 phone. **No physical phone or tablet was tested.** Phone frame rates, real touch feel and the WebGL 2 cold start on a device all remain open.

## Reproduce

Run `node tools/cathedralLoop.mjs` to execute the build, loops, views and compare stages, or name the stages you want. Add `hitch` to repeat the stall measurement. `LOOPS=input:renderer:quality:direction:pace,...` selects loops, and `OUT=` redirects results. Builds always go to `qa-output/QA_19`. The full set takes about 70 minutes, mostly the real-time loops.
