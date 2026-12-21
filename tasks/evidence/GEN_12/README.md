# GEN_12 · Mercaderes greeting

The pilot is opt-in. Run `npm run dev` and append one of these query strings to the local URL.

| Query | Content | Checkpoint |
|---|---|---|
| `?pilot=mercaderes` | Dawn, jacket, green display bike, 57° shot | Revision 2 |
| `?pilot=mercaderes&night` | Cream knit, evening greeting, Noche preset. Tap Lluvia for rain. | Same revision 2 |
| `?pilot=portales` | Seed 8 stock, cream knit, red bike, 50° shot, new directions | Revision 3 |
| `?play` | Ordinary walk in the plaza | No pilot |

Walk forward about two metres with W or the stick. E or Saludar opens the over-the-shoulder conversation. Salir or Escape cancels. Siguiente then Terminar, or Omitir, grants the one pilot flag. Move right toward the shop’s display bicycle to inspect it. The existing rideable bikes remain in the plaza. The pilot inherits changes in weather and time without exchanging clothing mid-scene. Use a fresh browser context to replay a completed revision. No campaign checkpoint is involved.

## Authoring

Run `node tools/generative/packagePilot.mjs` after editing the six source records, catalog or variants in `content/pilot`. It rebuilds the canonical day index, night preset and independent Portales example through the installed city policy. The static directories under `public/pilot` can be copied to the corresponding deployed `pilot/` directories without recompiling game code. Resources are all registered locally. New outfits, casting bindings and capability grants still require an engine release. The host selects a closed set of local URLs and validates again before applying stock to the existing market. The launch selection supplies the initial approach position and lighting. There is no arbitrary URL loader.

## Reproduce

Run from the project root with the production preview on 4173 and the development server on 5173. Run the browser studies sequentially.

```sh
node --test tests/gen_12.test.mjs
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python npm test
node --test --test-concurrency=1 tests/riding.integration.test.mjs
node tasks/evidence/GEN_12/measure.mjs
node tasks/evidence/GEN_12/matched.mjs
for mode in gpu gl; do
  node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:4173 "$mode" mercaderes
  node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:4173 "$mode" 'mercaderes&night'
done
node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:4173 touch 'mercaderes&night'
node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:4173 gpu invalid
node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:4173 gpu portales
node tasks/evidence/GEN_12/play.mjs http://127.0.0.1:5173 gpu portales
```

## Integrated checks

Implementation `caf2cc2` on main. No added dependencies. Focused tests cover the content compiler, malformed inputs, the two daytime variants, night clothing, ten complete assembly and release cycles using the real resident body data, shared material lifetime and a deliberate compilation failure. Each activation adds one keeper and one decorative bike, with two matching blockers in traversal and pedestrian simulation. After each release, the scene and both block lists return to their original sizes.

The browser harness tested E, keyboard movement, emulated touch movement, Saludar, Cancel, escape on both lines, deliberate skip, completion, restored movement, bike inspection and reload. Ten cancelled attempts never granted the flag. The revision 2 and revision 3 saves held their respective single terminal flag. Intercepting the registered response with a malformed pack left the normal plaza spawn and no pilot save. The development check used the existing Bici shortcut after the Portales greeting, mounted the stock bike and accelerated. It did not ride the entire connecting route.

The original centered spawn hid the keeper behind the protagonist. The final spawn uses the midpoint of the entry and speaker X positions to expose the keeper on the left. The production startup series and the development bike check predate this 0.87 m lateral adjustment. The following matched scene study and gameplay pictures use the adjusted pose. The first attempt at the development comparison hit an unfinished WebGPU pipeline when teleporting from the ordinary plaza during background warmup. The harness now settles for three seconds before the teleport. This remains a risk for immediate debug teleports.

## Production measurements

[Raw results](metrics.jsonl) from three fresh Chrome contexts per selection per renderer, seed 33, Low, 960 × 600. Times in milliseconds. Ready is navigation to visible walk controls. Transfer counts completed resource timing entries at that point, excluding the navigation document and later streaming. Frame intervals cover 90 callback gaps at the plaza spawn or during the first greeting. These different views describe interactive cost and cannot establish a same-camera regression.

