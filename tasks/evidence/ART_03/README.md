# ART_03 • Street textures, first pass

[Compare the matched frames](index.html) · [Startup report](startup-budget.json) · [Previous budget](../QA_10/integration.md) · [Asset sources and bake](../../../assets/README.md)

## What changed

Three 512 px JPEG maps (397,213 bytes combined) replace 12,038,910 bytes of 2K street JPEGs at startup. High streams three 1024 px UASTC KTX2 maps with 11 mip levels (3,842,433 bytes) and local decoder resources after control. Low keeps the JPEGs. Coarse pointers default to Low. Use `?quality=low` or `?quality=high` for paving only. Both dry and rainy materials receive the upgrade together.

## Cold load

Headless Chrome 159.0.8154.59 on Mac, local preview, build `873e6bd`. All four configurations transferred 14,822,367 bytes in 16 requests through control against the 30 MB target. The previous run transferred 26,463,317 bytes. High added 4,411,120 bytes after control for a dry total of 19,233,487 bytes. Rain added 2,691 bytes only after Lluvia. This saves 44% through control and 27% overall on the dry route.

| Renderer | Viewport | Previous control ms | Current control ms |
| --- | --- | ---: | ---: |
| WebGPU | 1280 × 720 | 2088 | 2139 |
| WebGPU | 800 × 450 | 2200 | 2145 |
| WebGL 2 | 1280 × 720 | 3850 | 3803 |
| WebGL 2 | 800 × 450 | 3599 | 3443 |

These single local runs show no consistent timing gain. Neither viewport measures physical phone performance.

## Route and visual review

Use `0ce3e26` with the audit cameras in src/tour.ts and tools/check-scenery.mjs from `873e6bd` for Original. Build with `npm run build` and run `SCENERY_DIR=qa-output/ART_03/compare node tools/check-scenery.mjs --baseline`. Repeat on `873e6bd` without --baseline, retaining the original output. Run `STARTUP_DIR=qa-output/ART_03/budget node tools/startup-budget.mjs` separately on the revised build.

The gallery covers 56 frames at 1280 × 720, DPR 1, reduced motion, seed 419 and matched animation instants. Each renderer folder under paving contains its route measurements. For each of eight views, four warmups preceded twelve samples. Median CPU callback times across 96 samples per configuration follow. Median draw counts per view were unchanged.

| Renderer | Original ms | High ms | Low ms |
| --- | ---: | ---: | ---: |
| WebGPU | 1.90 | 2.10 | 1.70 |
| WebGL 2 | 1.70 | 1.60 | 1.50 |

These timings exclude GPU completion and cannot establish sustained FPS.

[Photo 10](../../../references/10.jpg) shows rows of grey stones converging along the arches. The real road is lighter in daylight and has irregular repairs that the repeating game surface lacks. High preserves the close joints at dawn, with slightly brighter distant paving. Low softens the grain. The lamp reflection remains readable on wet stones. I saw no new seams or missing arches in these views. The organ and dry night fountain provide controls away from the street. Two positions half a metre apart cannot rule out shimmer during a longer walk.

Mean absolute channel differences from Original at Adoquines, on a 0–255 scale, in WebGPU / WebGL 2 order.

| View | High | Low |
| --- | ---: | ---: |
| Dawn | 0.85 / 0.85 | 2.03 / 2.05 |
| Rainy night | 0.38 / 0.37 | 0.81 / 0.81 |

On both renderers the rainy close-up matched High exactly when the upgrade completed during rain. Intentionally blocking the stream produced the exact Low image. The decoder warnings in the blocked cases were expected.

## Still open

The archive toggle shows ART_02 dawn stills at Calle Flores and Órgano. The earliest available revision already includes ART_06, so the original ART_02 executable is unavailable for a matched three-build run. Geometry compression, LOD and culling work, sustained motion review, clue checks and physical laptop and phone tests remain open.

## Arcade visibility • 14 December 2026

From `f853474` to `b113c9c`, the player camera tests a padded box around each static instanced arcade batch after Three's sphere test. The box stays aligned with its frontage. A row with even one visible end stays intact. Other cameras retain their normal visibility checks, including shadow and reflection passes. Recompute these bounds if instance transforms become dynamic.

[All 56 comparisons, SHA-256 pairs and frame samples](arcades.json) · [Misti](arcades/Amanecer-Misti.png) · [Municipal gallery](arcades/Amanecer-Galería%20municipal.png) · [San Agustín](arcades/Tarde-Soportales.png) · [Rain on Flores](arcades/Noche-Calle%20Flores-rain.png)

