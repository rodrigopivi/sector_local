# GEO_01 • Downtown source audit

22 December 2026 · base 720cbf2 · [Aggregate inventory](inventory.json) · [Pilot](../../GEOGRAPHY.md)

**Plan — use existing OSM anchors.** The private drawing is useful for independent comparison. Hold importing or distributing its geometry pending provenance, authorization and calibration. **Height — retain provisional game grades.** All 9,290 contour fit points, controls and polyline vertices decoded at Z=0. The drawing supplies a way to investigate relative relief, with no direct 3D surface.

## Findings

- AC1027, 18 layers. Bounds E 227971.84–230796.12 and N 8184507.16–8186573.46. Grid lines and labels agree at 500-unit spacing. Metres are plausible. INSUNITS=0, no GEODATA object found. Projection, horizontal datum, vertical datum, accuracy, survey date and author unconfirmed. Do not assume WGS84 UTM from numeric ranges or treat INSBASE as the fountain.
- MAN contains 1,230 lightweight polylines plus 669 lines, 16 arcs and a circle. LOTES contains 9,085 lines and 62 lightweight polylines. These counts describe objects, not parcel totals. Check topology and gaps before inferring blocks. RIO has 387 entities. Plaza de Armas has one eight-vertex outline.
- curvas5 has 53 curves, curvas1 has 225. The separate texto cota labels span 2300–2375 at intervals of five. A five-unit major interval and one-unit intermediate interval are hypotheses. BM.3 = 2334.568 is an annotation. Its insertion point does not establish a surveyed location. No POINT entities found. Zonificación lists 2.50 and 9.13 under PENDIENTE %. Neither is a street profile.
- GEO_04 should trace a sample across the pilot, associate unambiguous labels with connected curves, check intermediate counts and downhill direction, then validate against independent heights. Preserve uncertainty across gaps. Do not infer steps from contours or overwrite the Cathedral and passage controls.

## Local reproduction

Use an ignored directory and a private copy. Run from the project root with LibreDWG 0.15 on the path. The audit used the arm64_sequoia Homebrew bottle SHA256 `1bd96cc918ad05f71961a904a31dc7b9a48b80bc77d4270777a70d3e7e2ffd4f` unpacked locally with DYLD_LIBRARY_PATH pointing to its lib directory. No runtime or global install.

```sh
dir=qa-output/GEO_01
mkdir -p "$dir"
cp "$HOME/Desktop/AQP_Maps/TOPOGRAFIA_CENTRPO_HISTORICO AQP.dwg" "$dir/city.dwg"
dwgread -O JSON "$dir/city.dwg" > "$dir/city.json"
dwgread -O DXF "$dir/city.dwg" > "$dir/city.dxf"
python3 tools/geo/audit/inspect_dwg.py "$dir/city.json" "$dir/city.dxf" > "$dir/report.json"
diff -u tasks/evidence/GEO_01/inventory.json "$dir/report.json"
node --test tests/geo_01.test.mjs
```

Both exports returned SUCCESS. Compared original DWG decode to ASCII DXF by handle, type, layer and ordered coordinates within 0.000001 drawing units. Samples include plaza 2D0A, fit spline 2D54 and vertex 2E30. All eight plaza points and all contour coordinates matched. Both exports use the same reader. This check cannot detect shared decoder errors or prove spline interpolation equivalence. DXF adds control data for fit splines. No comparison of knots, line styles, bulges, text rendering, insert transforms or lot closures. Neither export goes into the game.

## Source ledger

Owner-supplied Desktop/AQP_Maps files, SHA256 below. Keep local for review. No redistribution rights established. PNGs m1–m4 respectively show district context, network, plaza scale and northern pilot. No tracing or texture extraction.

    ba8af404ff0cf62f33e04558fadcd68a29e5ba58ebc27428ea1836814bacf640  TOPOGRAFIA_CENTRPO_HISTORICO AQP.dwg
    459b06f66a1745e88791e67adaf0f8801654ffe93533589b9e3c34d6bc3f11c1  aqp_downtown_m1.png
    dae6016eafed2faf60216f05b883de352c739ac3f04605745fb5c71e50036809  aqp_downtown_m2.png
    da56759b88f79f5b148563b356171a7f26004ebc3f216dcd150954873d4d591a  aqp_downtown_m3.png
    0a486863229fef4145ab88df4ce57fa79cc09ce77d3850b64e8036f108ff103a  aqp_downtown_m4.png

Use [REF_01](../REF_01/README.md) and [REF_06](../REF_06/README.md) under [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Preserve attribution and review derivative database obligations before distribution. Pinned inputs below. GEO_03 must pin any new extract. [Municipal styles plan](https://www.muniarequipa.gob.pe/wp-content/uploads/2025/10/plano_nivel2.pdf) is a candidate only, no file acquired or hashed here. Hold reuse pending terms.

    f2ebbb49606691c764c8fd6a2b6edc79b0d1cdd2d31a1855db2e31ed103a177a  tasks/evidence/REF_01/plan.json
    629eae12a662cd2d1a8cbc5ee8e448336d7c2e9b0e04c1baa8e1db7417501144  tasks/evidence/REF_06/layout.json
