# ENV_35 · Street furniture

[Card](../../done/ENV_35_DRESS_SAN_FRANCISCO.md) · [Builder](../../../src/sanFrancisco/furniture.ts) · [Tests](../../../tests/sanFranciscoFurniture.test.mjs)

ENV_38 should add buildFurniture once with the shared plantTrees callback. Append its 74 solids and 13 fixture anchors. The thin paint and drain covers are cosmetic. The existing gate already has posts and open leaves. The new lantern projects from its northern hinge. The other 12 anchors sit beneath the angled street lamps. Fixture pools and the final camera pass belong to ENV_38.

The 62 planters have six timber slats, a dark liner, edge caps and fasteners. Their sizes and spacing are estimates. Low shrubs protect the approach sightline. The centre and both sidewalks clear the 0.32 m player and a provisional 0.48 m stroller radius at 10 cm intervals. Movement tests inject the actual footprints into traversal and drive all three paths both ways. The tests also sample tilted bases on nonzero grades, check each corner against the planter strips and cast rays to the tower and portal.

## Visual comparison

- [Before](before-1-street.jpg) · [After](after-1-street.jpg) · [WebGL 2](gl-1-street.jpg) · [Wet night](after-4-street.jpg)
- [Gate before](before-1-gate.jpg) · [Gate after](after-1-gate.jpg) · [Moral](after-1-moral.jpg) · [Walking beside the planters](after-1-row.jpg)

References 04–10 show more vegetation on the left with occasional opposite boxes beside crossings. The view keeps the church in the gap. The shrubs are more uniformly trimmed and the boards less weathered than the photos. The warm lantern and open passage match the approach in 12–18. The new lamps still need their night light pools. No parked cars, traffic barriers, lane dividers or duplicated terrace furniture.

## Reproduction

Run `node tasks/evidence/ENV_35/preview.mjs review . gpu` from the checkout at this card. Use a fresh tag and gl for fallback. The script generates an ignored Vite preview using the ENV_39 harness. Headless Chrome, 960 × 540, 56° vertical field of view, seed 33, Tarde and wet Noche. Reports include camera coordinates, targets, draws and frame costs. [Baseline](before.json) · [Preview](after.json) · [Fallback](gl.json). No physical phone measurement. The isolated production preview adds 3,752 entry bytes or 1,690 gzip bytes with Node gzipSync. No new textures. The shipped scene remains unchanged until ENV_38.

WebGPU median draws rose from 30 to 39 at Zela, 39 to 50 at Moral and 47 to 66 in rain. Median interval was display-limited at 16.7 ms. WebGL 2 matched daylight draws after splitting instance batches to stay within 16 KiB. The 20 cm lateral sequence showed no visible switching of curb paint or grate surfaces. The nearest crown partially overlaps the bell from the left at Zela.