Build each revision with `npm run build`. Use the harness from `b113c9c` for both, running `SCENERY_DIR=qa-output/ART_03/before-box node tools/check-scenery.mjs --arcades` and changing before-box to after-box for the second run. Compare each corresponding PNG with tools/capture.mjs compareImages and SHA-256. Same headless setup as above. All 14 views × two renderers × two paving levels had zero differing pixels and identical file hashes. Each linked image represents both sides of its High WebGPU pair.

| Renderer | Draws before → after | Submitted elements before → after | Median callback ms High | Median callback ms Low |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 1,397 → 1,291 | 64,953,177 → 59,777,073 | 1.8 → 1.6 | 1.7 → 1.7 |
| WebGL 2 | 1,159 → 1,053 | 52,224,981 → 47,048,877 | 1.6 → 1.6 | 1.6 → 1.6 |

Counts sum the mean frame from each view, including secondary passes. The vertices field counts submitted indices or vertices multiplied by instance count. Both paving levels returned the same counts. The main script transfer rose from 271,038 to 271,230 bytes. The CPU timings do not establish an FPS improvement.

In the Misti view both towers and the ridge remain distinct while WebGPU draws drop from 102 to 85. The Municipal gallery keeps the uninterrupted rhythm of columns, lamps and benches in [photo 20](../../../references/20.jpg), though the floor looks darker and the bench spacing more regular. San Agustín retains the two rows of arches and recessed doors in [photo 30](../../../references/30.jpg). Its stone still lacks some of the dark staining along the real arch joints. Rain on Flores preserves the lit arcade all the way to the corner. These stills cover fixed poses only.

## Foliage integration and arcade floor detail

[ENV_21 uploads](foliage-uploads.json) · [Combined startup before floor changes](foliage-startup.json) · [First distance trial](floor-trial.json)

After merging Iris's fixed PNG, the two-launch upload check on 6adc6ec returned the exact reference A texels on WebGL 2 and WebGPU. Verify with `LEAF_LAUNCHES=2 node tools/check-leaf-texture.mjs uploads` and `shasum -a 256 -c assets/SHA256SUMS`. The combined startup audit on 0b62409 recorded 14,869,478 bytes through control and another 4,411,120 bytes for detailed paving. Iris's 26.51 MB result used the earlier paving system.

### Floor geometry

Each repeated bay has 42 floor tiles per level. The mesh keeps the top surface and upper bevel of every tile at every distance. One index buffer per frontage places sides, lower chamfers and bottoms last. Shortening the draw range skips 18 triangles per tile, or 22,680 triangles per full 15-bay frontage per pass. There is no additional draw call. The index buffer adds memory. This is a rendering optimization for procedurally generated geometry. Mesh compression remains separate.

The distance test uses the nearest point on the entire covered walk. At a 56° vertical field of view the switch occurs at roughly 45 m, moving to 81 m at 33°. The first trial used distance and field of view alone (entry index-CPB6HByw.js). It changed a strip behind the railing in the Municipal gallery view, 41 pixels on WebGPU and 50 on WebGL 2. Misti also differed at five pixels on each renderer. Both paving levels exhibited the same discrepancies. The revised version preserves full geometry above half the first storey. The tests exercise changes of height, zoom and proximity to either end of rotated runs with different bay counts.

Use `npm run build` at 0b62409 and f8af5b3, followed by `SCENERY_DIR=qa-output/ART_03/before-lod node tools/check-scenery.mjs --arcades` and the same command with final-lod respectively. Compare matching PNGs using SHA-256 and tools/capture.mjs compareImages. The configuration and counting method match the arcade visibility run above.

[Final measurements and exact comparisons](floor-lod.json) · [Elevated view](floor-gallery.png) · [Rainy night](floor-rain.png)

All 56 final PNG pairs matched byte for byte. The distant arcade floor line behind the Municipal railing is restored. The darker floor and regular bench spacing compared with photo 20 remain. The night view retains the tower reflections and the dark garden edge. Each linked High WebGPU capture represents both sides of its matched pair.

| Renderer | Route draws | Submitted elements before → after | Median callback ms High | Median callback ms Low |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 1,291 | 59,777,073 → 58,824,513 | 1.90 → 1.70 | 1.70 → 1.70 |
| WebGL 2 | 1,053 | 47,048,877 → 46,368,477 | 1.70 → 1.45 | 1.50 → 1.50 |

