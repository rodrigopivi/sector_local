# ENV_34 • San Francisco street frontages

Base cd3e391. [`src/sanFrancisco/frontages.ts`](../../../src/sanFrancisco/frontages.ts) builds the buildings along both sides of all three blocks: the faces facing the street and the returns into each cross street. It is built only from the ENV_39 shared components in `streetFacade.ts`: coursed sillar, joinery with grain, forged iron and recessed glass. The church and park parcels are excluded. Nothing imports it yet, so the production build is byte-identical to main (all 31 `dist` files). ENV_38 wires it in.

## What it builds

**Parcels.** Each block face is split into 3–8 parcels from an authored plan (`plan` in the source). Widths are relative shares fitted to the measured face length. Heights are per parcel. Every parcel has its own seed and variant.

**Seven families**, matched to the reference ledger:

| Family | Seen in | Elements |
| --- | --- | --- |
| `shop` low row | 13, 14, 16 left; 12 Moral corner | Lime-washed single storey 4.4–5.2 m. Wide shopfronts with iron gates folded open at the jambs, roller shutters, an arched timber door, downpipes. Flat or moulded parapet. |
| `sillar` carved house | 13, 14, 16 right; 10 both sides; 04, 05, 06 right | Coursed pale sillar, varied per house. Carved door frames with pilasters, entablature and a carved hood or stepped pediment. Tall windows on corbelled sills with projecting cages or ornate grilles. Dark or pale base, deep cornice. Lanterns beside some doors. A flagpole on the civic front. |
| `pointed` façade | 12, 15 near Moral | Rose wash over a 1.3 m basalt base. Pointed windows with stepped heads, drip moulds and ornate grilles. Crenellated parapet. |
| `balcony` painted house | 08 both sides, 06 left, 09 right, 16 left | Two storeys. French doors above on iron, carved stone or stone balconies, an ornate white gallery or a timber gallery with a roof. White pilasters on the ochre corner (08). Arched heads, shutters and lanterns by variant. |
| `tall` cream corner | 13, 16, 18 distance; across Moral | Three floors with arched upper windows, stone balconies and a balustrade with urns. |
| `modern` gridded corner | 09, 07 | Large stone panels, tall bays filled with square iron lattices, a recessed glass top floor behind a slim slab, a stepped entrance. |
| `terrace` low wall | 05 left | Long low sillar wall with a few grilled windows and a carved doorway. Rooftop rail, timber pergola and planters set back from the parapet. |

**Corner sequence.**

| Corner | Turns into the cross street |
| --- | --- |
| Block 1 at Moral, left | Tall cream house |
| Block 1 at Moral, right | Pink pointed façade |
| Block 2 at Moral, left | Low white shop corner (12) |
| Block 2 at Moral, right | Low shop |
| Block 2 at Ugarte, left | Ochre balconied house (08) |
| Block 2 at Ugarte, right | White house with a timber gallery (08) |
| Block 3 at Ugarte, left | Modern gridded corner (09) |
| Block 3 at Ugarte, right | White house with lanterns (09) |
| Block 3 at Zela, left | Terrace wall |
| Block 3 at Zela, right | Long sillar front |

**Returns.** All 10 returns run from the building corner to the cross street's end closure, 10–15 m each, with their own openings, parapet, base and mass.

**Joints.**
- **Bending wall line:** parcels on the bending part of the wall line (the 30 m blend past the rail) are split into facets of 4 m or more, each within 1.5 cm of the layout's wall curve. The facet holding the parcel's midpoint carries its doors.
- **Courses:** they stop 12 mm short at plain parcel ends, so no course end shares a plane with the end pier. At corners they wrap past the edge onto the return, and the return's own courses start behind them.

**No business interiors.** Shopfronts show the shared warm interior glass and no signs or goods.

## Interface for ENV_38

```ts
frontages(input: BuilderInput): BuilderOutput & {parcels: Parcel[]}
```

- **`group`:** six meshes, one masonry and one glass per block, named `passage-moral`, `moral-ugarte`, `ugarte-zela` and each name with ` glass`. Masonry uses `coursedStone(stone clone, vertexColors)`. Glass uses `windowGlass()`.
- **`solids` and `cameraBlockers`:** 59 one-metre-deep footprints behind every front facet and return, with tops at parcel height.
- **`parcels`:** the plan with front walls, returns, families, heights and seeds, for tooling and tests.

**Wiring used for the preview.** This is a temporary copy under `qa-output/ENV_34/preview`, built by [preview.sh](preview.sh); no shared file was edited.
- In `route.ts`, replace the study-façade loop (from `// The layout samples the wall every few metres` up to the passage return box) with `group.add(frontages({layout,stone}).group)`.
- Skip the ten corner masses in `walls.slice(frontageCount, frontageCount+10)`. The returns replace them.

