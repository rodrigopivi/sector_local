# GEN_13 · Mercaderes block one

The control is 61689c2 (game code a8c7ec4). The compiled game is c75f282.
[Block one](../../../content/districts/mercaderes/block-01.json) replaces the first two tuple rows.
The file is a trusted local build input. There is no runtime fetch, remote pack parsing or streaming.

## Authoring

Each side runs east to the first junction. The original plaza joins are X 86.6 and 89.7 m.
Give each lot a unique ID, east limit in metres (or "crossing"), style, height, floor count,
bay count, zero-based entry in façade-local order, unsigned 32-bit seed and six-digit RGB wash.
End a lot at every wall bend. Use one floor for display and shutter rows.
The shop dimensions, lamp inset and rain setback are metres. Preserve the pilot address,
its three bays and central entrance until the corresponding pack and reference are reviewed.
The peach façade's applied ornament is sized for its original three storeys.

The existing route still owns normals, collisions, the west grade blend and paving.
The builder uses the same street level, corner return heights, lamps, signs and display stock override.
Blocks two through four retain their authored builders, including the bank and clock.
GEN_22 should retain the parcel objects and their plan map together for a block lifetime.
ENV_59 can locate an entrance at local u = (entry + 0.5) × width / bays − width / 2
and sample the route floor at the corresponding world point. No new door is traversable.

## Reproduction

Use the GEN_25 environment and a separate reference checkout with dependencies installed.
Choose fresh tags for repeat captures.

```sh
npm run build
node --test tests/{gen_02,gen_06,gen_13,gen_32,rain,mercaderes*}.test.mjs
npm test
node tasks/evidence/GEN_13/views.mjs before /path/to/reference
node tasks/evidence/GEN_13/views.mjs compiled
python3 tasks/dispatch.py scope GEN_13
python3 tasks/check.py
```

51 focused tests passed. GEN_02 reproduces the pinned parcel, buffer, lamp, collision and floor checks.
GEN_13 drives the real walker and bicycle in 1/60 s simulation steps between X 85 and 184 at Z −65
in both directions. Existing traversal checks also follow both pavements. These are simulated inputs.
The alternate fixture splits the second north house at X 108, giving 13 lots with no renderer change.
The seed-only fixture compares triangle attributes outside that house, all subsequent blocks and lamp anchors.
The four independently culled stone/glass pairs remain intact.

## Comparison

The capture runner reuses GEN_02 at 960 × 600, low quality and seed 33.
[Matched captures](views/) include the original pilot camera, both approaches, the northern gallery,
peach façade, southern shutters and both returns at Jerusalén and San Juan de Dios.
At dawn the cornices still meet across the taper, with the same lamp placement and sightlines along the street.
Both returns retain the barred side streets and their original blank distant walls.
At rainy night the recessed pilot door remains dark between the displays. The backlit textiles still
lose detail and the unlit books have low contrast. Pedestrians and rain can move between frames.
This conversion aims for parity with the accepted game. It adds no surveyed dimensions or new artwork.

The Vite size reports sum to approximately 1,545.08 → 1,548.20 kB JavaScript
and 502.06 → 503.38 kB compressed. No new asset download. Short headless samples are display-capped
and cannot establish hardware GPU cost or mobile performance.

32 matched pairs ran with no page errors. Median frames were 16.7 ms everywhere and the largest
p95 was 16.8 ms. Median of pose CPU medians was 3.30 → 3.20 ms on WebGPU and 3.55 → 3.30 ms
on WebGL 2. Draw medians matched in 31 pairs. The WebGPU rainy shutter view went from 134 to 75
draws, consistent with wet reflection pass timing. Do not count this as a saving.

The parallel suite exceeded the cycling frame interval assertions on both renderers
(23.61 and 25.14 ms). A separate run of
`node --test --test-concurrency=1 tests/riding.integration.test.mjs` passed 3/3
(17.44 and 17.05 ms riding). No timing assertions were changed.

The parallel npm test run finished with 831 passes, 3 failures and 2 skips. Alongside the two timing failures, the Caminar browser session stalled for over four minutes and I terminated that Chrome instance. A fresh `node --test tests/traversal.test.mjs` passed 16/16.
