"""Run with Python 3 from any directory. No network or game dependencies."""
from pathlib import Path
import json
import math
import xml.etree.ElementTree as ET

here = Path(__file__).resolve().parent
photos = here.parents[2] / "references/mercaderes"
catalog = (photos / "README.md").read_text()
files = list(photos.glob("*.jpg"))
assert len(files) == catalog.count("](https://creativecommons.org/licenses/") == 14
for file in files:
    data = file.read_bytes()
    assert data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9"), file
    row, = [line for line in catalog.splitlines() if f"]({file.name})" in line]
    assert "wiki/File:" in row and "CC BY-SA" in row

route = json.loads((here / "route.json").read_text())
points = route["stations"]
assert route["way"] == 110815337 and route["tags"]["motorcar"] == "no"
assert len(route["buildingWays"]) == 76
distance = 0
for a, b in zip(points, points[1:]):
    assert a["xz"][0] < b["xz"][0]
    distance += math.dist(a["xz"], b["xz"])
    assert abs(distance - b["m"]) < .006
assert abs(distance - 492.92) < .01
assert points[2]["joins"][0]["kind"] == "cycleway"
drawing = ET.parse(here / "plan.svg")
labels = list(drawing.getroot().itertext())
for index, name in zip([0, 1, 5, 6, 8], ["San Francisco", "Jerusalén", "Rivero", "Peral", "Colón"]):
    point = points[index]
    assert any(j["name"] == "Calle " + name for j in point["joins"])
    assert name in labels and f'{point["m"]:.1f} m' in labels
print(f"{len(files)} photographs, {len(points)} stations, {distance:.2f} m, plan labels OK")

# REF_09 • Keep the chart, survey controls and junction semantics in sync.
assert route["tags"]["width"] == "8" and route["tags"]["highway"] == "pedestrian"
assert all(len(ring) >= 4 and ring[0] == ring[-1] for ring in route["buildingWays"].values())
assert [p["m"] for p in points] == [0, 123.7, 125.4, 177.2, 198.71, 247.01, 370.61, 419.71, 492.92]
line, = drawing.findall(".//{http://www.w3.org/2000/svg}polyline")
assert [list(map(float, xy.split(","))) for xy in line.get("points").split()] == [p["xz"] for p in points]
for index, north, south, direction in [
    (1, "Jerusalén", "San Juan de Dios", -1),
    (5, "Rivero", "Nicolás de Piérola", -1),
    (6, "Peral", "Perú", 1),
    (8, "Colón", "Pizarro", -1),
]:
    point = points[index]
    for name, side in [(north, -1), (south, 1)]:
        branch, = [j for j in point["joins"] if j["name"] == "Calle " + name]
        assert side * (branch["neighbor"][1] - point["xz"][1]) > 0, name
        assert branch["oneway"] == "yes" and branch["order"] == ("starts" if side == direction else "ends"), name

east, = [j for j in points[8]["joins"] if j["name"] == "Octavio Muñoz Najar"]
assert east["neighbor"][0] > points[8]["xz"][0]
assert len(points[2]["joins"]) == 2 and all(j["kind"] == "cycleway" and j["width"] == "1.5" for j in points[2]["joins"])
assert math.isclose(points[2]["m"] - points[1]["m"], 1.7)
for i, side in [(3, 1), (4, 1), (7, 1)]:
    branch, = points[i]["joins"]
    assert branch["kind"] == "corridor" and side * (branch["neighbor"][1] - points[i]["xz"][1]) > 0
assert points[3]["joins"][0]["layer"] == "-1"
x0, z0 = points[0]["xz"]
x1, z1 = points[1]["xz"]
rail_z = z0 + (74 - x0) * (z1 - z0) / (x1 - x0)
assert round(rail_z, 1) == -65.1 and round(math.hypot(74 - x0, rail_z - z0), 1) == 12.6
print("Plaza join, diagram, four road junctions, cycle offset and three corridor sides OK")