Both settings returned the same geometry counts. Entry transfer increased from 271,038 to 271,426 bytes. The three index arrays occupy 47,880 bytes each before any driver overhead. The fixed views establish a small reduction in submitted geometry. They do not measure a sustained frame rate or exclude visible transitions while moving on a high-DPI display.

## Indexed arcade geometry

[Meshopt bake, comparison and delivery decision](mesh/README.md) · [Combined startup](mesh/startup.json)

Reusing vertices reduced the three arcade geometry buffers by 4,105,208 bytes. The optional bake stays outside the browser bundle. See the report for exact WebGL 2 matches and the separate WebGPU differences.

## Upper Municipal gallery • 15 December 2026

[Compare five lighting states](gallery/index.html) · [Reference 20](../../../references/20.jpg) · [Exact pairs and samples](gallery/route.json)

The optimized gallery at 17d7792 applied the shadow under the cornice to the top of the upper floor. The revised finish at f3f54c0 reduces that shadow and estimates daylight reflected through the openings from the viewer's position. This is a soft approximation on the stone material. It adds no reflection pass and fades as the fixtures come on. There is no rain coating under the gallery. Benches use separate slats, open iron frames and small feet. The pots have darker, individually angled leaves.

The side openings now produce the soft vertical highlights seen in photo 20. The aisle stays darker near the benches and the boards have visible gaps. The photograph still has finer iron scrollwork, more varied furniture placement and a brighter opening at the far end. The photo and game have different outdoor lighting. The comparison supports this local change only.

Build both revisions and use tools/check-scenery.mjs from f3f54c0 with `SCENERY_DIR=qa-output/ART_03/gallery-base node tools/check-scenery.mjs --gallery` and then gallery-final for the second build. Headless Chrome 159.0.8154.59 on Mac, 1280 × 720, DPR 1, reduced motion and seed 419. The viewer uses High WebGPU. The report includes both rendering backends and both paving settings. A zero delta means equal PNG bytes. Other entries contain decoded RGB differences from tools/capture.mjs. Both Bóvedas and rainy Catedral matched byte for byte in all four configurations. The gallery and its exterior at Bandera changed in all four.

| Eight views | Draws before and after | Submitted elements before → after | High CPU ms | Low CPU ms |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 796 | 33,525,167 → 33,875,567 | 1.50 → 1.90 | 1.60 → 1.80 |
| WebGL 2 | 625 | 24,656,299 → 24,919,099 | 1.50 → 1.50 | 1.60 → 1.70 |

Counts are summed mean frames. CPU values are median callbacks after four warmups and twelve samples per view. The higher measured CPU cost warrants a hardware check. No GPU timing or sustained FPS is inferred. Entry transfer rose 577 bytes to 272,036. The three arcade geometry buffers increased 131,248 bytes to 7,978,664 as measured by `node tools/bake-scenery.mjs --arcades`. The prior baked binary remains archived with the revision that produced it.

## Exterior sillar and ironwork • 15 December 2026

[Compare all three portales in daylight and rain](fronts/index.html) · [Frame samples and exact comparisons](fronts/route.json)

The geometry and finish use one opening profile per storey. Mortar follows the wedge angles. Individual stones sample deterministic tones on either side of the crown. The shader softens narrow joints with distance and concentrates runoff below ledges. Bay counts and the decorative divisions remain model estimates.

- [Flores, photo 10](../../../references/10.jpg). The lanterns stand above the projecting arms. The diagonal supports now return to the wall and the curled iron fills the space below each arm. The reference has finer scrolls and less regular lantern spacing.
- [Municipal, photo 21](../../../references/21.jpg). The upper round columns and simpler crown stay distinct from the other two frontages. The darker reveals and lighter faces separate the ring from the shaded vault. The stone still reads warmer at sunrise than the daylight reference.
- [San Agustín, photo 30](../../../references/30.jpg). A single stepped support aligns with each pier below the gallery. Radial joints, a projecting keystone and darker edges under the ledge replace the uniform band. The real carvings and erosion are more varied. The bright flecks along pavement joints still need a motion check.

