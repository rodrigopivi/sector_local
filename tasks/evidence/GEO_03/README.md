# GEO_03 • Northern street and footprint extract

22 December 2026 · base 2498a74 · [Pinned data](source.json) · [Lengths, hashes and exceptions](report.json)

![Downtown plan, Santa Catalina in teal and San Francisco in red](plan.svg)

## Scope and reuse

© OpenStreetMap contributors. The [download](https://api.openstreetmap.org/api/0.6/map.json?bbox=-71.5395,-16.4001,-71.5329,-16.3933) and derived geographic databases here are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain [attribution](https://www.openstreetmap.org/copyright) and database obligations downstream. No CAD or screenshot geometry. This is an offline input with no game imports or browser requests.

The query covers a buffer around X −205 to +205 and Z −555 to +90 metres in [arequipa-fountain-v1](../GEO_02/README.md). Select ways with overlapping bounding boxes, keeping whole ways and multipolygon members across the edges. Clip the illustration only. Pin element IDs, versions, coordinates, way order, selected descriptive and access tags and polygon membership. Omit contributor metadata. This is a filtered snapshot, not a general router. Turn restrictions, transit relations, interiors and access permissions need separate review before navigation. Source responses can differ by server and date. Two downloads normalized to identical bytes.

## What matched

- 3,404 nodes, 687 ways and 10 multipolygons. 108 street/path ways, 543 building footprints, 26 holes across ten areas and 14 protected area records. Also retain Santa Catalina wall 432939230 as a line. Preserve authored landmark ownership, including structures within larger reserved grounds.
- [San Francisco](../REF_06/README.md) runs passage → Moral → Ugarte → Zela at 64.59, 122.57 and 123.91 m. [Santa Catalina](../../SANTA_CATALINA.md) runs passage → Moral → Ugarte west → Ugarte east → Zela east → Zela west at 64.54, 103.25, 20.29, 122.79 and 58.14 m. Each crossing shares one source node. Preserve both offsets. Street tags describe the map. Existing game closures and traffic rules remain authoritative.
- Compared all vertices of nine longitudinal street ways, San Francisco church, Santa Catalina perimeter, two church outlines and monastery wall with REF_06/07. Maximum displacement 0.059 m is consistent with reference rounding. This checks the transform against earlier OSM data, not against a survey.
- From Z −432 to −121, sample the union of building outlines at 1 m cell centres, excluding holes. West strip X −90 to −30 has 8,803 of 18,660 cells (47.2%). East strip X 37 to 97 has 9,302 (49.8%). These strips include streets, gardens and yards. Empty cells are not automatically developable. The plan shows dense outlines around the monastery but sparse coverage east of San Francisco toward Zela. Verify gaps with references before placing generated buildings.

## Exceptions and handoff

No invalid rings or repeated street edges detected. The Plaza square w23811932 shares its outline with r9349873. Reserve the whole square and use the relation's 15 openings for pedestrian surface review. Never build both surfaces. There are 32 degree-one nodes, 21 outside the frame and 11 inside (six corridors, three footways and two service endpoints). Preserve these for review, without inventing joins. No geometry repair or parcel inference here. The importer supports the observed single closed outer ring plus closed holes. Review any flagged complex relation manually.

GEO_05 can consume pilot.json with source.json for node attributes once GEO_04 is ready. Keep imported linework separate from authored playable widths and elevations. The generator returns projected X,Z only.

## Reproduction

Run from the repository root. Plain Node suffices. The live query is unnecessary. For a new snapshot pass the raw map JSON path and a fresh output directory as the two arguments to build.mjs and review differences before replacing evidence.

```sh
node tools/geo/extract/build.mjs - qa-output/GEO_03/a
node tools/geo/extract/build.mjs - qa-output/GEO_03/b
for file in source.json pilot.json report.json plan.svg; do cmp "qa-output/GEO_03/a/$file" "qa-output/GEO_03/b/$file" || exit 1; done
node --test tests/geo_0*.test.mjs
```

Compared the raw-input rebuild and pinned rebuild byte for byte for source.json, pilot.json, report.json and plan.svg. The SHA256 values in report.json cover normalized source and projected map including trailing newlines. The projected file stays in ignored scratch space. Inspected the SVG in headless Chrome. No game assets, rendering or performance settings changed.
