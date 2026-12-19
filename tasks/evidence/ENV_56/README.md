# ENV_56 • Mercaderes street fronts

19 December 2026. The eight rows in [frontages.ts](../../../src/mercaderes/frontages.ts) specify 54 lots. Widths, heights, colours and locations are visual estimates. The [reference catalogue](../../../references/mercaderes/README.md) supplies visual studies only.

## Street review

| Block | North side | South side |
| --- | --- | --- |
| 1 | [Shops and tall openings](views/after-gl-0-first.jpg) break up the first run with low glass and a higher cornice. The stone still looks cleaner than [the photograph](../../../references/mercaderes/raking.jpg). | [Peach house looking back to the arch](views/after-gpu-0-peach.jpg) picks up the pale trim and projecting balustrades in [the axial view](../../../references/mercaderes/axis.jpg). The upper ornament is simplified. |
| 2 | [Before](views/before-gpu-0-bank.jpg) and [after](views/after-gpu-0-bank.jpg). A gridded screen, deep entrance and carved crest replace generic balconies. The [real portal](../../../references/mercaderes/portal.jpg) has finer relief. | [Timber gallery](views/after-gl-0-timber.jpg) follows the deep shade of [the balcony study](../../../references/mercaderes/timber.jpg). At Piérola the [old square corner](views/before-gpu-0-corner.jpg) becomes a [turning iron balcony](views/after-gpu-0-corner.jpg) with a clipped corner and roof. The [original](../../../references/mercaderes/pierola.jpg) has more intricate ironwork. The southwest quadrant is provisional. |
| 3 | The mix of tall upper openings and low shops echoes [the walk](../../../references/mercaderes/walk.jpg). Repeated frames remain visible along the [third block](views/after-gpu-0-third.jpg). | [Rainy displays](views/after-gpu-4-shops.jpg) reproduce the pools of light in [the night study](../../../references/mercaderes/night.jpg). Goods still read as silhouettes and shop names repeat. |
| 4 | [Shutter row](views/after-gl-0-last.jpg) provides a lower skyline. | [Painted fronts and gallery](views/after-gl-4-fourth.jpg) have a darker stretch between lamps. Both sides east of Peral lack verified continuous photography, individual addresses and corner details. Keep these as adjustable infill until those views are available. |

[Interbank](https://interbank.pe/pequena-empresa/financiamiento/financiamiento/carta-fianza) lists Mercaderes 217. [Encuentro](https://encuentro.pe/fotorreportajes/arequipa-monumental/) identifies the Roman clock on the bank. The [westward view](../../../references/mercaderes/bank.jpg) informs the north-side placement. [Clock detail](views/after-gpu-0-clock.jpg) is on the same building. World X 218 m, width 22 m and clock position on the west wing remain estimates. The clock is decorative.

## Checks and cost

Run `node --test tests/mercaderesFrontages.test.mjs`. Checks include lot boundaries, gallery seams, 1.8 m house entry widths, recessed shop doors, three 15 cm bank risers and balcony returns. These are closed façades. The street surface stays level at the bank. The street-facing ray sample found no overlapping nearest faces after correcting shutter depth, lintels and corner backing. Sampling cannot rule out every angle or hidden intersection.

Run `node tasks/evidence/ENV_56/views.mjs review-gpu . gpu` and repeat with `review-gl . gl`. [Before GPU](views/before-gpu.json) and [GL](views/before-gl.json) used d204afd. [After GPU](views/after-gpu.json) and [GL](views/after-gl.json) include the intervening bicycle integration. Each has 78 matching views at 960 × 600, seed 33, low textures, both directions in morning, dusk and rainy night plus morning and night details. No browser errors. [Dusk toward the plaza](views/after-gl-2-135west.jpg).

Median draws unchanged in all 156 pairs. Bank 97, corner 181, rainy shops 45 on WebGPU and 30 on WebGL 2. Bank triangles increased from 1,040,305 to 1,053,405. Each 400 ms stationary sample had p95 at most 16.8 ms. The separate rain transition peaked at 33.3 ms on WebGPU and 166.7 ms on WebGL 2 after the change (previously 33.3 and 33.4 ms). This single GL spike warrants a repeat on hardware. Headless Chrome is display limited and does not establish mobile performance.

[Geometry counter](../ENV_55/geometry.mjs) reports 27,652,252 → 28,613,384 bytes for block vertex and index buffers, excluding shared signs and textures. Against a clean build of 74a66d8 including bicycles, production output grew from 27,316,533 to 27,325,733 bytes, gzip JS from 443,233 to 447,547 bytes. Both builds contain 31 files. No new runtime assets.

Three fresh WebGL 2 runs using only the final westward camera (480 m) at morning and dusk before toggling night rain peaked at [50 ms](rain1.json), [16.8 ms](rain2.json) and [16.8 ms](rain3.json). They did not reproduce the full capture spike. The shorter camera sequence changes the load history, so its cause is unresolved. Combined build and npm test passed 528/528.
