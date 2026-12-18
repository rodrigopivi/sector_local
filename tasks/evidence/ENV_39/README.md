# ENV_39 · Plaza components for Calle San Francisco

[Route plan and photo ledger](../../SAN_FRANCISCO.md) · [Card and tested commits](../../done/ENV_39_SHARE_PLAZA_COMPONENTS.md)

## Review

| Camera | WebGPU | WebGL 2 | Median draws before → after, GPU / GL |
| --- | --- | --- | --- |
| Plaza | [Before](before-1-plaza.jpg) · [After](after-1-plaza.jpg) | [Before](basegl-1-plaza.jpg) · [After](newgl-1-plaza.jpg) | 152 → 161 / 152 → 161 |
| Gate | [Before](before-1-gate.jpg) · [After](after-1-gate.jpg) | [Before](basegl-1-gate.jpg) · [After](newgl-1-gate.jpg) | 50 → 59 / 50 → 59 |
| Doors | [Before](before-1-door.jpg) · [After](after-1-door.jpg) | [Before](basegl-1-door.jpg) · [After](newgl-1-door.jpg) | 43 → 52 / 43 → 52 |
| Zela | [Before](before-1-street.jpg) · [After](after-1-street.jpg) | [Before](basegl-1-street.jpg) · [After](newgl-1-street.jpg) | 25 → 30 / 25 → 30 |
| Park | [Before](before-1-park.jpg) · [After](after-1-park.jpg) | [Before](basegl-1-park.jpg) · [After](newgl-1-park.jpg) | 24 → 27 / 24 → 27 |
| Rain at night | [Before](before-4-street.jpg) · [After](after-4-street.jpg) | [Before](basegl-4-street.jpg) · [After](newgl-4-street.jpg) | 37 → 47 / 26 → 31 |

- The original plaza retains its tree positions, layered crowns, Cathedral and fountain framing. Moving subjects and spray vary. The six park trees now have branching silhouettes and textured leaves. The square beds, sparse layout and blank boundary walls still need ENV_37 against references 02–03.
- Compared with 04–10 and 13–18, the stone courses, recessed entries and iron balcony rails give the façades depth. Too many bays are identical and the upper balconies near Zela should give way to lower shop walls and grilles. The church remains provisional. ENV_34 and ENV_36 own those changes. The gate view still shows a faint church and the street needs the reference planter row and lamps from ENV_35. Lit transoms provide occasional warm light in rain.
- The plaza still submits distant geometry. Combining opposite faces cut the first attempt from 167 to 161 draws there. Each block has one masonry and one glass mesh. The park uses three instanced layers. Production entry grew from 1,084,192 to 1,085,176 bytes, or 335,108 to 335,514 bytes at gzip level 6. No new texture requests.

[Capture script](views.mjs) uses headless Chrome at 960 × 540, low quality, seed 33, reduced motion and 56° vertical field of view. Phase 1 is Tarde, phase 4 is Noche with rain. Each report records eye and target in plaza metres. Run `node tasks/evidence/ENV_39/views.mjs review . gpu` or use a distinct tag and `gl` for fallback. For the baseline use the path to a checkout of 6cee0eb in place of the dot. [GPU baseline](before.json) · [GPU result](after.json) · [GL baseline](basegl.json) · [GL result](newgl.json). Median frame interval was 16.7 ms throughout the short 1.5 s samples. Display pacing limits the comparison. Physical phone and GPU completion time are unmeasured.

## Builder handoff

- ENV_34 and ENV_36 can import [streetFacade.ts](../../../src/streetFacade.ts). Use `streetBatch(true)` for stone and joinery, `streetBatch(false,true)` for glass. Call `facadeWriter(masonry,panes,true)` once per batch pair. Its returned function takes wall centre X/Z, outward unit normal X/Z, width and height in metres, nonnegative integer seed and a near-detail flag. The final true on the writer keeps cornices within the parcel width. Reuse box, raised and windowPane directly for custom profiles. Use coursedStone on a vertex-colored clone with the existing diffuse, normal and roughness maps. Use windowGlass on the pane batch. See [route.ts](../../../src/sanFrancisco/route.ts) for the two meshes and the normal convention.
- ENV_35 and ENV_37 can call `plantTrees?.(group, plantings)` from [BuilderInput](../../../src/sanFrancisco/contracts.ts). The live scene supplies the factory from gardens. A geometry-only preview can omit it. Each planting has world x, y and z at the trunk base, optional yaw in radians and optional uniform size. Scale 1 is a mature tree. Use smaller trees for planters. Batch a block together. Geometry and materials are shared across calls, so leave them intact. Place solids separately. [Resource and coverage tests](../../../tests/sharedPlaza.test.mjs) check transforms, shared buffers, textures, finish tags and gaps at player height.
