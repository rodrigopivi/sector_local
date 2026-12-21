# GEN_08 · Parked bicycle at the Mercaderes greeting

Base 643dc1d. The [160-byte definition](../../../content/pilot/bicycle.json) matches GEN_31 revision 2. It binds one decorative bicycle at (125.733, −0.010, −68.583), yaw −1.6268 radians. The stand already supplies the quarter-turn.

## Integration

GEN_12 should call pilotBicycle with the resolved scene and, when available, the existing bicycle material. Add the returned mesh and block once per active session. On teardown remove the exact block and call dispose. The adapter releases its geometry and any material it owns. The internal ParkedBicycle uses the main plaza asset convention. Never add it to parkedBicycles, the traversal bicycle map or a ride prompt. The host must release the previous session before installing another copy.

The shared fork steering raises the front tyre about 7 mm at the authored pose. The adapter pitches the assembled bicycle to seat both tyre rings and adjusts the deployed support. The static mesh uses the existing vertex colour and metalness/roughness attributes. Its oriented obstacle expands to cover the grips and basket. Default half-width 0.433 m, half-depth 0.910 m. The 2.2 m passing strip, door opening, city solids and both GEN_02 camera booms remain clear. At lean −0.30 and steer −0.60 the grip envelope can reach 14 mm over the flush drain. No ground contact touches it. The two captured paint variants both clear the drain entirely.

## Checks

Run from the root with GEN_25 fixtures available.

```
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python node --test --test-concurrency=2 tests/gen_*.test.mjs tests/bicycle*.test.mjs tests/riding.test.mjs
npm run build
node tasks/evidence/GEN_08/views.mjs
node --test --test-concurrency=1 tests/riding.integration.test.mjs
python3 tasks/dispatch.py scope GEN_08
python3 tasks/check.py
```

157 focused framework and bicycle tests passed. All four GEN_08 checks passed again after strengthening doorway and clearance assertions. The GEN_04 alternative also exercises zero lean and no basket. Three headless riding checks passed with the ordinary game, covering both keyboard renderers, touch, reduced motion and dismounting. The prop itself was separately tested against the real ride controller. Production build and typecheck passed, byte-identical to the GEN_04 combined baseline. The full game suite was not repeated for this isolated adapter.

## Matched views

The dev-only capture injects the resolved mesh into the GEN_02 stand view. Preserve prior runs in qa-output/GEN_08 before recapturing. The colour comparison changes only paint. The control has no pilot bicycle. Scene seed 33, low quality, 960 × 600.

| View | Control | Bottle green | Oxblood |
|---|---|---|---|
| WebGPU dawn | [Empty](gpu-base-dawn-pilot-stand.jpg) | [Green](gpu-green-dawn-pilot-stand.jpg) | [Red](gpu-red-dawn-pilot-stand.jpg) |
| WebGPU rainy night | [Empty](gpu-base-rain-pilot-stand.jpg) | [Green](gpu-green-rain-pilot-stand.jpg) | [Red](gpu-red-rain-pilot-stand.jpg) |
| WebGL 2 dawn | [Empty](gl-base-dawn-pilot-stand.jpg) | [Green](gl-green-dawn-pilot-stand.jpg) | [Red](gl-red-dawn-pilot-stand.jpg) |
| WebGL 2 rainy night | [Empty](gl-base-rain-pilot-stand.jpg) | [Green](gl-green-rain-pilot-stand.jpg) | [Red](gl-red-rain-pilot-stand.jpg) |

At dawn the curved step frame, mudguards and wire basket read clearly. The frame colours separate well. The thin spokes alias at low quality. Against the dark bookshop at night the wheels remain legible against the paving but the basket and paint lose contrast. No lighting changes were made.

The mesh adds 6,186 triangles and 816,552 geometry bytes. Both renderers gained one draw (179 to 180 at dawn, 176 to 177 in rain). No reported browser errors. All short headless samples had median frame intervals of 16.7 ms and p95 of 16.7–16.8 ms. No sustained GPU or phone performance claim.