| Renderer | Selection | Ready, first / second / third | Median p95 | Worst gap | Resource transfer bytes |
|---|---|---|---:|---:|---:|
| WebGPU | Ordinary | 3121 / 3004 / 2966 | 22.8 | 29.9 | 20,556,374 |
| WebGPU | Mercaderes | 4468 / 4007 / 4043 | 17.8 | 91.3 | 20,579,297 |
| WebGPU | Portales | 4029 / 4018 / 4155 | 17.2 | 18.0 | 20,579,326 |
| WebGL 2 | Ordinary | 9908 / 3571 / 3620 | 22.5 | 32.4 | 20,556,374 |
| WebGL 2 | Mercaderes | 16970 / 5061 / 5002 | 17.7 | 32.6 | 20,579,297 |
| WebGL 2 | Portales | 5071 / 5155 / 5005 | 17.4 | 19.8 | 20,579,326 |

The first WebGL 2 launch was slow. Recheck cold launch on hardware. The default route requested zero pilot files. Each opted-in route requested one pilot script and one pack. No production debug API was present. The production build went from 27,343,843 bytes across 31 files to 27,414,338 across 38 (+70,495 raw, +26,765 separately gzipped). The complete three-pack output including manifests occupies 10,084 bytes. No new art assets. Headless results cannot establish phone or laptop GPU performance.

## Visual review

| View | WebGPU | WebGL 2 |
|---|---|---|
| Dawn | [Approach](gpu-mercaderes-start.jpg) · [Greeting](gpu-mercaderes-greet.jpg) | [Approach](gl-mercaderes-start.jpg) · [Greeting](gl-mercaderes-greet.jpg) |
| Rainy night | [Approach](gpu-mercaderes-night-start.jpg) · [Greeting](gpu-mercaderes-night-greet.jpg) | [Approach](gl-mercaderes-night-start.jpg) · [Greeting](gl-mercaderes-night-greet.jpg) |

Against the [GEN_02 night reference](../GEN_02/views/ref-gl-rain-pilot-ots.jpg), the speaker stays on the stone pier between bright textiles and the doorway. The cream knit outlines the torso and the warm light keeps the eyes visible. The window still draws attention and the player’s hair obscures part of the display. [Portales](gpu-portales-greet.jpg) tightens the framing and changes the stock. The [touch view](touch-mercaderes-night-greet.jpg) leaves less torso above the panel. The dialogue owns the screen until the follow camera returns. The keeper has idle and head motion with subtitles only. No recorded dialogue or lip sync.

## Matched overhead

[Raw scene data](paired.jsonl) · [WebGPU off](gpu-off.jpg) · [WebGPU on](gpu-on.jpg) · [WebGL 2 off](gl-off.jpg) · [WebGL 2 on](gl-on.jpg).

The development placement hook put the protagonist at the final spawn for both routes. Three fresh context pairs per renderer, seed 33, Low, 960 × 600, dawn, same camera position and quaternion in all 12 samples. Each pair sampled 90 animation callback intervals per state after settling. WebGPU median paired p95 change was −1.7% and WebGL 2 was −3.9%. The largest gap across all matched samples was 23.6 ms. Variations near the display cap do not establish a speedup. The visible scene changed from 169 to 173 draws and 1,750,942 to 1,779,623 triangles in each pair. All samples reported 60 textures. The geometry cache varies with the initial spawn and background preparation. Use the assembly tests for teardown ownership.

The keeper stands just left of the protagonist, leaving the central doors clear. The front wheel and basket sit to the right in front of the bookshop. Existing shoppers stay at the left window and the light and stone appearance are consistent. The keeper and player remain close together in projection, especially on narrow viewports.

## Verification ledger

- Focused GEN_12 checks passed 4/4. Production build and strict type check passed. Scope and board checks passed.
- The first full npm test passed 676/677. Default keyboard riding exceeded its frame budget. All three riding tests then passed in isolation.
- After the approach adjustment, the full final build suite with `node --test --test-concurrency=2 tests/*.test.mjs` and the GNM environment above passed 674/677 with no skips. The default debug overlay timed out waiting for frame samples, WebGPU keyboard riding timed out waiting for heading and WebGL 2 riding exceeded its timing threshold.
- All three passed unmodified on the same build with `node --test --test-concurrency=1 --test-name-pattern='debug menu, Part jumps, tools and hooks on default renderer|ride a parked bicycle with the keyboard' tests/debug.test.mjs tests/riding.integration.test.mjs`. [Serial log](isolated.txt). The failures under concurrent load remain unresolved.
- QA_28 still owns the independent data edit, device gaps, city substitution, rollback and adoption decision. This integration does not promote the pilot into the campaign.
