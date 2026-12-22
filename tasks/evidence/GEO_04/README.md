# GEO_04 • Provisional north corridor relief

22 December 2026 · base d5f360e · [Grid and longitudinal profiles](profiles.json)

**Use for offline layout comparisons only.** [GEO_01](../GEO_01/README.md) found flat contour geometry with separate labels. [GEO_02](../GEO_02/README.md) found no usable vertical datum. No surveyed or held-out elevations are available. The entire corridor has a measurement gap. Vertical error is unknown, encoded as null. Preserve the existing game grades until independent elevations can be calibrated.

## Inputs and extent

[Frame](../../../tools/geo/coordinates/frame.mjs) in metres, X right and negative Z toward the Cathedral from the fountain. Y is relative to fountain pavement. The X axis of the grid spans −77.6 to 80 and Z spans −501 to −127. Outside requests fail. This is the corridor between streets, not all of GEO_03. Exclude the passage, church platforms, door thresholds, steps, curbs, ramps and foundations. The northern strip beyond San Francisco is a continuation for Santa Catalina only.

- Sample [cross street base](../../../src/crossStreets/layout.ts) where the transverse grade changes at X −36 and −2, at both lateral edges, and at each longitudinal grade break. The 60 cm drop across 34 m is approximately 1.76% toward Santa Catalina.
- Use [San Francisco](../../../src/sanFrancisco/contracts.ts) grade breaks at the playable crossings. [Santa Catalina](../../../src/santaCatalina/layout.ts) uses the same profile displaced vertically. Sample the authored street axes every 5 m of Z, plus crossing stations and endpoints. GEO_03 mapped node locations remain separate.
- Bilinear interpolation of adjacent rows preserves the piecewise planar grades. Reject missing, non-finite and unordered grid inputs. A 5% review threshold catches extreme slopes in this specific fallback. It is not a surveyed maximum or a standard for future streets.

| Z (m) | San Francisco Y (m) | Santa Catalina Y (m) | Rise toward next row |
|---:|---:|---:|---:|
| −127 | −0.010 | −0.610 | 0.30% |
| −185.3 | 0.165 | −0.435 | 0.35% |
| −307.8 | 0.594 | −0.006 | 0.40% |
| −431.7 | 1.089 | 0.489 | 0% |
| −501 | outside street | 0.489 | — |

## Reproduce

From the project root with the usual development dependencies installed, run

```sh
node tools/geo/terrain/build.mjs
cmp qa-output/GEO_04/profiles.json tasks/evidence/GEO_04/profiles.json
node --test tests/geo_*.test.mjs
```

The generator uses Vite in middleware mode with WebSockets disabled. Checks compare separate interior samples against the existing game function within 0.000001 m, both sides of shared edges, downhill signs, the northern plateau and invalid inputs. These verify continuity and agreement with the authored model only. The plateau implies no longitudinal runoff there. No hydraulic simulation or runtime changes.

GEO_05 can pass the exported grid to surface(grid) in tools/geo/terrain/surface.mjs. Add the actual cross section after sampling. Explicitly hand off to existing passage and landmark builders at the limits. Do not extrapolate into the plaza or treat grid precision as physical accuracy.
