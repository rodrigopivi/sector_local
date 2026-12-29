# QA_28 · Mercaderes pilot adoption review

**Post-fix result (GEN_33, 197266f): PASS.** Every threshold and every earlier QA_28 criterion passes on the fixed build, with the limits in [Phase 2](#phase-2-gen_33-lighting-fix-197266f). The original HOLD and its evidence are kept below unchanged.

**Original recommendation: HOLD.** The [regression suite](#regression-suite-for-the-lighting-fix) for the lighting fix and its pre-fix baseline (24a9d01) are below, with the [jump-stall investigation](#location-jump-stall-investigation) and the [authoring backlog](BACKLOG.md). The data contract, route, saves, camera handoffs, teardown, parity and cost envelope pass. Two pilot interactions reproducibly stall the frame for more than 100 ms, which the [measurement protocol](../../GENERATIVE.md#decision-gates) defines as a hold:
1. **Riding after the pilot loads:** the first pedal stroke stalls 83–417 ms, in 6 of 6 recorded runs across both renderers. The same ride without the pilot stays at 16.8 ms.
2. **First greeting on WebGL 2:** after the graphics setup changes, the first greeting stalls 200–233 ms, in 6 of 6 cold starts across both launch orders.

Both stalls trace to the pilot's warm fill light. GEN_12 adds it to the scene at intensity 0 for the whole session, and it changes the lighting setup every material is compiled for. In the same session, removing that one light from the scene removed the riding stall on both renderers.

In addition, a second city can be validated from data alone, but it can't yet be run. The card requires validating a synthetic city, not running one, so this is a recorded gap rather than a failure.

Reviewer: Iris. Base f85294e. Tool and variant committed at 9573179. Offline, variant, route and probe ran at 9573179 with a clean tree. Storage, negative, jumps, ride, cold and matched report `dirty: true`: they ran with harness-only fixes (gap sampler, dialogue text capture, tour fallback, reverse order) that are committed with this evidence. No game file differs from f85294e. Node 22.19.0, Chrome 159 headless via playwright-core, Apple M4 Max (Metal), 960 × 600, Low quality, `Math.random` seeded with 33. No phone, tablet or physical-display measurements.

## Verdict by criterion

| Card criterion | Result | Evidence |
|---|---|---|
| Validate a synthetic city fixture without Arequipa globals, then restore the pilot | **PASS for validation, GAP for running** | [offline.json](offline.json) `synthetic`, `restore` |
| Incompatible content fails before side effects | PASS | [offline.json](offline.json) `negatives`, [negative.json](negative.json) |
| Campaign saves stay untouched | PASS | Sentinel progression key unchanged in every run |
| Full route, negatives, data-only edit and baseline route in fresh builds | PASS | [route-*.json](route-gpu.json), [storage.json](storage.json), [variant-build.json](variant-build.json) |
| Both camera handoffs, checkpoint continuity, visual comparison, teardown | PASS, with visual notes | [probe-gpu.json](probe-gpu.json), [probe-gl.json](probe-gl.json), views below |
| Device coverage gaps | Documented | No physical hardware |
| Pass or hold for each threshold | **HOLD** (one threshold) | Thresholds table |
| Rerun every failed check after correction | Pending the runtime fix | Reproduction |
| Disable and rollback rehearsal, archived | PASS | `disabled` step in each route file; pre-integration build |
| Name the next migration candidate | See Next | |
| Combined build, tests and review matrix | Build PASS; npm test below | |

## Thresholds ([GENERATIVE.md acceptance](../../GENERATIVE.md#decision-gates))

| Threshold | Result | Measured |
|---|---|---|
| Under 30 MB transferred before control | PASS | 20.56 MB ordinary, 20.58 MB pilot, on both renderers ([cold-gpu](cold-gpu.json), [cold-gl](cold-gl.json)) |
| Zero unsolicited pilot downloads on the default route | PASS | 0 pilot requests on `?play` in all 24 cold samples. Each pilot route requests one script and one pack |
| Zero uncaught errors | PASS | 0 page errors in every game run (route, probe, jumps, ride, cold, matched, negative) |
| No duplicate side effects | PASS | One keeper, one bike, two blockers, one save per revision. Ten cancellations gave no reward; completion and skip each wrote one terminal flag; no second greeting is offered |
| No growth in owned resources after warmup and disposal | PASS | Pilot objects, light and blockers stay constant over ten visits and drop to zero on teardown. Textures stay at 60. The renderer's geometry count drifts by +6 to +7 over ten jumps both with and without the pilot (street streaming) |
| Draw count stable in parity mode | PASS | 169 draws on the pre-integration and the integrated build with the pilot off, at the same camera. Pilot on: 173 |
| Median paired p95 regression ≤ 10% | PASS | 0.0% on WebGPU and WebGL 2 (three same-camera pairs each, 180 frames) |
| No new reproducible interaction gap above 100 ms | **HOLD** | Riding after the pilot loads (both renderers) and first greeting on WebGL 2 (details below) |

### The riding stall

Measured by `ride`, three runs per renderer, each with a no-pilot control in the same browser. The ride uses the stock Bici and steers round the parked bike, as `riding.integration.test.mjs` does.

| Renderer | With pilot: worst gap, ms | Control |
|---|---|---|
| WebGPU | 266.7, 83.3, 99.9 | 16.8 every time |
| WebGL 2 | 416.6, 100, 116.7 | 16.8 every time |

To isolate the cause, the scratch script `qa-output/QA_28/ridecause.mjs` measured the first pedal stroke under several conditions:

| Condition | WebGPU, ms | WebGL 2, ms |
|---|---|---|
| No pilot | 16.8 | — |
| No pilot, after standing at the shop | 16.8 | — |
| Pilot, no greeting | 266.6, 100.1 | — |
| Pilot, after greeting | 100, 100 | — |
| Pilot, 6 s at the Bici first | 100.1, 100 | 266.7, 116.7 |
| Pilot, fill light removed from the scene | **16.8, 16.8** | **16.8, 16.8** |

The fill light (`src/generative/pilot.ts`, `new PointLight(0xffdfbc,0,2.6)`) stays in the scene for the whole session. Any material that draws for the first time after the pilot mounts, such as the rider and bicycle once pedalling starts, compiles for the extra light. Mounting the bike doesn't stall; only the first pedal stroke does.

### Cold start and the WebGL 2 greeting

`cold` launches a new browser process per sample (empty HTTP cache and profile). Macs keep compiled Metal shaders between processes, so order matters. The study ran forward (pre-integration, ordinary, Mercaderes, Portales) and then [reversed](cold-gl-reverse.json).

Time to walking controls, in ms (three runs each):

| Renderer | Order | Pre-integration `?play` | `?play` | Mercaderes | Portales |
|---|---|---|---|---|---|
| WebGPU | Forward | 3087/3087/3075 | 3089/3075/3081 | 4093/4131/4119 | 4115/4140/4189 |
| WebGPU | Reverse (load 5–7) | 7826/5879/4963 | 5637/6434/5198 | 5906/10339/7428 | 4646/11217/7956 |
| WebGL 2 | Forward | 9875/9997/9965 | 3790/3862/3843 | 14650/10944/10804 | 5225/5353/5152 |
| WebGL 2 | Reverse | 4175/4148/3967 | 9916/10641/10766 | 5193/5696/5684 | 13813/11642/11683 |

Longest gap from pressing E to the open dialogue plus 1.5 s, in ms:

| Renderer | Order | Mercaderes | Portales |
|---|---|---|---|
| WebGPU | Forward | 150.1, 16.8, 16.8 | 16.8 ×3 |
| WebGPU | Reverse | 33.4, 83.4, 50 | 150.1, 66.7, 50 |
| WebGL 2 | Forward | **216.7, 233.4, 216.6** | 33.4, 33.3, 33.3 |
| WebGL 2 | Reverse | 49.9, 50, 49.9 | **200, 233.3, 233.3** |

On WebGL 2, whichever page follows a change in light setup pays about 10–14 s to start, in either direction. The first pilot route then also pays 200–233 ms at the greeting. A first-time player has no shader cache, so they meet the cold case. On WebGPU the forward pilot start adds about 1 s (4.1 s against 3.1 s): the pack is fetched and validated before the plaza builds, and the keeper compiles before walking begins. The reverse WebGPU study ran at load 5–7 and is noisy.

Finishing a conversation never exceeded 50 ms. During the conversation p95 stayed at 16.7–16.8 ms.

### Existing spikes, reported separately

**Rapid location jumps.** `jumps` makes 48 debug jumps across the city and back to the shop, as soon as walking starts.

| Renderer | With pilot: worst gap, ms | Control |
|---|---|---|
| WebGPU | 416.7, 266.6, 16.8 | 300, 266.7, 316.7 |
| WebGL 2 | 1466.7, 433.3, 16.8 | 333.2, 383.3, 66.7 |

Both pages stall while street pipelines prepare (CORE_17, GEN_12's teleport note). The single 1.47 s WebGL 2 sample with the pilot is likely the same light-configuration compile and should be rechecked after the light fix.

A jump while the conversation owns the camera closes the dialogue, restores follow, records `leave` (back to `approach`) and grants nothing.

**Other.** The first WebGL 2 launch costs about 10 s with or without the pilot. Load averages during the timed studies were 2.8–4.3, apart from the reverse WebGPU study (5–7). A foreign Playwright browser ran during the first functional pass, so those runs' timings were discarded and the runs repeated. Every timed study waited for no foreign browser.

## Route reproduction (production preview)

`route` on the integrated build, for WebGPU, WebGL 2 and touch with reduced motion. All three gave the same result ([gpu](route-gpu.json), [gl](route-gl.json), [touch](route-touch.json)):
- **Start:** at the pilot spawn (121.82, −66.60), with no production debug hook, requesting the pilot script and `mercaderes/pack.json`.
- **Approach:** Saludar appears about 2.2 m on.
- **Ten cancellations:** five with Salir and five with Escape, on the first or second line. No reward; the checkpoint stays at `meet`.
- **After cancelling:** movement resumes (0.93–0.96 m in 0.5 s).
- **Completion:** Siguiente then Terminar writes one terminal record ending in `pilot.greeted` and announces «Saludo completado · Mercaderes». E then opens nothing.
- **Reload:** the same terminal record and announcement.
- **Skip:** Omitir in a fresh profile writes the same single terminal record.
- **Saves:** the sentinel progression save `sectorlocal-arequipa/progression` and an unrelated key are unchanged. The only added key is the pilot ledger key.

### Camera handoffs and teardown (development server)

`probe` ([gpu](probe-gpu.json), [gl](probe-gl.json)) reads `window.__camera` before the greeting, during the shot, right after the exit and 1 s later. It does this for Salir, Escape and Terminar.
- **Handoff to the shot:** the blend moves the camera 2.91 m, turns it 0.58 rad and changes the field of view from 65° to 57°. Game input is blocked: A moves nothing.
- **Handoff back:** position, orientation and field of view return to the pre-greeting values exactly (0 m, 0 rad, 0°) on both renderers, and still match 1 s later. Movement resumes. The fill light is present during the shot and the conversation class is set.
- **Teardown on `pagehide`:** removes the keeper, its gaze marker, the bike and the fill light. Pedestrian blocks return from 631 to 629, walking blocks from 631 to 629, and textures stay at 60.

**Ten visits** (jump away beyond the 36 m update radius, return, greet, Escape) keep one keeper, one bike, one light and 631 blocks on every visit, with textures at 60. Renderer geometries went 315 → 322 (WebGPU) and 314 → 320 (WebGL 2), against 338 → 344 for the same jumps without the pilot.

### Saves and the data-only variant (one profile, one origin)

`storage` ran four visits in one browser profile, with the variant deployed in the Portales slot ([storage.json](storage.json)):

| Visit | Outcome |
|---|---|
| Day | Greeted with the revision 2 lines |
| Night | Already complete: same revision, as designed |
| Variant (revision 4) | Greeted with all five new lines; its own key |
| Day again | Already complete |

The sentinel saves were untouched.

A new content revision re-grants `pilot.greeted` under a new key. That is harmless for a pilot-only flag, but GEN_20 needs flags that can't be granted twice for campaign rewards.

## Data-only variant

[variant.json](variant.json) is my own pack, written without engine edits and compiled by the existing `prepare()` against the installed city policy. Starting from the day pack, it changes:
- the display stock seed, 7 → 1540;
- the outfit, standard jacket → `keeper.market`;
- the bike, green with a basket → `#a3402b` without a basket;
- the shot, 57° and 0.4 s → 44° and 0.9 s;
- the dialogue: five original Spanish and English lines with gesture cues;
- `contentVersion` → 4.

The mission and reward are unchanged.

To deploy, `variant` copies the production build and writes only `pilot/portales/pack.json` and `resources.json`. All 36 other files stay byte-identical ([variant-build.json](variant-build.json)), and rebuilding gave identical output. Opening `?pilot=portales` then plays the variant ([view](views/storage-pilot-portales.jpg)).

What a designer could not do without engineering:

| Gap | Effect |
|---|---|
| A new variant needs a selectable slot | The host only accepts `mercaderes`, `night` and `portales`, so a new variant must replace one |
| The compiler CLI checks against the GEN_03 test inventory, not the installed policy | `node tools/generative/compile.mjs arequipa variant.json out` rejects `keeper.market` at `/catalog/resources/0/source/key` |
| Line gestures are silently ignored | The pilot's dialogue host passes no `gesture` handler, so `wave` and `nod` cues have no effect |
| Speaker names can't be authored | Labels are fixed as Tú and Comerciante |
| Some settings can only be set through scenario overrides | Bike lean and steer, keeper gesture, height and idle glances. The pilot resolves without a scenario, so they can't be authored at all |
| Error paths count records in sorted order | The author's bike is record 2, but errors report `/records/0/paint` |
| A line gesture on a player line is accepted | It should be rejected |
| Anchors, shop slot and shot composition are fixed | Only stock, outfit, paint, basket, field of view, blend time and dialogue can vary |

## Second city

[offline.json](offline.json) `synthetic` uses a city policy with no Arequipa names: `ciudad.prueba`, its own player and follow IDs, flag, parcel, material, outfit and voice keys, coordinates and ground sampler. The pack has the same record kinds with new IDs. Results by stage:

| Stage | Result |
|---|---|
| `validatePack` | Pass |
| `resolvePack` | Pass, with anchors placed in the synthetic frame |
| Resident adapter (with a casting file for the synthetic outfit) | Pass. It needs the `<id>.gaze` naming convention |
| Mission objective | Pass, writing key `sectorlocal/pilot/v1/ciudad.prueba/prueba.esquina/1/mision.b` |
| Dialogue | Pass |
| Frontage and bicycle adapters | Fail: `frontage /packId Expected the Arequipa Mercaderes pilot`. They hard-code the pack, IDs, parcel and offsets and import `src/mercaderes/*` |
| Camera | Returns `null`: it hard-codes `shot.keeper` and `keeper.pilot.gaze` |
| Host `plan()` | `city /cityId Expected arequipa`: one built-in policy |
| Host selection | `Unknown pilot` |

The module scan agrees. These modules reach no city modules:
- `validate`, `resolve`, `identity`, `session` and `resources`;
- `mission/pilot` and `dialogue/pilot`;
- `adapters/resident` and `pilotCity`.

`camera/pilot` reaches only `follow.ts`. `adapters/frontage`, `adapters/bicycle` and `pilot` reach `src/mercaderes/*`, `vehicles/*`, `traversal.ts` and walker modules.

**Restore:** afterwards, the three published packs plan to identical hashes and the installed policy is unchanged. Running a second city is SL_01 work.

## Incompatible content

**Node** (`offline.json` `negatives`): 22 of the 23 one-change mutations of the day pack are rejected by `plan()` before any actor exists. Each gives a structured code and path:
- **Malformed JSON:** truncated, an HTML body, an empty body, a duplicate key, over 1 MiB.
- **Versions and capabilities:** a future schema, another city, an unknown capability.
- **Resources:** an unregistered outfit, an uninstalled resource, a remote path.
- **Field values:** uppercase paint, a field of view of 12°, a 281-character line, an unknown field.
- **Placement:** a renamed shot, a moved counter, a moved gaze.
- **Mission:** a missing reply target, a weather override, an uninstalled reward, an extra record.

The one accepted mutation is a gesture on a player line.

**Browser** ([negative.json](negative.json)): eight bodies were served in place of `pilot/mercaderes/pack.json` (future schema, truncated, HTML, 404, other city, unregistered outfit, moved counter, redirect). Each showed «Encuentro no disponible» with the field path, wrote no pilot save, left the sentinel saves untouched and raised no page error. The documented URL has no `play` parameter, so a failed pack leaves the player in the tour rather than walking. GEN_12 showed the `&play` form falls back to the plaza spawn.

## Disable and rollback rehearsal

- **Runtime disable:** in the same profile after completion, `?play` without `pilot` requested no pilot files and spawned at the plaza (0, 35). It showed no prompt or announcement. The pilot ledger key stays in storage but nothing reads it. Purging it is optional (`sectorlocal/pilot/*`).
- **Build rollback:** the pre-integration build (0438ec5, 31 files, 27,343,843 bytes) serves the same ordinary route with the same 169 draws and the same 20.56 MB before control.
- **Restore:** the integrated build is 38 files and 27,414,338 bytes (+70,495), reproducing GEN_12's figures exactly.

## Visual comparison

| | WebGPU | WebGL 2 | Touch |
|---|---|---|---|
| Spawn | [start](views/gpu-start.jpg) | [start](views/gl-start.jpg) | [start](views/touch-start.jpg) |
| Greeting | [greet](views/gpu-greet.jpg) | [greet](views/gl-greet.jpg) | [greet](views/touch-greet.jpg) |
| Same camera: pre-integration, off, on | [pre](views/gpu-matched-pre.jpg) · [off](views/gpu-matched-off.jpg) · [on](views/gpu-matched-on.jpg) | [pre](views/gl-matched-pre.jpg) · [off](views/gl-matched-off.jpg) · [on](views/gl-matched-on.jpg) | — |
| Variant | [spawn](views/variant-start.jpg) · [greeting](views/storage-pilot-portales.jpg), against the [day spawn](views/day-start-ref.jpg) | — | — |

Against the [GEN_02 dawn shot reference](../GEN_02/views/ref-gpu-dawn-pilot-ots.jpg):
- **Unchanged:** the storefront, stone, signs and light. The pilot-off view matches the pre-integration view, and the pilot adds only the keeper beside the west pier and the green bike at the bookshop.
- **Renderers:** WebGPU and WebGL 2 are visually indistinguishable.
- **Variant at spawn:** every authored change is visible. The window shows pink and teal stock, the keeper wears the cream banded knit, and the bike is terracotta without its basket. The doors, signs and second window are unchanged.
- **Greeting framing:**
  - The protagonist's long hair takes the centre third of the frame.
  - The keeper's face reads, but the dialogue panel covers him below the chest. On touch it covers him from the shoulders.
  - The variant's 44° shot is tighter, but the hair still covers much of the window.
  - Night framing wasn't re-captured here; GEN_12 has night views.
- **Recommendation for GEN_17:** frame the speaker above the panel and offset the shoulder.

## Device coverage gaps

Everything here is headless Chrome on one Apple-silicon laptop, capped at 60 Hz. There is no phone, tablet, Windows, Linux, Intel or AMD GPU, Safari or Firefox coverage, and GPU memory wasn't read. Rodrigo's manual sessions are not recorded here: device, browser and frame rate are unknown. The cold-start WebGL 2 stall may be larger on slower GPUs.

## Commands

Run from the root. The preview and development servers use their own ports, and browser commands run one at a time.

```sh
npm ci
npx tsc --noEmit -p .
node --test --test-concurrency=1 tests/gen_*.test.mjs
git worktree add --detach qa-output/QA_28/pre 0438ec5   # pre-integration, node_modules linked
(cd qa-output/QA_28/pre && npx vite build --outDir ../dist-pre --emptyOutDir)
npx vite build --outDir qa-output/QA_28/dist --emptyOutDir
node tools/generative/pilotReview.mjs offline tasks/evidence/QA_28/offline.json
node tools/generative/pilotReview.mjs variant qa-output/QA_28/dist qa-output/QA_28/dist-variant-final tasks/evidence/QA_28/variant-build.json
npx vite preview --outDir qa-output/QA_28/dist --port 4281          # likewise dist-pre on 4282, dist-variant-final on 4283
npx vite --port 5281                                                # and in qa-output/QA_28/pre on 5282
T="node tools/generative/pilotReview.mjs"; E=tasks/evidence/QA_28
$T negative http://127.0.0.1:4281 $E/negative.json
for m in gpu gl touch; do $T route http://127.0.0.1:4281 $m $E/route-$m.json $E/views; done
$T storage http://127.0.0.1:4283 $E/storage.json $E/views
for m in gpu gl; do $T probe http://127.0.0.1:5281 $m $E/probe-$m.json; done
for m in gpu gl; do for i in 1 2 3; do $T jumps http://127.0.0.1:5281 $m $E/jumps-$m-$i.json; $T ride http://127.0.0.1:5281 $m $E/ride-$m-$i.json; done; done
for m in gpu gl; do $T cold http://127.0.0.1:4282 http://127.0.0.1:4281 $m $E/cold-$m.json; $T cold http://127.0.0.1:4282 http://127.0.0.1:4281 $m $E/cold-$m-reverse.json reverse; done
for m in gpu gl; do $T matched http://127.0.0.1:5282 http://127.0.0.1:5281 $m $E/matched-$m.json $E/views; done
GNM_INPUT=… GNM_PYTHON=… npm test -- --test-concurrency=1
node --test --test-concurrency=1 --test-name-pattern='debug menu, Part jumps, tools and hooks on default renderer|ride a parked bicycle with the keyboard' tests/debug.test.mjs tests/riding.integration.test.mjs   # here and in qa-output/QA_28/pre
python3 tasks/dispatch.py scope QA_28 && python3 tasks/check.py
```

**After the light fix**, rerun `ride` (three per renderer), `cold` in both orders on WebGL 2, and `jumps`. Hold → pass requires no pilot-only gap above 100 ms against the in-browser controls.

## Tests

- **Type check:** passed.
- **Focused tests:** `tests/gen_*.test.mjs` passed 133 of 134, with 1 skip (GNM input absent in that run).
- **Production build:** reproduced GEN_12's byte count exactly.
- **Full suite** (`npm test -- --test-concurrency=1`, GNM input from the canonical GEN_25 scratch): 674 of 677 passed, 0 skipped, 3 failed, while the machine's load average rose to 14 from other work. The failures are the same three GEN_12 recorded:
  - the default-renderer debug menu (`waitForFunction` 30 s timeout);
  - keyboard riding on the default renderer (`frames recorded 196`);
  - keyboard riding on WebGL 2 (heading timeout).
- **Isolated reruns** at load 4.2–4.4: all three passed on this build and on the pre-integration build. These tests don't load the pilot, so the riding stall above isn't visible to them.

## Next

- **Fix:**
  - Keep the fill light out of the shared scene while no conversation is active.
  - Or warm every scene pipeline with it at startup.
  - Or light the keeper's face with a material-scoped or uniform-driven lift.
  - Then rerun the checks above.
- **Engineering, Codex:**
  - Forward line gestures to the keeper.
  - Authorable speaker labels.
  - Compiler CLI against `pilotCity`.
  - Report errors by record ID.
  - Reject gestures on player lines.
- **SL_01:** pass anchors, parcels and shot IDs into the frontage, bicycle and camera adapters, so the synthetic city can run as well as validate.
- **Next migration candidate:** the GEN_09–11 camera, dialogue and objective trio, for SL_03's opening encounter. Those modules already run against the synthetic city unchanged.

## Regression suite for the lighting fix

This is Phase 1 of the post-hold assignment. The branch was fast-forwarded to 24a9d01, which has no runtime change since f85294e. `pilotReview.mjs` gained five commands; no game file was changed.

| Command | Measures |
|---|---|
| `firstride` | First pedal stroke at the stock Bici, in a fresh page per sample. Three runs of four conditions: `control` (no pilot), `plain` (pilot loaded), `greeted` (pilot, after a skipped greeting) and `unlit` (pilot with the fill light detached in the page; diagnostic only). It steers round the parked bike as the riding test does |
| `face` | Keeper face illumination by day, at night and at night in rain, on the approach and in the conversation shot. It measures Rec. 709 luma of the displayed pixels in boxes projected from `keeper.pilot.gaze`: face (14 × 16 cm), eyes and the background either side of the head. It also records the fill light's intensity and saves views |
| `jumplog` | 48 debug jumps (six places, each followed by a return to the shop), with per-jump worst frame gap, long tasks and renderer geometry count. Conditions: `control`, `pilot`, and both again after one slow warm-up visit to every place (`-warm`). A jump that throws is recorded, and the study continues |
| `suite <label> …` | Runs face, firstride, jumplog, probe (camera handoffs, ten visits, teardown), cold in both orders on both renderers, matched p95 and draw parity, route on WebGPU, WebGL 2 and touch, negative and storage. Runs one at a time into the new directory `regression/<label>/`, waits while any other Playwright browser runs, and records start, end, load and outcome of every step in `ledger.json`, including failures |
| `compare <control> <fix> <out>` | Applies the acceptance rules below and writes a verdict per check plus `PASS`, `HOLD` or `INCOMPLETE` |

**Acceptance rules in `compare`:**
- **Gap:** a pilot-only gap is one that exceeds 100 ms in at least two of three samples while the same-browser control doesn't. "Above 100 ms" is strict: 100.0 ms, a six-frame gap at 60 Hz, passes.
- **First ride:** fails if `plain` or `greeted` has a pilot-only gap.
- **Greeting:** fails if the first greeting of either pilot route exceeds 100 ms in two of three cold launches, in either order. Ordinary routes have no greeting.
- **Jumps:**
  - Fails if the median first-visit worst gap with the pilot exceeds the no-pilot median by more than 100 ms.
  - Also fails if the warmed pilot median exceeds 100 ms.
  - First-visit spikes common to both conditions are reported, not failed (CORE_17).
- **Frame time and draws:** median paired p95 change ≤ 10%, the same camera in every pair, and equal draws between the pre-integration build and the build with the pilot off.
- **Downloads:** zero pilot requests on the ordinary route, under 30 MB before control, no production hook, no page errors.
- **Camera:** every handoff restores position, orientation and field of view exactly, blocks input during the shot and allows movement afterwards.
- **Lifetime:** four pilot objects and one light on every visit, blocks and textures constant, and teardown removes everything and returns the blocks.
- **Face:**
  - Daytime conversation face luma within ±10% of the control run.
  - At night and in rain, the eye luma and the face-to-background ratio must not fall by more than 10%.
  - Views are still reviewed by eye, because a fix that changes how the face is lit is expected to change the numbers.
- **Route, negative and storage:** the earlier QA_28 criteria, unchanged.

### Pre-fix baseline (24a9d01)

[`regression/baseline-24a9d01/`](regression/baseline-24a9d01/) holds the full suite, all 19 steps, from the [ledger](regression/baseline-24a9d01/ledger.json). Load was 1.7–7.0, recorded per step.

The WebGPU `jumplog` step failed on its first attempt and is kept as [jumplog-gpu-failed.txt](regression/baseline-24a9d01/jumplog-gpu-failed.txt). Its `unlit` condition detached the fill light, which forces every pipeline to recompile. The debug `go()` then rendered synchronously and three.js threw `parameter 1 is not of type 'GPURenderPipeline'`. That condition was removed from `jumplog` and the step rerun. The WebGL 2 step had run before the change, so it still carries `unlit` rows.

Scoring the baseline against itself gives [HOLD](regression/baseline-24a9d01/verdict.json): the suite detects the stalls the review reported.

| Check | WebGPU | WebGL 2 |
|---|---|---|
| First pedal: no pilot | 16.8, 16.8, 16.8 | 16.8, 16.8, 16.8 |
| First pedal: pilot | **283.3, 100.1, 100** | **433.3, 100, 116.7** |
| First pedal: pilot, greeted | **100, 116.7, 283.3** | **100, 100, 116.7** |
| First pedal: light detached (diagnostic) | 116.7, 116.6, 466.6 | 283.3, 133.4, 133.4 |
| First greeting, forward order (Mercaderes) | 150, 16.8, 16.8 | **233.4, 250, 233.3** |
| First greeting, reverse order (Portales first) | 150, 16.8, 16.8 | **216.6, 216.7, 233.2** |
| First-visit jumps: no pilot, pilot | 283–300, 233–250 | 67–117, **300–483** |
| Warmed jumps: no pilot, pilot | 16.8, 16.8 | 16.8, 16.8 |
| Median paired p95 change; draws | 0%; 169, 169, 173 | 0%; 169, 169, 173 |
| Ordinary-route pilot requests; bytes | 0; 20.58 MB | 0; 20.58 MB |
| Camera restore after Salir, Escape, Terminar | exact | exact |
| Ten visits: renderer geometries, pilot vs control | 315→322 vs 338→344 | 313→320 vs 338→344 |
| Route, negative (8), storage | pass | pass |

The light-detached diagnostic no longer cleanly models a fix. Detaching the light is itself a light change, so the next draws recompile, and the earlier single-condition result (16.8 ms, `ridecause.mjs`) didn't reproduce under the suite's fresh-page timing. Only a fixed build decides.

**Face illumination**, conversation shot, luma 0–255. WebGPU and WebGL 2 agree within 1%:

| Phase | Face on approach | Face in shot | Eyes | Background left, right | Fill intensity |
|---|---|---|---|---|---|
| Day | 129 | 136 | 151 | 56, 139 | 0 |
| Night | 42 | 78 | 81 | 196, 58 | 2.4 |
| Night, rain | 42 | 78 | 82 | 194, 58 | 2.4 |

At night the fill nearly doubles the face's luma in the shot (42 → 78). That is the readability the fix must keep. The bright left background is the lit textile window. Views are in [`regression/baseline-24a9d01/views/`](regression/baseline-24a9d01/views/) (`*-face-*`).

### Phase 2 procedure

1. Check out Codex's fix SHA in a scratch worktree with `node_modules` linked. Build it, then start its preview and development servers on free ports. Keep the pre-integration (0438ec5) servers as the control builds, and rebuild the variant from the fix build with `pilotReview variant`.
2. `node tools/generative/pilotReview.mjs suite fix-<sha7> <fixDev> <fixPreview> <prePreview> <preDev> <fixVariantPreview>`
3. `node tools/generative/pilotReview.mjs compare tasks/evidence/QA_28/regression/baseline-24a9d01 tasks/evidence/QA_28/regression/fix-<sha7> tasks/evidence/QA_28/regression/fix-<sha7>/verdict.json`
4. Rerun any failed or hold check, in a new label directory (`fix-<sha7>-rerun1`). Keep the first run.
5. Compare the face views by eye at night. Record the tested SHA, verdicts and limits here.

## Location jump stall investigation

These measurements are from the debug-jump tools only. No runtime was changed.

**Observations:**
1. **The stalls are first-visit costs.**
   - After one slow visit to every place, 48 rapid jumps stayed at 16.8 ms on both renderers, with and without the pilot (12 of 12 warmed runs).
   - On a first visit, the browser's long-task observer recorded one main-thread task of 238–301 ms (WebGPU) or 67–489 ms (WebGL 2) right after the jump.
2. **On WebGPU the cost predates the pilot:** 233–300 ms in both conditions.
3. **On WebGL 2 the pilot multiplies it:**
   - 300–483 ms with the pilot against 67–117 ms without, three of three, at the first visit to the Bici or the Pasaje.
   - That is the same light-configuration cost as the riding and greeting stalls: every street material that first draws after the pilot mounts compiles a program variant with one more point light.
4. **The 1.47 s case** (review `jumps-gl-1`, 1466.7 ms, against 433 and 17 ms in the next two runs) was the first run of the session, with the pilot, on WebGL 2.
   - Each `jumps` run launched a new browser, and macOS keeps compiled Metal shaders between launches, so the three runs went from cold to warm.
   - The cold WebGL 2 launch costs about 10 s before control for the same reason.
   - The likely cause is cold-cache program compilation of many street materials at once, made larger by the extra light. It isn't asset loading: the textures stayed at 60, and geometry grew as much or more without the pilot.
5. **Geometry:** first visits add 53–119 renderer geometries (street streaming), with and without the pilot. Warmed runs add 0–2, so there is no leak.
6. **Debug-hook race:** `go()` in `src/debug/index.ts` calls `render()` synchronously, outside the frame loop. When pipelines were invalidated, WebGPU threw before an asynchronous pipeline was ready. This is development-only, since production has no `go()`. It does show that a synchronous render after a light change can reach an object whose pipeline isn't built.

**Recommended follow-up** (for Codex and CORE_17, not done here):
- **Keep the light set fixed for the session,** which is what the lighting fix is doing. Then confirm with `jumplog` that the WebGL 2 first-visit pilot median falls back near the control's.
- **CORE_17: prewarm first-visit pipelines.**
  - Run `compileAsync` on each street block's materials as it streams in, before it becomes visible, or ahead of a known jump target.
  - Re-prewarm whenever the scene's light set changes.
  - Measure on a machine without a warm Metal cache: a fresh macOS user, Windows or Linux, and a phone. There, the cold cost may repeat on every launch.
- **Debug tools:** schedule `go()`, `jump()` and `retry()` renders into the frame loop, or await `compileAsync`, so developer jumps can't throw.
- **Test:** add a WebGL 2 cold-jump comparison, pilot against control, to the browser suite. Use the `jumplog` thresholds so a returning light-configuration cost is caught.

## Phase 2: GEN_33 lighting fix (197266f)

**Result: PASS.** `compare` scores 25 of 25 checks as pass with no missing evidence ([verdict](regression/fix-197266f/verdict.json)).

**Fix:** GEN_33 (197266f; a18a321 adds evidence only and has the same runtime) removes the pilot's `PointLight`. The greeting lift is now a private clone of the keeper's crowd-atlas material, with an emissive term using the same atlas, fading to `0.20 × night` during the conversation.

**Builds:** listed in [builds.json](regression/builds.json):
- the fix (38 files, 27,414,584 bytes);
- its data-only variant ([variant-build.json](regression/fix-197266f-variant-build.json): again only the two Portales files change);
- the pre-integration control 0438ec5;
- the pre-fix baseline.

The type check and `tests/gen_33.test.mjs` plus `tests/gen_12*.test.mjs` (6 of 6) passed on the fix checkout before timing.

### Changes to `compare` before running

`compare` was corrected first (4be1671):
- **INCOMPLETE on missing evidence:** a missing or unreadable report, or fewer than three numeric samples per condition, gives INCOMPLETE. This covers the empty `firstride` and `cold` arrays that had produced a false PASS. The threshold is also ten visits, all three handoffs, eight negative cases, every route step and every face phase.
- **Keeper lights:** `--keeper-lights=0` requires zero keeper lights at mount, before and during every greeting, on every visit, while riding and in each face shot, and the same scene light set throughout. The baseline keeps its one original light.
- **Tests:** fourteen tests in [compare.test.mjs](compare.test.mjs) mutate copies of the committed baseline (`node --test tasks/evidence/QA_28/compare.test.mjs`, 14 of 14).

### Results

The suite ran from 17:52 to 18:28 UTC, 19 steps, none failed ([ledger](regression/fix-197266f/ledger.json)), at load 1.9–7.0. Only the face steps ran at a clean 4be1671. The later steps record `dirty: true` because the informational `keeperGlow` reading was corrected while the suite ran (below). No gate reads it.

| Check | Baseline (24a9d01) | Fix (197266f) |
|---|---|---|
| First pedal: no pilot | 16.8 | 16.8 ×3 on both renderers |
| First pedal: pilot, pilot after greeting — WebGPU | 100–283 | **16.8 ×6** |
| First pedal: pilot, pilot after greeting — WebGL 2 | 100–433 | **50, 16.8, 16.8; 49.9, 16.8, 16.8** |
| First greeting, WebGL 2 forward (Mercaderes) | 233.4, 250, 233.3 | **83.4, 100, 100** |
| First greeting, WebGL 2 reverse (Portales) | 216.6, 216.7, 233.2 | **16.8, 100, 100** |
| First greeting, WebGPU, both orders | 16.8–150 | 16.8–83.4 |
| First-visit jumps, WebGL 2: no pilot, pilot | 67–117, **300–483** | 83–133, **17–33** |
| First-visit jumps, WebGPU: no pilot, pilot | 233–300, 233–250 | 233–317, 17–50 |
| Warmed jumps, all | 16.8 | 16.8 |
| Jumps that threw | 0 (light-detached run excepted) | 0 |
| Median paired p95 change | 0%, 0% | −0.6% WebGPU, 0% WebGL 2 |
| Draws: pre-integration, pilot off, pilot on | 169, 169, 173 | 169, 169, 173 |
| Keeper lights (mount, greetings, visits, rides, face) | 1 | **0 at every observation** |
| Scene light set | +1 PointLight with the pilot | Directional 1, Hemisphere 1, Point 4, with and without the pilot |
| Camera restore after Salir, Escape, Terminar | exact | exact (0 m, 0 rad, 0°), input blocked, movement after 0.71–0.74 m |
| Ten visits: renderer geometries, pilot vs control | 315→322 vs 338→344 | 315→322 vs 338→344 (WebGPU), 313→320 vs 338→344 (WebGL 2) |
| Teardown | clean | names none, keeper lights 0, blocks 631→629, textures 60 |
| Ordinary-route pilot requests; max bytes before control | 0; 20.58 MB | 0; 20.58 MB |
| Route (gpu, gl, touch), negative (8), storage | pass | pass |
| Page errors | 0 | 0 |

### Face readability

Conversation shot, Rec. 709 luma (0–255); WebGPU and WebGL 2 agree within 1%:

| Phase | Face: baseline → fix | Eyes | Face-to-background ratio | Face spread (p90 − p10) |
|---|---|---|---|---|
| Day | 135.8 → 135.9 | 151 → 151 | 1.394 → 1.397 | 116 → 116 |
| Night | 77.5 → 78.1 | 80.9 → 81.5 | 0.610 → 0.662 | 99 → 78 |
| Night, rain | 78.0 → 78.2 | 81.8 → 81.5 | 0.618 → 0.666 | 98 → 77 |

On the approach the face stays at 42 at night in both builds, so the lift applies only during the conversation.

Night views: [baseline](regression/baseline-24a9d01/views/gpu-face-night-conversation.jpg) against [fix](regression/fix-197266f/views/gpu-face-night-conversation.jpg).
- **Face:** lit as brightly as before and more evenly, slightly warmer.
- **Hair:** the point light used to catch the grey hair. With the material-only lift it reads dark.
- **Sweater:** the stripes are a little dimmer, because the lift follows the atlas colour rather than the geometry.
- **Spread:** the lower face spread reflects this flatter lighting, not lost features. Eyes, moustache and brows remain distinct.

**Verdict:** readability is preserved. Matching the hair is optional art-direction polish for GEN_17.

### Reruns, reported separately

**First run:** no step of the fix run failed, so nothing needed a corrective rerun.

**Confirmatory rerun:** WebGL 2 first greetings landed on exactly 100.0 ms in four of twelve samples. These gaps are counted in whole frames, so 100.0 ms means a stall over 83 ms and at most 100 ms. I therefore repeated both WebGL 2 cold orders into [fix-197266f-rerun1](regression/fix-197266f-rerun1/) at 4be1671 with the glow edit, 18:28–18:33 UTC, with load rising to 6.6. Coordinator browser checks overlapped this extra run at 18:29:06–18:30:41 and 18:31:00–18:31:44 UTC. Treat these extra timings as potentially affected by contention.
- **Forward:** Portales 150, 16.8, 16.8 ms; Mercaderes 16.8 ×3. The 150 ms launch was also the slow one, 14.7 s to control.
- **Reverse:** every greeting 16.8 ms. Time to control 3.7–4.7 s for every selection.

Across both fix runs, 1 of 24 WebGL 2 first greetings exceeded 100 ms, which isn't reproducible under the protocol. The baseline had 12 of 12.

**Retained failure:** the baseline's failed WebGPU `jumplog` attempt stays in [jumplog-gpu-failed.txt](regression/baseline-24a9d01/jumplog-gpu-failed.txt).

### Remaining limits

- **WebGL 2 first exposure:** a first-time WebGL 2 launch still compiles the keeper's private material variant.
  - Greeting: first greetings after a cache change were 83–150 ms, against 217–250 ms before the fix.
  - Startup: the same launches took 7.5–8.6 s to control, against 3.7–4.5 s otherwise; one launch took 14.7 s.
  - Cache: the Metal shader cache persists across launches on this Mac, so the true first-launch cost here is an underestimate for machines without it.
  - Suggestion for Codex: warm the keeper material with `compileAsync` during the pilot's `prepare`, which already runs before walking.
- **WebGPU:** first greetings at most 83 ms. The pilot route reaches control in 3.7 s, against 3.1 s for the ordinary route.
- **Jump spikes:** first-visit jump stalls of 83–317 ms remain without the pilot, from street preparation (CORE_17; see the [investigation](#location-jump-stall-investigation)). The pilot no longer adds to them.
- **`keeperGlow` reading:** in the face reports it reads 1 because it took untouched default materials' `emissiveIntensity`. It was corrected to weight intensity by emissive colour (0 in daylight in the later probes). The night glow value wasn't re-measured; the code caps it at 0.20 × night.
- **`unlit` diagnostic:** in `firstride` it is moot on the fix, since there is no light to detach (16.8 ms throughout).
- **Coverage:** all headless Chrome on one Apple M4 Max at 60 Hz. No physical phone, tablet, Windows, Linux, Safari or Firefox coverage.

### Reproduce

```sh
git worktree add --detach qa-output/QA_28/fix 197266fed11df84bddc7d2d601d60f3e6720cfc9   # link node_modules
(cd qa-output/QA_28/fix && npx tsc --noEmit -p . && npx vite build --outDir ../dist-fix --emptyOutDir)
node tools/generative/pilotReview.mjs variant qa-output/QA_28/dist-fix qa-output/QA_28/dist-fix-variant tasks/evidence/QA_28/regression/fix-197266f-variant-build.json
# previews: dist-fix 4291, dist-pre 4282, dist-fix-variant 4293; dev: fix 5291, pre (0438ec5) 5282
node tools/generative/pilotReview.mjs suite fix-197266f http://127.0.0.1:5291 http://127.0.0.1:4291 http://127.0.0.1:4282 http://127.0.0.1:5282 http://127.0.0.1:4293
node tools/generative/pilotReview.mjs compare tasks/evidence/QA_28/regression/baseline-24a9d01 tasks/evidence/QA_28/regression/fix-197266f tasks/evidence/QA_28/regression/fix-197266f/verdict.json --keeper-lights=0
for o in forward reverse; do node tools/generative/pilotReview.mjs cold http://127.0.0.1:4282 http://127.0.0.1:4291 gl tasks/evidence/QA_28/regression/fix-197266f-rerun1/cold-gl-$o.json $o; done
node --test tasks/evidence/QA_28/compare.test.mjs
```

### Full suite on the fix checkout

`GNM_INPUT=… GNM_PYTHON=… npm test -- --test-concurrency=1` in the fix checkout gave 678 of 679 pass, 0 skipped ([summary](regression/fix-197266f-tests.txt)).

**The failure:** keyboard riding on the default renderer (`frame interval riding 18.34 vs 16.66`), the same test that failed under load in the original review.

**Reruns of that test alone:**
- At load 7–12 from other work: it passed on the fix and the pre-integration build, then failed once more on the fix (`waitForFunction` 5 s timeout).
- At load 3.0–4.2: alternating fix and pre-integration, three times each, it passed 6 of 6 on both builds.

The test never selects the pilot, and the fix only changes code that runs with `?pilot`, so this is the known load-sensitive flake rather than a regression.
