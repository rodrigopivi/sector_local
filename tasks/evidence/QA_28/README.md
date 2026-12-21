# QA_28 · Mercaderes pilot adoption review

**Recommendation: HOLD.** The data contract, route, saves, camera handoffs, teardown, parity and cost envelope pass. Two pilot interactions reproducibly stall the frame for more than 100 ms, which the [measurement protocol](../../GENERATIVE.md#decision-gates) defines as a hold:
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
- **Saves:** the sentinel progression save `sector-zone-arequipa/progression` and an unrelated key are unchanged. The only added key is the pilot ledger key.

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
| Mission objective | Pass, writing key `sector-zone/pilot/v1/ciudad.prueba/prueba.esquina/1/mision.b` |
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

**Restore:** afterwards, the three published packs plan to identical hashes and the installed policy is unchanged. Running a second city is SZ_01 work.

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

- **Runtime disable:** in the same profile after completion, `?play` without `pilot` requested no pilot files and spawned at the plaza (0, 35). It showed no prompt or announcement. The pilot ledger key stays in storage but nothing reads it. Purging it is optional (`sector-zone/pilot/*`).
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
- **SZ_01:** pass anchors, parcels and shot IDs into the frontage, bicycle and camera adapters, so the synthetic city can run as well as validate.
- **Next migration candidate:** the GEN_09–11 camera, dialogue and objective trio, for SZ_03's opening encounter. Those modules already run against the synthetic city unchanged.
