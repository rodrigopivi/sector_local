# DCC_05 · Portal detail and access

Offline prototype on 642e2b7. Original project geometry. The input is the
[current church](../../../src/sanFrancisco/church.ts) and the provisional
[dimensions](../../../content/fixtures/dcc05/portal.json), in metres.
No survey, imported artwork, game changes or production asset approval.
The sill is at world (69, 2.62325, −453.65), with +Z toward Zela.
The simple door from DCC_03 has a different opening and is not scaled to fit.

## Results

[Recorded measurements and GLB digests](report.json) from pinned Blender
4.5.18 and headless Chrome 159 on Apple silicon. WebGL 2, 960 × 600, 55°
vertical FOV, fixed directional and hemisphere lights. Each export has
three material groups and three draws. The twelve diagnostic boxes live
only in the Node verifier. No proxy is serialized or added to the scene.

| View | Arch segments | Triangles | GLB bytes | Geometry buffer bytes |
|---|---:|---:|---:|---:|
| [Near](forecourt-near.png) | 64 | 2,856 | 132,956 | 130,032 |
| [Middle](forecourt-middle.png) | 32 | 1,448 | 69,216 | 66,288 |
| [Distant](forecourt-distant.png) | 16 | 624 | 33,740 | 30,816 |

Project opening height as focal length in pixels × 4.5 m / axial depth.
Approach upgrades at 54 and 160 px. Retreat downgrades below 132 and 42 px.
The sweep evaluates 2,082 positions in quarter-metre increments from 268 m
to 8 m and back. Only the four changes render paired frames. Each pair
keeps the eye 1.6 m above sill datum, facing straight down the axis.

| Direction | Distance | Matched pair | Changed stone pixels | Maximum shift |
|---|---:|---|---:|---:|
| Approach | 48 m | [Distant](swap-0-before.png) → [Middle](swap-0-after.png) | 4 | 1 px |
| Approach | 16 m | [Middle](swap-1-before.png) → [Near](swap-1-after.png) | 362 | 1 px |
| Retreat | 19.75 m | [Near](swap-2-before.png) → [Middle](swap-2-after.png) | 292 | 1 px |
| Retreat | 61.75 m | [Middle](swap-3-before.png) → [Distant](swap-3-after.png) | 2 | 1 px |

The binary stone mask exposes the arch by hiding timber and metal.
At each differing pixel, measure the distance to the nearest foreground
pixel in the opposite mask. This measures shape, not shading or contrast.
Retaining inner pediment trim reduced the first swap from 156 changed
pixels to 58. Keeping the column bases and capitals reduced it to four
and the worst displacement from three pixels to one.

The median CPU swap was 0.03 µs and p95 0.04 µs across 50 batch averages
of 10,000 alternating resident scene replacements. This excludes decoding,
GPU uploads, rendering, shader startup and frame scheduling. It cannot
predict frame tails or phone performance. All three resident sets together
use 227,136 bytes of geometry buffers before driver overhead.

## Clearance and visual review

The proxy clips the existing closed wall to the central 15 m and reproduces
the jambs, columns and rail guards. Compare exact footprints at six decimal
places before testing 1,440 camera booms against that same slice. The closed
wall stops a 4 m boom from 1 m out at 0.85 m. The live surface supplies
four 12 cm rises and a 6 m ramp sampled at 61 points. Clear widths at the
door recess, flight and ramp are 3.24, 12.30 and 2.30 m. Allowing for the
0.32 m player radius leaves 2.60, 11.66 and 1.66 m for the centre.
The recess width grants no passage through the door. Each swap rechecks the
same live gameplay data, threshold, hinge and latch. These sockets describe
the study only. No interaction is registered. Readback probes both sides of
each arch chord and both jambs, and checks triangle winding against normals.

[Oblique](oblique-near.png) shows the deep reveal and stepped arch.
Compared with the existing church and the supplied San Francisco view 09,
the outline reads from [Zela distance](zela-middle.png), but the flat
stone omits niche carving, weathering and full door hardware. The planks
appear abruptly at the near change. At [street](street-middle.png) and
[Moral distance](moral-distant.png) the pediment matters more than grain.
These poses approximate distance only. The isolated pediment shows sky
where the church wall will stand. DCC_08 should compare the actual street
sightline, wet materials, camera orbit and cycling on both backends with
DCC_13 before considering a live switch. Keep the procedural church and
all existing collision authoritative.

## Reproduce

Use the DCC_01 pinned binary in BLENDER_BIN, project dependencies and
local Chrome. Run from the repository root. Captures go into a fresh
timestamped directory. The optional native test checks the exact GLBs.
The ordinary tests need no Blender installation.

```sh
"$BLENDER_BIN" -b --factory-startup --disable-autoexec --offline-mode --python-exit-code 7 -P "$PWD/tools/blender/detail/portal.py"
node tools/blender/detail/capture.mjs
DCC_05_VERIFY=1 node --test tests/dcc_05.test.mjs tests/sanFranciscoChurch.test.mjs
```
