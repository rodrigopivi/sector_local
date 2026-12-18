# ENV_36 · Iglesia de San Francisco

[Accepted commit and checks](../../done/ENV_36_MODEL_SAN_FRANCISCO_CHURCH.md) · [Church](../../../src/sanFrancisco/church.ts) · [Geometry and collision tests](../../../tests/sanFranciscoChurch.test.mjs)

## Street review

| View | Existing study | Exterior preview |
| --- | --- | --- |
| Cathedral passage | [Before](before-1-gate.jpg) | [After](after-1-gate.jpg) |
| Moral | [Before](before-1-moral.jpg) | [After](after-1-moral.jpg) |
| Ugarte | [Before](before-1-ugarte.jpg) | [After](after-1-ugarte.jpg) |
| Approach | [Before](before-1-street.jpg) | [After](after-1-street.jpg) |
| Zela | [Before](before-1-zela.jpg) | [After](after-1-zela.jpg) |
| Forecourt | [Before](before-1-door.jpg) | [After](after-1-door.jpg) |
| Wet night | [Before](before-4-street.jpg) | [After](after-4-street.jpg) |

References 04–06 guide the left tower, stepped curves, quatrefoil around the oculus, barred windows and warm portal. The silhouette is faint against the mountain at Moral, and partly obscured at the passage. The paired windows and brick surround separate clearly at Ugarte. The dome and cross survive the low Zela angle after lowering the cornice. The sill still hides the bottom of the bell there. The masonry looks more uniform and the metalwork heavier than in the photos. The side entrance is simplified. On the [20 cm](after-shift-0.2.jpg) and [10 cm](after-shift-0.1.jpg) approach offsets the silhouettes stayed stable. Thin bars lose some definition with distance.

References 02–03 were available through the route ledger descriptions. The closed state, four 12 cm rises, 6 m ramp on the east, rail placement, mouldings and tower proportions are provisional. No survey or interior. The 24 m tip elevation and 4 m gate come from the layout.

## Reproduction and cost

Run `node tasks/evidence/ENV_36/preview.mjs review . gpu` in the card checkout. Use a fresh tag and gl for fallback. The script derives an ignored preview from ENV_39. It swaps only the visual study through Vite. Headless Chrome at 960 × 540, 56° vertical field, seed 33, Tarde and rainy Noche. Camera positions and targets are in [preview.mjs](preview.mjs). [Study](before.json) · [WebGPU](after.json) · [WebGL 2](gl.json) · [Fallback portal](gl-1-door.jpg).

The isolated Vite production preview changed the entry from 1,088,770 to 1,093,694 bytes, +2,201 bytes after Node gzipSync. No new texture files. Three batched meshes reuse plaza stone and timber. Median WebGPU draws at Zela went from 29 to 32, at Moral from 36 to 39 and in rain from 47 to 53. WebGL 2 matched the daytime counts. Median frame intervals were display-limited at 16.7 ms. No physical laptop or phone measurements.

## Integration

ENV_37 can join the paving at precinct.divide, X 55.2. Keep the turn 1.5 m behind the gate level. ENV_38 should retain the route paving, remove the study, old rails and duplicate church return boxes, and use the group, 17 solid footprints and height callback from buildChurch. Give the height callback priority over districtFloor wherever defined. The closed front wall stops the camera boom. Tests sample downward rays on the raised surfaces, check player clearance, both door leaves, the belfry and park connection. Repeat traversal and lighting checks in the combined game with the actual frontages and vegetation.
