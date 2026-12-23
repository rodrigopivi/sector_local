# ART_30 · Closer looks at residents

22 December 2026 · on main dc8cb12

**The game now shows the new finish on every crowd resident,** including the ten extra ones behind `?jerusalen`. `src/pedestrians.ts` turns it on. Frame times are still pending.

The rain, Jerusalén and cost results come from this revision and a matching build of main. The other images were taken earlier on base e64c12a with the same finish and the same change to the crowd file.

## What changes

| Before | After | Images |
| --- | --- | --- |
| Cloth looks like smooth plastic | Knit, denim, cotton and wool have a weave, and the shading has soft folds | [Plaza, WebGPU](game-webgpu.jpg) |
| Suits come with a shirt and tie in the suit's own colour, even green or turquoise | White shirt, grey tie. Suits that change colour use sober ones | [Suits](suits.jpg) |
| Men with hats are bald below the brim | Cropped hair in their own hair colour | [Shared portrait](shared-portrait.jpg) |
| 130 people share 42 portraits, often with the same clothes | The first wearer keeps the authored look. The other 88 get their own face proportions, build, and colour of top, and many a new haircut | [Shared portrait](shared-portrait.jpg) |
| Bright lines along the hems and shoulder seams of three women's outfits | Gone | [Seams and ankles](seams-and-ankles.jpg) |
| Socks poke through the trousers of women and girls | Gone | [Seams and ankles](seams-and-ankles.jpg) |

The clearest gains are cloth, suits, seams and ankles. **Faces improve less.** People with the same portrait are easier to tell apart by hair, build and clothes than by face, because the photograph is still the same. Complexion, light stubble, pores and shinier eyes are subtle at conversation distance. Expressions remain fixed.

## Checks

| Point | Result |
| --- | --- |
| Adults, children and seniors, near and at walking distance | Looked at in matched views on WebGPU and [WebGL 2](game-webgl2.jpg). The camera follows the same person, but walkers are at a different point of their stride |
| Sitting, walking, [turning](turning.jpg) | No new clipping seen. Turning was seen on one walker, a woman with a stroller |
| Same person after a reload | Seven residents, including two adults with their children, had identical mesh data after reloading the page |
| Story and animated residents | Not touched. The four plaza visitors were viewed in the game. In a test scene, four people without the finish differed by at most 1 of 255 colour levels between the old and new materials, on both renderers |
| Rain at night | [Looked at on both renderers](rain-at-night.jpg), before and after: walking adults, a girl and a father with his child. No new shine, sparkle or clipping seen. Clothes and skin do not get wet, as before |
| Residents behind `?jerusalen` | Three of the ten viewed on WebGPU ([two shown](jerusalen.jpg)), one of them also on WebGL 2. A test builds all 140 people, finds the finish on each, and confirms that the first 130 look the same with or without the street |
| Dry night and emulated phone | Viewed: dry night on WebGPU, and touch on WebGL 2 Low |
| Tests | `tsc` clean. New file 7/7. The 17 test files that involve residents pass 176/176, including the GEN_07 fingerprints. Full `npm test`: 1,001 passed, 7 skipped, 1 failed (`riding.integration.test.mjs`, a 5 s wait while steering) |
| The riding file alone | First rerun, on a busy machine: 1/3, with the CPU limit and a 180 s page start timeout. Two more runs once it was quieter: 3/3 both times. Main without this change: 2/3, with the same start timeout, then 3/3. So the failures look like load, not this change |

The backend was read from the renderer. WebGL 2 was reached by hiding `navigator.gpu`.

## Cost

| | Before | After |
| --- | ---: | ---: |
| Build, bytes | 28,753,197 | 28,762,536 |
| Resident geometry in memory, WebGPU, bytes | 98,819,004 | 98,826,464 |
| Resident triangles, all 130 people | 2,979,084 | 2,980,188 |
| Decoded face and clothes atlases with mipmaps | 69.3 MiB | 69.3 MiB |
| New detail texture, decoded with mipmaps | none | 0.42 MiB |

- The small geometry change comes from different haircuts. Vertices gain no data: the finish uses a spare number in each normal. The two draws per resident stay.
- The detail texture is 128 × 128 with five layers, computed at start in about 22 ms here.
- Finishing one resident took about 2.9 ms in Node, on top of 5.5 ms to build one. That lengthens the arrival of the crowd.
- Each resident pixel reads one more texture.

**Frame times are pending.** The computer was shared, so none were taken. Measure both renderers and a phone before accepting.

## Known limits

- **WebGL 2 start-up.** Five of ten starts in a fresh browser logged a "uniform buffer that is too small" warning for one or two draws. The build without the finish logged none in nine. With shader preparation slowed on purpose, both builds log it: 12 and 29 times before, 94 and 92 after. So the fault already exists: some residents are drawn before their shader is ready. The longer shader makes it more likely. No visible fault was seen. These counts are from base e64c12a; on this revision the warning appeared in one of two WebGL 2 starts with the finish. CORE_30 is working on the same warning for the plaza greeter. Repeat the starts with the finish once it lands, because the crowd may need the same fix.
- Scarves, backpacks and hats keep their old finish. Scarves still look like smooth tubes (`src/residents/layers.ts`).
- Small bright specks on the shoulders of suits come from the baked mesh and remain.
- Not checked: a physical phone, and close views of residents outside the plaza and Jerusalén in the game.

## Rights and method

Everything is original and computed in [wardrobe.ts](../../../src/residents/wardrobe.ts). No asset was imported, so `assets/runtime/wardrobe` was not needed. Choices come from the resident's place in the cast and portrait, and never use the crowd's random sequence.

To repeat the game views, build with `node tasks/evidence/CORE_25/phone.mjs build DIST` and run [review.mjs](review.mjs). Its `night rain` options choose Noche first, because the rain button is hidden in the morning.
