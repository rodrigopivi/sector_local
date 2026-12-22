# GEO_05 • Northern street sections

22 December 2026 · base 1de6882 · [Plan](plan.svg) · [Junctions, seams and widths](report.json)

The offline prototype connects Santa Catalina and San Francisco via Moral, Ugarte and Zela. It uses the shared node IDs and mapped positions in [GEO_03](../GEO_03/README.md), [GEO_04 provisional ground](../GEO_04/README.md) and current authored rights of way. Each link keeps its own offsets at both ends. Only the east-facing Ugarte and Zela crossings connect through. No new street access is implied.

## Reproduce

From the repository root with project dependencies installed

```sh
node tools/geo/streets/build.mjs
cmp qa-output/GEO_05/report.json tasks/evidence/GEO_05/report.json
cmp qa-output/GEO_05/plan.svg tasks/evidence/GEO_05/plan.svg
node --test tests/geo_*.test.mjs
```

Vite loads the procedural street contracts offline with sockets disabled. The output folder contains streets.obj (3,753,262 bytes at review, Y up, metres) and streets.json (about 2.3 MB). Both are review files outside the game bundle. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

## Review and limits

- The plan shows wider central sidewalks tapering into the existing returns. The two routes remain offset at Ugarte. Colours indicate approximate elevation, with labels at the playable road axes. Positions differ from mapped centrelines by design. Preserve frontage widths and keep the original node coordinates for comparison.
- Walk, bicycle and floor collision use one analytical height function. The mesh is a preview. Its 44,218 vertices and 85,198 upward triangles form a sheet around two blocks. All 339 seam edges have two incident triangles after JSON round trip. Maximum sampled centroid difference from the analytical floor was 10.65 mm rounded up. This is not a global error bound.
- Moral and Ugarte walks range from 1.50 to 2.20 m. Zela ranges from 1.60 to 2.30 m. Widths are cross-section dimensions before props. The longitudinal grades remain 0.30%, 0.35% and 0.40%. The 60 cm drop toward Santa Catalina occurs over 34 m. None are measured elevations.
- At Zela the reference switches to a 4 mm raised garden base. The generated approach blends the final metre of the western link and eases the eastern ramp into the local road. The measured vertex deviation from the control is at most 4 mm. Regression probes cover the seam and both eastern ramp boundaries. No runtime fix is included.
- Checked in both directions along the three links and across the passage bypass, convent entry and church approach. The last three use the existing authored ground beyond the joins. The preview ends at Z −127 and the church fence, with Santa Catalina continuing to Z −501. It omits western stubs, outer arms, the full chamfer, forecourt steps, furniture and vertical blockers. Vehicle rules, obstacle clearance and live rendering remain separate integration checks. No frame or physical device measurements.
- GEO_06 can follow each row's outer vertices for the two interior blocks. Use the actual shared endpoints at the drifting eastern wall. Reserve the Moral chamfer and landmark entrances explicitly. Keep the open southern boundary for the authored passage. Do not infer a third closed block or extend the sampler toward the river.