Use the tour cameras and harness from db27553 on both builds. For the baseline use 54866ec with only src/tour.ts and tools/check-scenery.mjs from the revised build. Run `npm run build` then `SCENERY_DIR=qa-output/ART_03/fronts-base node tools/check-scenery.mjs --fronts` and repeat with fronts-final for db27553. Entry files were index-8IsIFvGL.js and index-B877Mg-C.js. The viewer uses High WebGPU. The report records all 40 pairs, SHA-256s, exact RGB differences and 12 frame samples after four warmups per pose. Headless Chrome 159, 1280 × 720, DPR 1, seed 419 and reduced motion. The Órgano control differed by 213 pixels in each configuration. All changes were within columns 0–14, where the open doorway shows the exterior. No change reached the instrument.

| Ten views | Draws | Submitted elements before → after | High CPU ms | Low CPU ms |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 613 | 21,938,025 → 22,128,969 | 3.25 → 4.50 | 3.10 → 4.30 |
| WebGL 2 | 521 | 18,196,173 → 18,342,957 | 3.40 → 3.25 | 3.85 → 4.10 |

Draw counts were unchanged. Counts sum mean frames per pose. Median instrumented callback time increased on WebGPU. Hardware and sustained frame timing remain open. Script transfer grew by 751 bytes with matched audit cameras. Geometry buffers grew by 37,536 bytes to 8,016,200 across the three frontages using `node tools/bake-scenery.mjs --arcades`. No extra runtime assets were introduced.

## San Agustín pavement and arch cost

[Step through 11 matched floor crops](joints/index.html) or inspect [samples, PNG hashes and deltas](joints/route.json). Each pair lists 9ec2b8e followed by 307b689. Use the latter's src/tour.ts and tools/check-scenery.mjs on both builds for matching cameras. Run `npm run build` then `SCENERY_DIR=qa-output/ART_03/joints-final node tools/check-scenery.mjs --joints` with a distinct directory for each build. Chrome 159 headless, 1280 × 720, DPR 1, reduced motion, seed 419. Each configuration covers 11 dawn poses spaced 1 cm apart, four other dawn views and two rainy night views.

[Photo 30](../../../references/30.jpg) shows subdued but legible joints beneath the arches. The old floor flashed in dotted rows. The new rolled edges leave a quieter floor, though some diagonal joints fade too far at distance and the stone still looks warmer and more regular than the reference. The simpler arch curves read smoothly at this scale in the [night view](joints/rain.png). A narrower trial reduced bright spots but increased close dark spots from 152 to 321 on WebGPU High. The chosen 12 mm edge uses upward shading and a softer dark lip.

Count pixels differing by more than 20 luma levels from the mean of four axial neighbors two pixels away, using Rec. 709 weights on 8-bit RGB. The walk samples 150 × 29 pixels at (375,670) in each frame. The close view samples 160 × 135 at (655,335). Mean absolute luma change across ten steps includes real camera motion. High and Low agreed within each renderer.

| Renderer | Walk bright | Walk dark | Mean change | Close bright | Close dark |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGPU | 1246 → 0 | 9 → 1 | 0.941 → 0.699 | 329 → 3 | 152 → 117 |
| WebGL 2 | 1235 → 0 | 8 → 1 | 0.942 → 0.712 | 334 → 3 | 155 → 120 |

| 17 poses | Draws | Submitted elements | High CPU ms | Low CPU ms |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 908 | 27,894,383 → 26,591,183 | 4.30 → 4.00 | 3.50 → 3.90 |
| WebGL 2 | 848 | 25,609,963 → 24,437,083 | 4.20 → 4.05 | 4.00 → 4.00 |

Draw counts stayed constant. Counts sum per-pose means. CPU is the median instrumented callback across 12 samples per pose after four warmups. WebGPU Low regressed in this run. Sustained hardware frame times and shimmer outside these crops remain unverified. Entry transfer grew 318 bytes. The offline `node tools/bake-scenery.mjs --arcades` geometry estimate fell from 8,016,200 to 7,084,088 bytes excluding textures, instance matrices and driver overhead. No runtime assets added.

## Arcade visibility at street corners • 15 December 2026

### Recheck of the pavement pass

The earlier WebGPU Low CPU increase did not reproduce. [Four fresh runs](bays/recheck.json) used 9ec2b8e with the audit cameras and c65edb7 in A/B/B/A order. Both entry hashes matched the previous builds and all 68 PNG hashes matched their respective archived frames. Median callback time was 1.40 ms each time, with 95th percentiles of 1.90, 1.80, 1.90 and 1.90 ms. Each run sampled 204 callbacks. The large difference in absolute times from the earlier session makes cross-session timing comparisons unreliable.

