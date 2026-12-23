# ART_30 · Closer looks at residents

22 December 2026 · base e64c12a

**The new finish is ready and tested, but the game does not show it yet.** It needs five added lines and one changed line in `src/pedestrians.ts`, which this card does not reserve. They are in [wiring.patch](wiring.patch). Apply it with `git apply tasks/evidence/ART_30/wiring.patch`. Every "after" result here comes from a copy of this branch with that patch.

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
| Night and emulated phone | Viewed: dry night on WebGPU, and touch on WebGL 2 Low |
| Tests | New file 6/6. With the patch, the 16 test files that involve residents pass 165/165, including the GEN_07 fingerprints. Full `npm test` on this branch, without the patch: 967 passed, 7 skipped, 1 timed out after 60 s (`core_24.test.mjs`, glow on WebGL 2). That file alone then passed 2/2 |

The backend was read from the renderer. WebGL 2 was reached by hiding `navigator.gpu`.

## Cost

| | Before | After |
| --- | ---: | ---: |
| Build, bytes | 28,738,026 | 28,747,365 |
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

- **WebGL 2 start-up.** Five of ten starts in a fresh browser logged a "uniform buffer that is too small" warning for one or two draws. The current build logged none in nine. With shader preparation slowed on purpose, both builds log it: 12 and 29 times before, 94 and 92 after. So the fault already exists: some residents are drawn before their shader is ready. The longer shader makes it more likely. No visible fault was seen. The fix belongs with the shader preparation in `src/cities/arequipa/start.ts` or `visitor.ts`.
- Scarves, backpacks and hats keep their old finish. Scarves still look like smooth tubes (`src/residents/layers.ts`).
- Small bright specks on the shoulders of suits come from the baked mesh and remain.
- Not checked: rain and wet night, a physical phone, and close views of residents outside the plaza in the game.

## Rights and method

Everything is original and computed in [wardrobe.ts](../../../src/residents/wardrobe.ts). No asset was imported, so `assets/runtime/wardrobe` was not needed. Choices come from the resident's place in the cast and portrait, and never use the crowd's random sequence.

To repeat the game views, build with `node tasks/evidence/CORE_25/phone.mjs build DIST` and run [review.mjs](review.mjs).
