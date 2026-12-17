# ART_14 — Realistic residents

Base 6bc5ac4 (ART_14 claim on main 03d5fc5). This change replaces the previous procedural figures with MakeHuman bodies and 40 generated portraits of fictional people. A seeded generator gives each resident a face and matching sex and age, plus build, stature, clothing, hair and colours. There are now 31 residents (17 walkers, 10 sitters, 1 praying, 3 browsers), so 31 different faces are in town at once.

## Integration review · 17 December 2026

The original measurements and stills below are Iris’s handoff. The archived measurement JSON records the same commit for both builds because the changes were in the working tree. The final review uses the committed assets and the updated loader. See the [asset manifest and licensing notes](../../../src/residents/README.md) and [production stream check](stream.mjs).

At the [old](stills/base-webgpu-face-walker.jpg) and [new](stills/branch-webgpu-face-walker.jpg) walker framing, skin texture and distinct facial contours now read at eye level. The new [bench pair](stills/branch-webgpu-bench.jpg) shows more believable shoulders and clothing. The fringe covers an eye on several figures, the hands look rigid and the face-to-neck tone changes abruptly on some heads. Stature and body shape are authored approximations. The MakeHuman sliders provide no dedicated Andean shape. No demographic measurements are implied.

The handoff could render shadows before bodies appeared, and the frozen replay test produced four differing desktop views. The integration change starts both atlases and the model request after page load. Each figure receives its shadow when built. Captures now wait for both maps and all 31 meshes, retaining the original comparison thresholds. The game does not wait for the crowd before accepting input.

The [serial production suite](integration/tests.txt) passed 293/293 including all ten fresh-page comparisons. The [browser simulation](integration/runs.json) withheld the face atlas until the player moved a metre on [desktop](integration/desktop.jpg) and [emulated touch](integration/touch.jpg). Both finished loading. A deliberate 404 on the body file produced a failed crowd status while movement remained available. Reproduce with `npm run build` and `node tasks/evidence/ART_14/stream.mjs`.

The [final startup check](integration/startup-budget.json) recorded 14,920,366 bytes received at first control in all four profiles and a 19,162,493 byte conservative maximum, including unfinished requests. The final entry is 1,046,153 bytes. Measurements used headless Chrome. The original measurements below describe the worker build.

The additional garden sitters changed the seat numbering. The original mislabeled pew images are preserved as `branch-*-garden-bench.jpg`. The updated script selects the last seated visitor inside the nave. Reproduce the [WebGPU](stills/branch-webgpu-nave-pews.jpg) and [WebGL 2](stills/branch-webgl2-nave-pews.jpg) views with `STAGE=pews node tasks/evidence/ART_14/measure.mjs`.

## How residents are made

| Step | What | Where |
| --- | --- | --- |
| Faces | 40 frontal ID-style photographs of fictional Arequipa residents: 20 women and 20 men aged 17–82. They cover mestizo, Quechua/Aymara, European-descended, Afro-Peruvian and Japanese-Peruvian people, with beards, moustaches, braids and grey hair. Generated locally with Tongyi-MAI/Z-Image-Turbo (Apache-2.0) via mflux: 768², 9 steps, 8-bit, seeds 100–139. The prompts are in [faces.json](faces.json). The planned FLUX.1-schnell model was unavailable. No real photo or likeness was an input. | `tools/residents/faces.py` |
| Bodies | The MakeHuman 1.1 CC0 base mesh and macro targets reimplement MakeHuman's own weighting for sex, age, muscle, weight, height, proportions and ancestry. 900 random adults are normalised to 1.75 m. Sixteen principal components plus a quadratic map from the eight parameters rebuild any body: mean error 2.1 mm, worst 26 mm. | `tools/residents/mh.py`, `bake.py`, `src/residents/model.ts` |
| Rig | MakeHuman's CC0 weights are folded into the 14-bone ART_10 skeleton. Each resident's bones sit at its own MakeHuman joints, and the shared gait, IK, sitting and praying poses drive them unchanged. | `src/pedestrians.ts` (`rigFor`) |
| Clothes and hair | 11 MakeHuman CC0 outfits: T-shirts with jeans or chinos, striped shirts, a jacket, overalls, men's and women's suits, a blouse and skirt, and a sports top. Also 6 pairs of shoes, a fedora and 8 hairstyles. All are fitted through MakeHuman proxy references, so they follow every body shape, and they hide the skin they cover. Clothing and hair are greyscale and tinted per resident. MakeHuman logos are painted out. Heavy clothing and the body are simplified with pyfqmr, keeping seams; hair is left intact. | `bake.py`, `atlas.py`, `simplify.py` |
| Face projection | MediaPipe finds 478 landmarks on each photo and on a render of the MakeHuman head. A thin-plate spline maps head to photo, and each face tile takes the photo where the head faces forward inside the face outline; the rest takes the photo's skin tone. The eyes use the same mapping, so the photo's eyes show between the lids. | `facemap.py` |
| Generator | Seeded and deterministic. Every face appears once before any repeats. Sex and age come from the face, and ancestry sets the body blend. Weight varies around 0.45 ± 0.2, heavier after 40. Stature is about 1.65 m for men and 1.53 m for women (±7/6 cm, shorter in old age and for Andean residents). Hair turns grey at 48, 58 and 70. Older men often wear suits and fedoras; sports tops and shorts go to younger women. | `src/residentLooks.ts` |

Rerun: see the docstrings in `tools/residents/*.py`. Inputs and the venv live in `qa-output/ART_14`.