### Offscreen bays

The player camera now skips consecutive offscreen instances at the end of a static row. Keeping the start fixed preserves instance colors and indexing. Hidden bays before a visible one still cost work. Local boxes include a centimetre of slack on every side. The full row is restored even if a draw throws. Other cameras bypass this test.

Rebuild c65edb7 and the revised renderer with `npm run build`. Run the revised `tools/check-scenery.mjs` with Node and either `--joints` or `--bays`, setting a separate SCENERY_DIR per build and route. Same headless setup as the pavement pass. [Pavement results](bays/joints.json) reuse the previous baseline. All 68 PNGs matched exactly. Submissions fell by 72,048 elements per 17 poses on each backend, about 0.3%. Draw counts stayed constant. The entry script increased from 273,218 to 273,375 transferred bytes. Extra per-instance boxes live in CPU memory. No assets changed.

[Street corner measurements](bays/ends.json) compare c65edb7 with eada5f9. All 48 PNGs matched exactly, including the organ, fountain, vaults and rainy corners. The 12-pose sum of per-pose means fell from 22,939,572 to 20,014,758 submitted elements (12.75%) with 555 draws on both renderers and both quality presets. Municipal east at sunset saved 40.29% while Municipal west saved nothing. The view direction matters. Median instrumented CPU time went from 1.30 to 1.40 ms on WebGPU High, held at 1.40 ms on WebGPU Low and held at 1.20 ms on WebGL 2 High and Low. These captures do not establish a sustained frame-rate change.

The [south end of San Agustín](bays/south.png) keeps the shadow under the upper gallery and the last pier at the right edge. At [Municipal east in rain](bays/east.png) the lit arches still recede behind the corner. Compared with [photo 30](../../../references/30.jpg), the sillar remains uniform and the side streets have sparse window detail. The photo shows the materials and arches from a different angle.

[QA_10 rerun](bays/startup-budget.json) on eada5f9 with `STARTUP_DIR=qa-output/ART_03/ends-startup node tools/startup-budget.mjs` passed all four scenarios with no errors. Conservative transfer was 14,871,815 bytes against 30,000,000. First control took 1,678–1,679 ms on WebGPU and 2,606–2,783 ms on WebGL 2. Compact viewports share the same headless host. Physical laptop and phone tests and the original ART_02 executable remain outstanding.

## Side-street openings • 15 December 2026

Compare San Agustín north at dawn [before](streets/ends-final-dawn.png) and [after](streets/streets-new-dawn.png), and the south end in rain [before](streets/ends-final-wet.png) and [after](streets/streets-new-wet.png). [Photo 34](../../../references/34.jpg) shows dark recessed doors, pale surrounds and a muted yellow building beyond the corner. The new panels break up the bright ground-floor rectangles, and the deeper shade beneath the trim helps separate wall from glazing. The distant block still has more regular openings and cleaner rooflines than the reference. Placement and paint are provisional. Thin joinery and distant trim use flat faces.

[Matched route](streets/route.json) uses the preceding --bays setup, reusing the eada5f9 baseline (identical runtime at f5e09c9). Run `npm run build` and `SCENERY_DIR=qa-output/ART_03/streets-new node tools/check-scenery.mjs --bays`. All four 12-view runs completed without errors. Only the organ remained byte-identical across all four pairs. Other poses include the changed streets or their lighting. No baseline was replaced.

The street meshes keep six batches. Summed attribute and index storage fell from 4,248,988 to 4,227,556 bytes by omitting buried masonry faces. The entry script grew 392 transferred bytes. The 12-view sum stayed at 555 draws, with 20,014,758 → 20,026,788 submitted elements (+0.06%). Median headless CPU callbacks were 1.40 → 1.30 ms on WebGPU High, 1.40 → 1.20 ms on WebGPU Low and unchanged at 1.20 ms on both WebGL 2 presets. Physical frame rates remain unmeasured.

## Stepped terraces and balcony returns • 15 December 2026

[Compare dawn, afternoon and rainy night](terraces/index.html) · [Full frame hashes, differences and samples](terraces/route.json)

