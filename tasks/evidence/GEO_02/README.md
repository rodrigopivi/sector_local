# GEO_02 • Fountain frame calibration

## Criteria set before fitting

Preserve the REF_01/06 frame exactly. Require round-trip error below 0.001 m. For a separate private plan comparison, fit a uniform similarity on the passage and Moral intersections on both streets. Hold out the plaza outline and both Ugarte and Zela junctions. Require each independent plan error ≤2 m and fitted scale within 1% of unity for approximate block placement. A missing or ambiguous check holds that area. These project thresholds are smaller than a typical sidewalk width here. They cannot establish curb or doorway accuracy. No vertical conversion without a common datum and measured offset.

## Decision • 22 December 2026

Keep `arequipa-fountain-v1` for GEO_03. Hold direct CAD use. The private drawing is consistent with approximate metre scale, but two independent checks miss the 2 m threshold. Existing spawn, gate (58, −120.75), curb lines, grades and game state remain untouched.

[Frame implementation](../../../tools/geo/coordinates/frame.mjs) uses WGS84 [latitude, longitude] degrees. Subtract the [REF_01](../REF_01/README.md) origin (−16.398827, −71.536964), scale longitude by 106830 and latitude by 110660, rotate east and north into X and −Z by 20° per [REF_06](../REF_06/README.md). The orthogonal X,Z matrix is its own inverse. Retain full precision through generation. Reject beyond a conservative 2 km pilot radius. Y is sample height minus fountain pavement height in metres with a shared vertical datum. No measured offset is available, so keep the authored elevations.

## Independent check

[Offline comparison](../../../tools/geo/coordinates/check-plan.mjs) fits translation, rotation and uniform scale by least squares. Controls are street centre estimates from the MAN layer against REF_06 junctions. Approximate four-way centres by averaging four corners. At T junctions average the midpoint of the two facing corners with its projection onto the opposite frontage. Use the plaza outline bounding-box centre in game axes for both plans.

| Junction | Santa Catalina error (m) | San Francisco error (m) | Role |
|---|---:|---:|---|
| Passage | 0.91 | 1.42 | fit |
| Moral | 0.90 | 1.43 | fit |
| Ugarte | 1.71 | 1.09 | held out |
| Zela | 1.34 | 2.05 | held out |

Scale 0.999692 m per drawing unit. Plaza centre error 2.76 m. Differences include how the boundaries were drawn, corner chamfers (especially western Ugarte), road centre estimates and OSM rounding. These residuals do not measure survey accuracy. Do not translate the entire map to match a single point. Revisit with independently identified survey controls and permissions before importing CAD. GEO_04 must retain provisional grades pending independent height evidence.

## Reproduce

Follow [GEO_01](../GEO_01/README.md) to create the private copy and JSON locally. The comparison is specific to those entity handles and the pinned REF_01 and REF_06 snapshots, © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

```sh
node tools/geo/coordinates/check-plan.mjs qa-output/GEO_01/city.dwg qa-output/GEO_01/city.json
node --test tests/geo_01.test.mjs tests/geo_02.test.mjs
```

A hold is a valid review result. The diagnostic reports residuals without saving any CAD geometry or installing the fitted transform.
