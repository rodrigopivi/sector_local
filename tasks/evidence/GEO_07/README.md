# GEO_07 • Graded frontage study

22 December 2026 · base d94d603 · [proposed parcels](../GEO_06/blocks.json) · [grades](../GEO_05/README.md) · [definitions, collision rings and hashes](summary.json)

**Advance to GEO_08 for review. Hold adoption.** Only the 14 inferred lots are eligible. Keep the mapped masks, 23 unresolved conflicts and service reservations untouched. Coordinates and levels inherit the local study frame and uncertainties of GEO_05–06. These are design estimates.

## Method

Run from the checkout root with Node 22.19 and installed dependencies.

```sh
node tools/geo/frontages/report.mjs > tasks/evidence/GEO_07/summary.json
node tools/geo/frontages/preview.mjs
node --test tests/geo_*.test.mjs
```

The factory uses GEN_04 streams keyed by lot, GEN_13 opening plans and ENV_39 masonry and glazing. The house, gallery and low shop profiles are procedural. No Blender file or DCC_06 approval is needed. Pass a world seed and overrides keyed by the full lot ID. A landmark or mission reservation suppresses generation for the whole lot. Otherwise entry selects the zero-based primary bay, family selects the profile and seed optionally changes the lot stream. The closed polygon blocks the body behind the approach. Secondary doors are decorative.

Build along the longest straight edge, leaving short bends empty. Set the primary sill 6 cm above the street centre of the opening, or 22 cm on the five deep plots. Sink the base past both ends of the grade. Allow 2.7 or 4.8 m of setback for the ramp and landing. Deep lots also get two risers. Target a 1.30 m clear lane at no more than 1:12, a level landing and no exterior vertex spill beyond 0.1 mm rounding. This checks usable geometry, not accessibility certification.

## Results

| Block | Draws before → after | Seed 42 triangles | Geometry bytes before and after | Seed 43 triangles | Seed 43 bytes |
|---|---:|---:|---:|---:|---:|
| Moral–Ugarte | 14 → 2 | 22,040 | 1,766,344 | 23,422 | 1,836,500 |
| Ugarte–Zela | 14 → 2 | 12,718 | 1,007,644 | 15,212 | 1,189,632 |

30 geography tests passed. Rebuilding seed 42 reproduces both buffer hashes. Seed 43 changes both. Reservations leave an untouched neighbour byte-identical. The steepest estimated lane edge is 6.59%. Mesh probes caught a landing seam and an intrusive jamb. Matching slab divisions and shifting the stair split cleared both. Tests sample three tracks per approach, risers, thresholds, parcel containment and closed-body collision corners.

Headless Chrome WebGL 2, 960 × 540, fixed sun and hemisphere, simple inspection materials, all meshes submitted with culling disabled. Each pre/post pair matched exactly, so one PNG represents both. Bytes count typed geometry buffers only. No shipping assets or runtime code changed.

![Moral low frontage](moral-ugarte.png)
![Santa Catalina gallery](ugarte-zela.png)

The barred windows, pale stone and timber balcony read like the San Francisco references 08 and 10. The deep forecourts break the close street wall seen in those views. Aprons look uniform and the stair edges lack contrast. The exposed platform sides and distant isolated walls appear because this inspection omits streets and intervening buildings. Check setbacks and drainage against full streets before accepting these proportions. GEO_08 still needs matched game views on both renderers, routes, physical landscape device evidence, load, frame and memory measurements, save checks and rollback. The default city remains the control.