ENV_38 still owns the merge with `contracts.walls`. Those thin frontage walls sit 0.45 m behind the wall line at layout roof heights, while these solids follow the parcel heights.

## Inspection

All views are headless Chrome at 960 × 540, low quality, seed 33, reduced motion, 56° vertical field of view and the Amanecer clear-sky lighting (phase 0, matching the sunny references). Eye and target positions are in [views.mjs](views.mjs) and the reports. Every sheet shows main's study façades above the ENV_34 frontages from the same camera. Run `PHASE=0 node tasks/evidence/ENV_34/views.mjs branch <preview root> gpu`. Use `.` as the root for main, and `gl` instead of `gpu` for WebGL 2.

**Reference views (04–16).**

| View | Sheet | WebGPU over WebGL 2 |
| --- | --- | --- |
| 13 at the gate | [sheet](views/ref13-gate.jpg) | [renderers](views/ref13-gate-renderers.jpg) |
| 16 in block 1 | [sheet](views/ref16-block1.jpg) | [renderers](views/ref16-block1-renderers.jpg) |
| 14 in block 1 | [sheet](views/ref14-block1.jpg) | [renderers](views/ref14-block1-renderers.jpg) |
| 12 at Moral | [sheet](views/ref12-moral.jpg) | [renderers](views/ref12-moral-renderers.jpg) |
| 10 in block 2 | [sheet](views/ref10-block2.jpg) | [renderers](views/ref10-block2-renderers.jpg) |
| 08 at Ugarte | [sheet](views/ref08-ugarte.jpg) | [renderers](views/ref08-ugarte-renderers.jpg) |
| 09 at Ugarte | [sheet](views/ref09-ugarte.jpg) | [renderers](views/ref09-ugarte-renderers.jpg) |
| 07 in block 3 | [sheet](views/ref07-block3.jpg) | [renderers](views/ref07-block3-renderers.jpg) |
| 06 in block 3 | [sheet](views/ref06-block3.jpg) | [renderers](views/ref06-block3-renderers.jpg) |
| 05 near Zela | [sheet](views/ref05-zela.jpg) | [renderers](views/ref05-zela-renderers.jpg) |
| 04 near Zela | [sheet](views/ref04-zela.jpg) | [renderers](views/ref04-zela-renderers.jpg) |

**All six faces from both directions.** For each block (1 passage–Moral, 2 Moral–Ugarte, 3 Ugarte–Zela) the sheets show the left and right faces looking toward the church (`s`) and back toward the plaza (`n`):

| Block | Left face | Right face |
| --- | --- | --- |
| 1 | [s](views/face1-left-s.jpg) · [n](views/face1-left-n.jpg) | [s](views/face1-right-s.jpg) · [n](views/face1-right-n.jpg) |
| 2 | [s](views/face2-left-s.jpg) · [n](views/face2-left-n.jpg) | [s](views/face2-right-s.jpg) · [n](views/face2-right-n.jpg) |
| 3 | [s](views/face3-left-s.jpg) · [n](views/face3-left-n.jpg) | [s](views/face3-right-s.jpg) · [n](views/face3-right-n.jpg) |

**Corner returns from each cross-street arm:**

| Cross street | West arm | East arm |
| --- | --- | --- |
| Moral | [west](views/moral-west.jpg) | [east](views/moral-east.jpg) |
| Ugarte | [west](views/ugarte-west.jpg) | [east](views/ugarte-east.jpg) |
| Zela | [west](views/zela-west.jpg) | [east](views/zela-east.jpg) |

**Comparison with the references.** The reference screenshots are third-party map imagery. They were compared locally and aren't committed.

- **13, 14, 16:**
  - The left side now reads as a low lime shop row with open folded gates and shutters. A balconied house and the taller cream corner rise toward Moral.
  - The right side is a long coursed sillar wall with tall grilled windows on corbels and a carved doorway, as in all three views.
  - Missing: the reference's shop displays, signs, the hanging lamps and the deep carved niche over the 14 doorway. Lamps are only a few iron lanterns. The ornament here is a block hood.
- **12, 15:**
  - Pink pointed windows over a dark base face the low white Moral corner.
  - The reference's pointed façade is taller and finer, with tracery inside the arches. Here the heads are stepped blocks, because the shared primitives can't be rotated or curved.
- **10:**
  - Both sides now show pale sillar fronts with carved door frames, ornate grilles on sills and dark bases. The civic front has its flagpole.
  - The reference's carved pediments are curved and its lanterns are more numerous.
- **08, 09, 07:**
  - The ochre corner with white pilasters and a gallery faces the white house with a timber gallery.
  - Across Ugarte, the stone-clad gridded corner with lattice bays and a glass top floor matches La Positiva's composition.
  - The reference's ochre gallery is an ornate white scrolled rail. Here it is dense balusters.