[Photo 34](../../../references/34.jpg) shows a low stone building in front of a taller yellow facade, with discoloration under the coping. [Photo 35](../../../references/35.jpg) shows the secondary street framed by two arcades. These guide form and color. Heights, setbacks and finishes remain provisional. Alternating setbacks now separate the rooflines and expose more distant terrain from Flores. Baked vertex shading adds variation under projecting courses and around openings. At San Agustín north the old front rail all but disappeared edge-on. The new returns connect the rail to the wall. Thin metal still aliases at a distance, and repeated door widths within each property look more regular than the photos.

The route pairs e91a526 from the preceding pass with the revised build. Reproduce with `npm run build` and `SCENERY_DIR=qa-output/ART_03/returns node tools/check-scenery.mjs --bays`. Same headless setup and 12 poses as the previous pass. All 48 captures completed without page errors. The organ was byte-identical across all four comparisons. The viewer uses the full WebGPU High PNGs and a CSS zoom. The slider, view selection and zoom were checked at widths 390 and 1280.

Street attribute and index arrays fell from 4,227,556 to 3,979,716 bytes (5.86% smaller). Linear RGB floats became normalized opaque RGBA8 with lower color precision. Entry transfer increased 460 bytes. Draw counts held at 555 and submitted elements rose from 20,026,788 to 20,204,376 (+0.89%) summed over the 12 poses. Median instrumented CPU callback times went from 1.30 to 1.10 ms on WebGPU High, 1.20 to 1.00 ms on WebGPU Low and WebGL 2 High, and stayed at 1.20 ms on WebGL 2 Low. These are separate headless sessions. Sustained hardware frame rates remain unverified.

## Side entrances • 15 December 2026

Matched WebGPU High crops show San Agustín north at dawn [before](doors/returns-dawn.png) and [after](doors/doors-dawn.png), and south in rain [before](doors/returns-wet.png) and [after](doors/doors-wet.png). [Photo 34](../../../references/34.jpg) shows narrow openings separated by broad stone piers. Giving one door per multi-bay frontage a narrower opening breaks the repeated widths while preserving the window axes. Spacing remains regular. The 1.32 m width is an artistic estimate.

[Frame hashes and samples](doors/route.json) compare 5b2ce89 with this pass using the preceding --bays command with SCENERY_DIR=qa-output/ART_03/doors. All 48 captures completed without errors. The organ remained identical. Each 12-view sum stayed at 555 draws and 20,204,376 submitted elements. Street buffers stayed at 3,979,716 bytes. Entry transfer increased 18 bytes. Median headless CPU callbacks on High and Low respectively were 1.10 → 1.10 and 1.00 → 1.20 ms for WebGPU, 1.00 → 1.10 and 1.20 → 1.20 ms for WebGL 2. These short runs do not establish hardware frame rates.

## Weathered stone bases • 15 December 2026

San Agustín north at dawn [before](plinth/before-dawn.png) and [after](plinth/after-dawn.png), and in rain [before](plinth/before-wet.png) and [after](plinth/after-wet.png). [Photo 34](../../../references/34.jpg) shows separated doorways with discoloration on the lower walls. The old horizontal strip ran through the door openings. Individual bases now end at the jambs and reveal the low thresholds. The darker bottom edge varies across the facade. Close corners have projecting ledges, while distant buildings use flat faces. Age, colors and heights are provisional. The trim still has crisper edges than the reference.

[Route](plinth/route.json) pairs the preceding doors capture with the new renderer using the same --bays command and SCENERY_DIR=qa-output/ART_03/plinth. Baseline f0296c1 has the same runtime as 1aee04e. All four runs completed without browser errors. Geometry buffers fell from 3,979,716 to 3,874,884 bytes by omitting hidden backs of door and window trim. Script transfer rose 154 bytes. The summed 12-pose count stayed at 555 draws and fell from 20,204,376 to 20,176,086 submitted elements. Median headless CPU time on High increased from 1.10 to 1.30 ms for WebGPU and from 1.10 to 1.20 ms for WebGL 2. Both Low runs held at 1.20 ms. No physical-device performance inference.

[Close-up measurements](plinth/detail.json) use the same 1280 × 720 WebGPU High harness on isolated builds. For both versions replace the San Agustín norte audit pose in src/tour.ts with [-63,1.65,-69,-68,.95,-74] and limit --bays to that pose in Amanecer, Tarde and rainy Noche in order. The camera change was diagnostic only. Both builds used 64 draws across these poses and measured a median 1.10 ms instrumented callback.

## Side-street masonry • 15 December 2026

[Compare dawn and rainy night](courses/index.html) · [Close-up samples](courses/detail.json) · [12-view measurements](courses/route.json)

