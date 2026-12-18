# Plaza San Francisco

[Reference ledger 02–03](../../SAN_FRANCISCO.md) and [four park photographs](../../../references/san-francisco/README.md) guided the separate memorial and low octagonal basin, dark bench frames, clipped beds, lamps and canopy. Only the memorial uses a mapped centre. The circuit, bed and seat positions, bronze silhouette and dimensions are estimates. The stepped edge and ramp use ENV_40 paving. The shared iron rail belongs to ENV_36.

| View | Existing | Park |
|---|---|---|
| Arrival | [Before](before-1-street.jpg) | [After](after-1-street.jpg) |
| Square | [Before](before-1-inside.jpg) | [After](after-1-inside.jpg) |
| Toward church | [Before](before-1-reverse.jpg) | [After](after-1-reverse.jpg) |
| Approach | [Before](before-1-far.jpg) | [After](after-1-far.jpg) |

The new centre is open between the benches, with a taller canopy and a distinct ring around the basin. The foliage is denser and trunks straighter than the garden photo. The reverse view crops the tower tip and shows a blank study wall. Check this again with the assembled church and boundary buildings. The ramp passes north of the statue. Thin edges appear stable in the 10 and 20 cm offsets.

Run `node tasks/evidence/ENV_37/preview.mjs review . gpu` at the park commit. Headless Chrome WebGPU, 960 × 540, 56° vertical, seed 33, Tarde and wet Noche. [Baseline](before.json) and [preview](after.json) include poses and timings. Median draws increased by one in daylight including the distant view (31 to 32), two at wet night (42 to 44). Median interval stayed display-limited at 16.7 ms. No physical device test. The isolated builder adds zero shipped bytes until ENV_38 and no texture downloads.

Use parkCircuit with the existing Zela walk and park-link. buildPark supplies six seat centres at 46 cm above ground and six fixture anchors. Include its solids in both camera and movement. Seat yaw rotates +Z toward the centre.
