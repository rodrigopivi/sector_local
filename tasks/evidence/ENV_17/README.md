# Behind the arcades · 14 December 2026

[Inspect the 24 matched pairs](index.html) · [Earlier material review](../ENV_16/index.html) · [Photo credits](../../../references/README.md)

The earlier model stopped at a 36 cm wall behind each covered walk. Both floors now extend into anonymous commercial shells with interior dividing walls, roof slabs, parapets, rear walls and two complete side elevations. Doors remain closed. The rooms have no tenants, signs, furnishings or gameplay.

| Arcade | Estimated depth behind storefront | Approximate depth from arcade axis |
| --- | ---: | ---: |
| San Agustín | 16 m | 21.75 m |
| Flores | 18 m | 23.75 m |
| Municipal | 15 m | 20.75 m |

The front plane sits 5.75 m behind the arcade axis. Door leaves sit another 1.15–1.54 m back. Street levels, doors, window spacing, small balconies and raised roof sections are design estimates. The photos establish the front arcade and gallery character. They do not establish lot lines or the exact side elevations. Change the three values in src/arcadeBuilding.ts after survey.

## Review

- **Ends.** Compare all six corner views. The side street now runs along two storeys of masonry. The trial build blocked the windows on one end with a party wall. The final version limits party walls to interior stations. The ground passage stays open, with a rail across the upper end. Repetition remains visible in the side windows.
- **Roof.** The elevated San Agustín view shows the added depth and a wider shadow on the street. The roof is simplified. The remaining space behind it has no modeled parcel boundaries.
- **Threshold.** Look obliquely between the jambs toward the door hardware. The threshold and window reveals remain visible by lantern light. Compare [photo 30](../../../references/30.jpg) for the relationship between the shopfronts and the covered walk, and [photo 20](../../../references/20.jpg) for the municipal upper gallery. Neither is a matching camera for the end views.

## Checks

Run `npm test` and `node tools/check-streets.mjs --depth` with Chrome. Captures default to `qa-output/ENV_17`. Set DEPTH_DIR to a fresh folder to save another run. Open `/?arcadeDepth` on the local preview server for the extra study cameras. Normal tour choices are unchanged.

The baseline uses 5dda1bd with the same extra cameras. Headless Chrome, reduced motion, 1280 × 720, dry weather. Each renderer folder has a route.json with transfer entries, production hashes, errors and frame samples. The medians below summarize 12 view medians after discarding three callbacks and sampling twelve per view. CPU time covers the animation callback. These are not physical GPU benchmarks.

| Renderer | CPU before → after (ms) | Frame interval before → after (ms) | Additional draws |
| --- | --- | --- | --- |
| WebGPU | 2.95 → 3.20 | 50.00 → 49.75 | 2–5 |
| WebGL 2 | 3.45 → 3.05 | 49.95 → 49.90 | 2–5 |

Canvas-ready transfer increased from 26,455,922 to 26,457,378 bytes on both renderers. The new geometry reuses local textures.