[Photo 34](../../../references/34.jpg) shows faint joints and darker trim edges. [Photo 30](../../../references/30.jpg) shows the horizontal courses in the upright stone. The new material breaks up the previously continuous surfaces. The first draft cut thin strips through jambs, so the final version uses horizontal joints there, solid lintels and one course at the base. Shadows beside the trim are approximate contact darkening driven by the distance to the jambs and projecting ledges. The 41 × 79 cm courses are an artistic estimate. The spacing remains regular and the shaded joints do not alter silhouettes.

Baseline cbdd1a2 uses the previous plinth captures. Rebuild with npm run build and run `SCENERY_DIR=qa-output/ART_03/courses-final node tools/check-scenery.mjs --bays`. For the three diagnostic close-ups follow the San Agustín pose and lighting sequence above. All 48 route and three WebGPU High close-up captures completed without browser errors. The organ stayed identical in all four configurations. The offline viewer uses the exact preceding dawn and night images and passed at 390 and 1280 px. Still comparisons cannot verify continuous movement.

No added asset downloads. The four nearest quadrant meshes use a packed four-byte attribute per vertex, and the material reuses the arcade grain texture. Street geometry storage rose by 250,528 bytes to 4,125,412. Entry transfer grew 414 bytes. All route totals stayed at 555 draws and 20,176,086 submitted elements. Median instrumented CPU callbacks held at 1.30 ms on WebGPU High and 1.20 ms on WebGPU Low and WebGL 2 High. WebGL 2 Low rose from 1.20 to 1.30 ms. The close-ups held at 1.10 ms. Extra fragment shader cost and sustained performance on physical devices remain unmeasured.

## Side-street doors and ironwork • 15 December 2026

[Compare door finishes](joinery/index.html) · [Close-ups](joinery/detail.json) · [Route](joinery/route.json)

The panel edges and dark ironwork in [photo 30](../../../references/30.jpg) and [photo 34](../../../references/34.jpg) informed the material separation. At dawn, vertical grain and a narrow shadow at the panel rim break up the flat brown rectangles. At rainy night the transoms stand out, but the strap and timber still blend in deep shadow. The 34 mm panel relief and 37 mm strap relief are estimates. The four studs are shaded highlights that fade with distance. Distant doors retain simple faces.

Reproduce the masonry run above against 74293d5 with SCENERY_DIR=qa-output/ART_03/joinery-final and the same three San Agustín close-ups. All 48 route frames and three close-ups rendered without browser errors. The organ matched exactly in all four configurations. The viewer reuses the preceding dawn and night frames and passed at 390 and 1280 px.

Reusing the arcade texture adds no asset downloads. Entry transfer rose 644 bytes and geometry grew 107,328 bytes to 4,232,740. Each route kept 555 draws, with submitted elements rising from 20,176,086 to 20,247,294. Median headless CPU callback time rose from 1.30 to 1.40 ms on WebGPU High and from 1.20 to 1.30 ms on WebGPU Low and WebGL 2 High. WebGL 2 Low held at 1.30 ms. Close-ups rose from 1.10 to 1.30 ms with 64 draws. These samples cannot establish GPU cost or sustained frame rate on physical devices.

## Entrance lighting • 15 December 2026

[Compare Tarde and rainy Noche](entrances/index.html) · [Close-ups](entrances/detail.json) · [Route](entrances/route.json)

[Photo 34](../../../references/34.jpg) shows the recessed openings along San Agustín. [Photo 416](../../../references/416.jpg) informs the warm light against cool shadow, though it shows the tower. The fanlight spill is an artistic approximation. Its falloff follows the inside stone faces and timber beneath lit glass. In the rainy close-up the panel grain and upper iron edge are clearer. The adjacent door stays much darker. The lit glass itself still looks uniform. This pass leaves the distant terraces and street surface unchanged.

Baseline d007e1e reuses the joinery captures (no intervening runtime changes). Run npm run build and SCENERY_DIR=qa-output/ART_03/light-final node tools/check-scenery.mjs --bays. Repeat the three San Agustín diagnostic poses above. All 51 frames completed without browser errors. Every dawn view including the organ matched exactly. The local viewer passed at 390 and 1280 px. An early shader variant darkened the walls by evaluating the normal map inside a metal-only branch. The final version uses the bevel geometry directly.

