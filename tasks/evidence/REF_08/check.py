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
