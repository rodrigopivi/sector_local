# GEO • Downtown Arequipa

Reconstruct the area from Plaza de Armas north to Zela along Santa Catalina and San Francisco. Use Moral and Ugarte to verify cross-street connections. Compare this known neighborhood before expanding. This optional track leaves the campaign order, Iris’s current assignment and [Blender review](BLENDER.md) unchanged.

## Delivery

| Card | Outcome | Dependencies |
|---|---|---|
| [GEO_01](done/GEO_01_AUDIT_DOWNTOWN_MAP_SOURCES.md) | Audit downtown map sources | none |
| [GEO_02](done/GEO_02_CALIBRATE_THE_CITY_COORDINATE_SYSTEM.md) | Calibrate the city coordinate system | GEO_01, REF_01, REF_06 |
| [GEO_03](done/GEO_03_EXTRACT_STREETS_AND_FOOTPRINTS.md) | Extract streets and footprints | GEO_02 |
| [GEO_04](done/GEO_04_BUILD_THE_TERRAIN_SURFACE.md) | Build the terrain surface | GEO_02 |
| [GEO_05](done/GEO_05_GENERATE_CONNECTED_STREETS.md) | Generate connected streets | GEO_03, GEO_04 |
| [GEO_06](done/GEO_06_DERIVE_BLOCKS_AND_PARCELS.md) | Derive blocks and parcels | GEO_05 |
| [GEO_07](done/GEO_07_GENERATE_GRADED_BUILDING_FRONTAGES.md) | Generate graded building frontages | GEO_06, GEN_13, ENV_39 |
| [GEO_08](done/GEO_08_REVIEW_THE_NORTHERN_PILOT.md) | Review the northern pilot | GEO_07 |
| [GEO_11](done/GEO_11_RAISE_THE_GENERATED_HOUSES.md) | Raise the generated houses | GEO_08 |
| [GEO_09](done/GEO_09_STREAM_GEOGRAPHIC_SECTORS.md) | Stream geographic sectors | GEO_08, CORE_05 |
| [GEO_10](todo/GEO_10_EXPAND_DOWNTOWN_BY_SECTOR.md) | Expand downtown by sector | GEO_09, GEN_55 |

GEO_01–05 establish the northern pilot. GEO_06 identifies 14 proposed lots in the two closed blocks between Moral, Ugarte and Zela. GEO_07 fits procedural frontages to those lots offline. GEO_08 made eleven of them playable without setbacks behind an opt-in switch. Rodrigo approved the pilot on 22 December 2026. The authored city stays the default. Keep the 23 flagged source conflicts under review. Retain the authored city as the control. A completed study can recommend a hold. Only the coordinator releases adoption blockers after reviewing evidence.

Since 26 December 2026 new streets and houses are records for `world-builder` ([rule](../AGENTS.md#streets-and-houses)). The generator of GEO_05–07 is legacy. Its map lines, heights and flagged conflicts remain useful sources.

## Future western expansion • Río Chili and Puente Grau

Reserve a future GEO_10 sector study for the streets descending from the historic centre to Avenida La Marina, the Río Chili banks and Puente Grau. This is a planning direction only. Keep GEO_06–09 focused on the northern pilot.

- Extend the licensed street extract and obtain independent height controls at the upper street tie-ins, intermediate crossings, La Marina, banks and both bridge approaches. Verify the horizontal and vertical datums and check gradients in both directions. Preserve local landings and changes in slope.
- Survey or verify retaining walls, terraces, steps, ramps, level door thresholds and drainage along the descent. Never extrapolate the provisional 60 cm cross-street drop or interpret flat CAD geometry as elevation.
- Model bridge deck, banks, water and any lower routes as separate surfaces where they overlap in plan. Track route connectivity by level so walking, bicycle, collision and camera queries cannot snap between deck and river. Verify clearances and sector seams before opening the area.

## Inputs and confidence

- Local candidate in `~/Desktop/AQP_Maps/` is `TOPOGRAFIA_CENTRPO_HISTORICO AQP.dwg` (space before AQP). Only the header and thumbnail have been inspected. Elevations, extent, units, rights and survey accuracy remain unknown. Never infer heights from layer colors.
- Use `aqp_downtown_m1.png` through `m4.png` for visual checks of river and district context, street connectivity, plaza scale and the northern pilot respectively. Keep private originals and restricted imagery outside version control.
- Use [OpenStreetMap](https://www.openstreetmap.org/copyright) for candidate street and building geometry. Record attribution and review redistribution obligations for extracts and derived data. Consult the [municipal style plan](https://www.muniarequipa.gob.pe/wp-content/uploads/2025/10/plano_nivel2.pdf) for architectural context subject to permissions. A building outline alone cannot establish a legal parcel or entrance.
- Preserve the [REF_01 fountain origin](evidence/REF_01/README.md) and [REF_06 rotation and distances](evidence/REF_06/README.md). Use local metres, Y up, negative Z toward the Cathedral. Keep surveyed, mapped, estimated and authored values distinguishable. REF_02 and REF_03 still require on-site evidence.

## Offline workflow

Inspect a copy in QGIS or a compatible CAD reader. Evaluate LibreDWG or ODA conversion to DXF and ezdxf extraction if necessary. Consider GDAL, Shapely and SciPy only where useful. Record tool versions and conversion losses. No GIS packages, CAD readers, live map requests or Blender installation required for ordinary builds or play.

Export versioned local definitions with stable IDs, source revision, transform, bounds, uncertainty, seed and explicit overrides. GEO owns placement and ground. [GEN](GENERATIVE.md) resolves reusable building definitions. Approved DCC parts supply detail. Keep Arequipa data in the city instance and shared algorithms independent of location.

Sample broad terrain first, then solve street grades and shared junctions. Preserve authored stairs, ramps, terraces and level door thresholds. Keep the existing [elevation estimates](../src/elevations.ts) and [San Francisco grades](../src/sanFrancisco/contracts.ts) wherever stronger evidence is absent. Use one ground model for rendering, collision, residents and bicycles.

Reserve landmarks and mission spaces before filling gaps. Batch repeated modules and simplify distant façades. Tune detail distances from traversal measurements. Keep sector boundaries independent of persistent gameplay IDs.

## Verification

Agree spatial tolerances and performance budgets against the current build before comparisons. Record sources, reproducible commands, generated hashes and unresolved gaps. Run the [checks for one card](../AGENTS.md#tests), board and scope checks. Reserve integration files on the board before touching shared consumers.

Match control and candidate cameras, weather, lighting and viewport on WebGPU and WebGL 2. Critique against photographs. Compare bytes, frame times, memory and loading stalls with [CORE_05](evidence/CORE_05/README.md). Distinguish headless from physical landscape phone results. Hold deployment for missing required evidence, unexplained drift or regressions. Restore the authored sector and verify existing saves and routes on rollback.
