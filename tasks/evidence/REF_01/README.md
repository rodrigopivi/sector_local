# REF_01 • Plaza layout for ENV_01

![Plaza plan](plan.svg)

[Geometry and cameras](plan.json) · [Reference photos](../../../references/README.md) · [OpenStreetMap plaza](https://www.openstreetmap.org/way/23811932) · [MINCETUR frontage estimate](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=972)

## Coordinates and confidence

Use metres, Y up, pavement Y=0. Fountain center (0,0,0) approximates the center of mapped wall 672501983, interpreted from photos 411 and 48. Local −Z faces the Cathedral at approximately 020° true, +X toward Flores at 110°. True north points 20° left of page up. A compass heading θ maps to (sin(θ−20°), 0, −cos(θ−20°)). Keep REF_02 independent of this approximate rotation.

High confidence in frontage identities and relative order. Medium confidence in footprint scale and path axes. Low confidence in exact wall offsets, road widths, camera poses, elevations and basin outline. The JSON retains map way IDs. Decimal precision supports alignment, without implying survey accuracy.

| Side | Mapped front segment | Approximate gap from central plaza edge at midpoint axis | Photos |
| --- | ---: | ---: | --- |
| Cathedral | 92.4 m | 31 m including forecourt | 00, 12, 14 |
| Flores | 104.5 m | 23 m | 10, 12 |
| Municipalidad | 102.7 m | 15 m | 20, 21, 24 |
| San Agustín | 99.1 m | 12 m | 30, 37 |

MINCETUR gives about 105 m for each portal. The table measures selected building edges, excluding corner returns. The Cathedral row uses the main façade segment only. Keep side wings and forecourt separate. The central polygon spans 87.0 × 82.8 m. Gaps include public paving, sidewalks and possible setbacks. Road-only widths remain unknown. Do not add a second street allowance to the mapped offsets.

For walking tests follow southern footway 967346769 from (0.8,41.3) to (0.4,14.5), about 26.8 m. The inner loop on 967346766 is roughly 111 m around the fountain. Exclude its northern access spur when timing a lap. Follow the 14 white centerlines and preserve the gaps between green beds. Derive path widths visually from 48 and 411. The overlapping grass polygon 550749176 was omitted at the fountain to avoid covering the basin. Inspect collisions and actual walking times during CORE_03.

## Proposed cameras

Positions are (X,Y,Z). The JSON supplies horizontal targets. Tune pitch and field of view against photos during QA_01. These are test compositions, not recovered camera metadata.

| ID | Position | Framing |
| --- | --- | --- |
| A | 0, 1.65, 54 | Opening toward Cathedral. Check Misti visibility independently in REF_04. |
| B | 61, 1.65, 32 | Diagonal Cathedral view from Flores, 14 |
| C | −52, 1.65, 36 | Along San Agustín toward Cathedral, 37 |
| D | 19, 1.65, −49 | Cathedral end toward Flores, 12 |
| E | 0, 1.65, 13 | Basin and bronze detail, 411 and 419 |
| F | −35, 1.65, −48 | Municipal frontage across gardens, use 21 for upper detail |
| G | −38, 7, 54 | Elevated skyline trial, 033. Adjust lateral position after REF_04. |

## Method and reuse

Derived from [OSM bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=-71.5381,-16.3997,-71.5357,-16.3976). For longitude λ and latitude φ in degrees, E = 106840(λ + 71.5369) + 6.8 and N = 110660(φ + 16.3988) + 3. Rotate to X = E cos20° − N sin20°, Z = −E sin20° − N cos20°. Round to 0.1 m. Run `python3 tasks/evidence/REF_01/check.py` to validate the SVG structure, footprint closures, photo links and camera origins. This check cannot establish clear sightlines or actual heights.

Map geometry © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). Keep attribution and license information with derived data. Review redistribution requirements in REL_01.