## Evidence

- [stills/generated-faces.jpg](stills/generated-faces.jpg): all 40 source photographs, labelled with sex, age and ancestry. [stills/face-atlas.jpg](stills/face-atlas.jpg): the baked face tiles.
- Contact sheets of the first 40 generated residents, WebGPU: `stills/lineup-body-{0,10,20,30}.jpg` (full body: build, height and clothing) and `stills/lineup-face-*.jpg` (heads). [stills/lineup-body-0-webgl2.jpg](stills/lineup-body-0-webgl2.jpg) is the same sheet on WebGL 2.
- Matched before/after views from the development server, on both renderers, use the ART_13 framings: `stills/{base,branch}-{webgpu,webgl2}-{bench,walker,walker-side,browser,nave,nave-pews,face-hat,face-long,face-walker,back-bun,plaza,plaza-tour}.jpg`. They show walking, seated, praying and browsing residents. The resident at a given framing differs because the crowd and generator changed.
- Production spawn views: `stills/{base,branch}-{webgpu,webgl2,touch}-spawn.jpg`. Evacuation at 1, 4 and 13 s: `stills/evacuate-*.jpg`.
- Numbers: [measure.json](measure.json), produced by [measure.mjs](measure.mjs).

## Cost (headless Chrome on an Apple M4 Max, paced frames; not a phone measurement)

| Config | Draws standing / walking (base → branch) | CPU median ms standing / walking | Frame median / p95 ms |
| --- | --- | --- | --- |
| WebGPU Low | 168 → 185 / 481 → 496 | 2.7 → 3.1 / 7.1 → 7.3 | 16.7 / 16.8, unchanged |
| WebGPU High | 168 → 185 / 481 → 496 | 2.8 → 3.1 / 7.0 → 7.4 | 16.7 / 16.7, unchanged |
| WebGL 2 Low | 168 → 185 / 481 → 496 | 2.3 → 2.6 / 6.2 → 6.6 | 16.7 / 16.7, unchanged |
| WebGL 2 High | 168 → 185 / 481 → 496 | 2.3 → 2.6 / 6.3 → 6.4 | 16.7 / 16.8, unchanged |
| Touch WebGL 2 Low, reduced motion | 171 → 188 / 486 → 502 | 3.0 → 3.4 / 7.6 → 7.8 | 33.3 / 33.4, unchanged |

- **Draws.** Each resident is two draw calls, the face atlas and the clothing atlas. Residents outside the view frustum or beyond 90 m are skipped, so the spawn views add 15–17 draws rather than 62.
- **Triangles.** Residents have 19,425–25,761 triangles each, 706,586 for all 31; ART_13 had up to 244,093. There is no distance LOD yet.
- **Shadows.** No resident casts into the shadow maps, as before.
- **Build.** The production build is 21,659,149 → 26,486,822 B. Main JS is 1,029,268 → 1,045,793 B (+16.5 KB for the manifest and generator). New files:
  - `residents.bin`: 3,837,304 B;
  - `faces.webp`: 404,214 B;
  - `clothes.webp`: 569,630 B.
- **Loading.** The original loader requested the body file after page load and started textures immediately. It built one figure per task, about 11 ms each in this sample.
  - Startup budget (`tools/startup-budget.mjs`): 14.92 MB through the first control on all four scenarios, unchanged, and 19.16 MB worst conservative.
  - Time to first control: WebGPU 1929/1912 ms, WebGL 2 3253/3054 ms (desktop/compact).
  - Total page transfer after residents load: 15.00 → 19.82 MB on Low and 19.42 → 24.23 MB on High, still under 30 MB.
- **Behaviour.** Evacuation clears everyone and a new game restores all 31. Tour views settle and hold exactly: covered by the tour test, which now snapshots bone matrices.

## Tests

- `tests/pedestrians.test.mjs`: 16/16. Rewritten for skinned residents:
  - at least 30 residents and faces, every face used before repeats;
  - stride variety from the skeletons;
  - two shared materials, two groups per mesh, hidden when gone, full disposal;
  - body model: soles at 0 and crown at 1.75 m, heavier bodies have a deeper belly, sane leg proportions, face uv inside its tile, under 40k triangles each;
  - generator rules.
- Route, seating, avoidance, evacuation, reduced motion, pigeons, tour stillness and the passage tests are unchanged and pass.
- `npm test` (build, typecheck and all files): 291/292. The one failure is the known 30 s wait for `canvas[data-backend]` in traversal's "Caminar accepts keyboard and touch…" under full-suite load, as in QA_19, ENV_26 and ENV_27. `tests/traversal.test.mjs` alone then passed 15/15. See [npm-test.txt](npm-test.txt) and [focused-test.txt](focused-test.txt).

## Remaining limits

- Faces are photographic, but expressions are fixed and the eyes do not move. Up close, eyelid shapes do not always match the photo (MakeHuman lids are wider), so some eyes look narrowed.
- The MakeHuman hands rest open. There is no finger rig, so seated hands look stiff.
- The short women's cut (`short03`) has a side fringe that can cover one eye.
- The wardrobe is 11 outfits tinted in many colours. There are no ponchos, polleras or other Andean dress yet; MakeHuman CC0 has none, so they would be new assets.
- No distance LOD: about 0.7 M skinned triangles if every resident were in view. Desktop headless is unaffected. Phones remain unmeasured.
- The bake needs a Python venv and model downloads outside the repository; only the baked outputs ship.