- **06, 05, 04:**
  - On the left, the blush two-storey with a carved balcony and the white house with arched French windows lead to the long low wall with a rooftop pergola.
  - On the right is the long sillar front with large framed grilled windows and a carved doorway.
  - The reference's rooftop rail is glass. Here it is iron, because the shared glass material renders an interior, not a clear rail.
- **Every view:** main's study façades repeat one two-storey bay type with balconies along all six faces. The new faces change height, rhythm, material and silhouette from parcel to parcel.

## Duplicate faces at trim joints

[`tests/sanFranciscoFrontages.test.mjs`](../../../tests/sanFranciscoFrontages.test.mjs) checks three ways:

1. **Exact coplanar overlaps.** Triangles are bucketed by plane and facing, confirmed coplanar within 1 mm, then clipped pairwise. 441 overlapping pairs exist, and all are hidden: down-facing faces at ground level, faces sealed against an opposite coincident face, or roof tops above any street camera (3.6 m).
2. **Visible overlaps.** For each overlap, a ray is cast out along its normal. **0** remain visible. Fixing them along the way meant:
   - frames moved onto the wall face;
   - sills raised 3 cm;
   - course ends inset;
   - balcony side rails and posts separated from the front rail;
   - cage bars, the eaves fascia and the carved hood moved off their neighbours' planes;
   - alternate facets offset by 3 mm and 2 mm;
   - corner masses kept behind the return's slab.
3. **Street-level ray grid.** 22,649 rays from the opposite sidewalk hit every parcel front and return. Heights cover plinths, sills, string courses and the cornice line, spaced 0.37 m along each wall. **0** rays hit two coincident front-facing faces.

**Mutation checks** (each reverted afterwards):

| Mutation | Test that fails |
| --- | --- |
| Put surrounds back behind the wall face | 5 (duplicates) |
| Push facades 30 cm into the sidewalk | 4 (sidewalk) |
| Make two neighbouring shops identical | 3 (no identical neighbours) and 5 |

## Draw and geometry cost

The reports are [main](main.json), [branch WebGPU](branch.json) and [branch WebGL 2](branchgl.json).

| Views | Draws, main → branch (WebGPU = WebGL 2) |
| --- | --- |
| Gate, far down the street | 59 → 59 |
| Reference views in blocks 2–3 | 29–35 → same |
| Faces looking back toward the plaza, plaza in view | 160–178 → 160–177 |
| Cross-street arms | 27–73 → 27–72 |

- **Draws:** the six frontage meshes replace main's three masonry and three glass façade meshes, and the ten corner masses become returns inside the masonry batch. Draw counts are unchanged at near and far views.
- **Frame time:** median 16.7 ms throughout, display-limited in headless Chrome. CPU per frame stayed within ±0.3 ms.
- **Geometry, generated at startup:** 46,102 triangles (masonry 15.7k, 12.8k and 17.1k per block; 534 glass) against 25,650 for the study façades. Vertex memory is 3.92 MB against 1.99 MB. Building takes about 12 ms. There are no new textures or downloads.
- **Bundle:** unchanged until ENV_38 imports the module. The source is about 33 KB before minification.
- **Not measured:** physical GPU and phone frame cost. ENV_38 owns distance simplification if phones need it; the meshes are already one per block, so there's nothing to merge further.

## Tests

- **Frontage tests:** `tests/sanFranciscoFrontages.test.mjs` passes 7/7. It covers:
  - draws per block;
  - gap-free parcel coverage on the wall line and ten returns of at least 10 m;
  - seven families, with no identical neighbours and height variation on every face;
  - no ground-level projection beyond 0.45 m into the walk;
  - duplicate faces;
  - solids behind the wall face;
  - determinism.
- **Full suite:** `npm test` passes 361/361 ([npm-test.txt](npm-test.txt)). The `# failed 1 WebGL 2` line in it is a scenario label from the renderer fallback test, not a failure.

## Limits

- **Curved stone:** the shared `streetBatch.box` only makes wall-aligned boxes. Arches, pointed heads, pediments and scrolls are stepped or approximated with boxes, and grille scrollwork is reduced to bars and a lozenge.
- **Reference fit:** parcel widths, heights and families are a reading of 04–18 at street level. They aren't measured. Camera poses for the reference views are approximate.
- **Left out on purpose:** signs, goods, cars, people and the rooftop glass rail. ENV_35 owns planters, street lamps and furniture.
- **Not wired in:** the frontages aren't in the shipped scene until ENV_38 replaces the study façades. Collision then needs reconciling with `contracts.walls`.
- **Not checked:** no physical device was used.
