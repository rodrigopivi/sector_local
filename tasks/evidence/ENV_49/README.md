# ENV_49 • Street-level detail and visitor courtyard

Use Lugares → Monasterio de Santa Catalina, then walk west through the arch. Only the entrance court is accessible. The church, private rooms and other cloisters remain closed.

## Scale and references

The [street references](../../../references/santa-catalina/README.md) show substantial paired doors, prominent lintels and alternating commercial bays and domestic grilles. The Santa Catalina and cross-street kit previously used a fixed 1.32 m secondary door. Main and secondary widths now respond to storey height with a 2.56 m cap and space reserved for the adjacent piers. The San Francisco balcony and terrace families use 1.98 and 1.94 m openings. These are estimates for visual scale.

The [1981 Patio del Silencio photograph by LBM1948](https://commons.wikimedia.org/wiki/File:Arequipa,_Santa_Catalina_1981_01.jpg) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) guided the ochre plaster, arched silhouette, high window and planted court. The photo was studied locally. All game geometry was built in code. The 6 m passage and 15 m square court are provisional. The arrangement and direct connection to the visitor portal are design choices, with no claim of surveyed circulation.

## Comparison

| Camera | Previous WebGL 2 | Current WebGL 2 |
| --- | --- | --- |
| Moral shops | [Morning](views/before-0-shop.jpg) | [Morning](views/final-gl-0-shop.jpg) |
| Door proportions | [Morning](views/before-0-gallery.jpg) | [Morning](views/final-gl-0-gallery.jpg) |
| Diagonal entrance | [Morning](views/before-0-corner.jpg) | [Morning](views/final-gl-0-corner.jpg) |
| Visitor passage | [Morning](views/before-0-arch.jpg) | [Morning](views/final-gl-0-arch.jpg) |
| Entrance at night | [Night](views/before-4-visitor.jpg) | [Night](views/final-gl-4-visitor.jpg) |

[Bench](views/final-gl-0-bench.jpg) · [Court](views/final-gl-0-court.jpg) · [Return to the street](views/final-gl-0-exit.jpg) · [Night](views/final-gpu-4-court.jpg)

The wider leaves and projecting capitals improve the proportions of tall entries. Awnings and recessed shelves give the shop bays a different silhouette from the grilles. Repeated merchandise and regular plaster edges are still visible. The new benches are solid props without seating animations. The central passage now frames the courtyard tree and walls. The real courtyard shows more irregular masonry and more complex vaults.

## Verification

The walking test samples the floor with downward rays across the covered entry. The first build missed the Ugarte grade break inside the court. Splitting the slab at that station brought the route within the 1 mm tolerance. Tests also probe gate jambs, the bed, walls and bench footprints. The roofed passage excludes rain.

[Script](views.mjs) · [Baseline](views/before.json) · [WebGL 2](views/final-gl.json) · [WebGPU](views/final-gpu.json)

Run `node tasks/evidence/ENV_49/views.mjs final-repeat . gl` with a fresh tag for each review. The baseline is 16f81b7. The matched WebGL 2 views use the same pose, seed 33, 960 × 600 viewport, low texture quality and lighting phase 0 or 4. WebGPU covers selected views. Each pose settles for 1.8 seconds before 1.5 seconds of frame sampling. Headless Chrome measurements are display limited. No physical phone was measured.

Production output remained at 31 files, growing from 27,261,831 to 27,267,184 bytes. JavaScript compressed individually at gzip level 6 grew from 420,403 to 422,846 bytes.

All 457 tests passed. The morning WebGL 2 shop, gallery and visitor arch changed from 197, 119 and 42 median draws to 200, 122 and 45. Median CPU callback times changed from 3.8, 3.1 and 3.5 ms to 3.7, 3.5 and 3.8 ms. The courtyard used 40 draws. Both final backends recorded a 16.7 ms median interval and a worst pose p95 of 16.8 ms. Five-second rain checks cover the [entrance on WebGL 2](views/final-gl-wet.jpg) and [Moral corner on WebGPU](views/final-gpu-wet.jpg).
