# GEO_06 • Two northern blocks

22 December 2026 · base e63e8fd · [Parcel masks and access lines](blocks.json) · [Street model](../GEO_05/README.md) · [Original footprints](../GEO_03/source.json)

![Mapped outlines, proposed lots, access reservations and unassigned space](plan.svg)

## Result

| Block | Area m² | Mapped masks | Proposed lots | Protected m² | Unassigned m² |
|---|---:|---:|---:|---:|---:|
| Moral–Ugarte | 12,413.50 | 37 | 7 | 582.10 | 5,301.59 |
| Ugarte–Zela | 12,693.79 | 31 | 7 | 81.93 | 5,500.16 |

Only the two loops with closed street edges qualify. The southern passage remains open. The blue shapes show mapped building coverage inside the street and access constraints. Orange frontages fill about 1,121 m². The large interior gaps stay unassigned. They may contain courtyards, paths or unmapped buildings. The green loop on Moral protects service access and its interior. The smaller entrance off Ugarte and the diagonal corner on Santa Catalina stay clear.

## Rules for GEO_07

- Coordinates are local X,Z metres. Use the polygon rings in blocks.json with the GEO_05 floor for door heights. These are design proposals, never surveyed property lines. Mask keys retain the w/r OSM namespace. Keep original geometry in GEO_03 immutable.
- Protected polygons, plaza and convent boundaries, inner rings and the existing 2.6 m Moral chamfer take priority. An estimated 2.5 m buffer on each side of the three mapped service ways preserves access. Confirm actual widths before release. Preserve existing navigation and mission reservations during integration.
- 69 source footprints meet the blocks. 23 require review for clipping against streets, protected space or another footprint. One has no usable area left. The review lists retain those IDs. Sorted source order assigns intersecting coverage once. Do not treat clipped masks as approved edits or automatically place doorways on them.
- Infer only where a continuous strip at least 6 m wide and 5 m deep fits. Project blocked frontage intervals and leave 10 cm at their ends. Aim for 10 m widths, trying 14, 11, 8 then 5 m depths. Process Santa Catalina and San Francisco before northern and southern edges. Corner records mark single owners or a hold for unmatched corners. IDs use block, street and start station in millimetres. Stable with fixed geometry. Reconcile IDs before replacing a source snapshot.
- Review the 14 proposed lots first. Access checks demonstrate contact with the street surface and a 20 cm outward probe. Door swing, resident routes and furniture clearance still require gameplay review.

## Reproduction

From the repository root with normal dev dependencies. Shapely and NumPy are isolated offline authoring tools. They are unnecessary for the game and Node suite. Tested with Python 3.9.6 on Apple silicon.

```sh
node tools/geo/extract/build.mjs
node tools/geo/streets/build.mjs
python3 -m pip install --only-binary=:all: --target qa-output/GEO_06/lib shapely==2.0.7 numpy==1.26.4
PYTHONPATH=qa-output/GEO_06/lib python3 -B tools/geo/blocks/build.py
PYTHONPATH=qa-output/GEO_06/lib python3 -B tools/geo/blocks/check.py
cmp qa-output/GEO_06/blocks.json tasks/evidence/GEO_06/blocks.json
cmp qa-output/GEO_06/plan.svg tasks/evidence/GEO_06/plan.svg
node --test tests/geo_*.test.mjs
```

Repeated the export and compared bytes on the same toolchain. The Python check reopens the serialized polygons and checks validity, pairwise overlap, full coverage, frontage and access, including synthetic protected sites, courtyard holes and corner priority. Area tolerance 0.000001 m² is a numerical check only. Node tests use the pinned masks without Python. Inspected the plan in headless Chrome. No runtime integration, downloads, build cost or physical device measurements.

© OpenStreetMap contributors. Geographic data and derivatives under [ODbL 1.0](https://www.openstreetmap.org/copyright). Retain attribution. No private CAD geometry.