The existing fixture uniform and packed vertex bytes keep geometry at 4,232,740 bytes. Entry transfer increased by 246 bytes. Each route held at 555 draws and 20,247,294 submitted elements. Median headless CPU callbacks held at 1.40 ms on WebGPU High and 1.30 ms on WebGPU Low and WebGL 2 High. WebGL 2 Low measured 1.30 then 1.20 ms. Close-ups measured 1.30 then 1.10 ms at 64 draws. These timings do not establish a speedup, physical GPU cost or stability in motion.

## Side-street glazing • 15 December 2026

[Compare four views](glass/index.html) · [Upper window](glass/upper.json) · [Door](glass/detail.json) · [Route](glass/route.json)

[Photo 35](../../../references/35.jpg) shows the restrained dark openings in the side street. [Photo 34](../../../references/34.jpg) gives the San Agustín setting. The initial daytime glass was too orange. The final cool reflection keeps the frame distinct against the pale wall. At night a darker return moves across the visible opening in the diagonal view, and the light softens toward the edges. The warm backing and sky gradient are approximations. The shader projects a depth of up to 62 cm on the existing opaque panes. It cannot show actual rooms or mirror nearby buildings. Only windows and fanlights already marked as lit use this treatment.

Baseline 1a70f0c. Run npm run build and SCENERY_DIR=qa-output/ART_03/glass-final node tools/check-scenery.mjs --bays. Repeat the San Agustín door diagnostic above. For the upper window use temporary tour poses in both builds. Assign San Agustín norte [-66.37,1.65,-67,-66.375,6.9,-74] and San Agustín sur [-61,1.65,-67,-66.375,6.9,-74]. Both labels point at the same northern window for this diagnostic only. Capture norte at dawn and dry night then sur at dry night, WebGPU High, 1280 × 720. The viewer passed at 390 and 1280 px. Two static angles demonstrate parallax but cannot rule out motion shimmer.

All 48 route frames and six diagnostic frames rendered without browser errors. The organ and vault views matched exactly in all four configurations. Glass reuses the existing four bytes per vertex for pane size and light variation. Geometry held at 4,232,740 bytes and each route retained 555 draws and 20,247,294 submitted elements. Entry transfer rose 364 bytes. Median headless CPU callback time held at 1.40 ms on WebGPU High, changed from 1.30 to 1.15 ms on WebGL 2 High, 1.30 to 1.40 ms on WebGPU Low and 1.20 to 1.30 ms on WebGL 2 Low. Door and upper-window callbacks measured 1.10 to 1.20 ms and 1.30 to 1.15 ms respectively. Physical device timing and GPU cost remain unmeasured.

## Unlit windows • 15 December 2026

[Compare the balcony and door](shade/index.html) · [Upper window](shade/upper.json) · [Door](shade/detail.json) · [Route](shade/route.json)

[Photo 34](../../../references/34.jpg) and [photo 35](../../../references/35.jpg) show dark openings and railings against pale stone. In the first test a uniform blue reflection flattened the balcony window. The revised gradient darkens beneath the lintel and brightens toward the horizon. At night the crossbar remains subtle and the pane stays darker than the neighboring lit glass. This is an approximate sky reflection with a simulated recess. Street buildings are absent from reflections. Far ground-floor doors retain simple infill.

Baseline 0c68f1d. Build with npm run build and run SCENERY_DIR=qa-output/ART_03/shade-final node tools/check-scenery.mjs --bays. Follow the preceding upper-window diagnostic using [-70.12,1.65,-67,-70.125,6.9,-74] and [-64.75,1.65,-67,-70.125,6.9,-74] for the adjacent balcony. Reuse the original San Agustín door pose at dawn, afternoon and rainy night. The lit fanlight control rectangle x=488–570, y=111–166 matched exactly in all three door frames. Offline viewer checks passed at 390 and 1280 px.

All 54 captures completed without browser errors. The organ remained identical. In Bóvedas the differences were confined to 110–114 pixels at the end of the arcade. Normalized 16-bit UV coordinates kept geometry within budget at 4,241,496 bytes (+8,756). Entry transfer rose 235 bytes. Each route retained 555 draws, with 20,263,644 submitted elements (+16,350). Median CPU callbacks on both WebGPU settings measured 1.40 then 1.30 ms. WebGL 2 High measured 1.15 then 1.20 ms and Low 1.30 then 1.05 ms. Door close-ups held at 1.20 ms and balcony views measured 1.20 then 1.00 ms. Headless samples do not measure GPU cost or physical device performance.
