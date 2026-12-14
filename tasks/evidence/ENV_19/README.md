# ENV_19 · Fountain and Tuturutu

14 December 2026 · [Open the comparison](index.html). Drag the divider and choose a renderer. The falling water view loops four frames at 100 ms simulation intervals, slowed for inspection. The jump back to the first frame is a replay cut.

## Photographic review

Before sculpting, the low frontal study from the path showed the thighs breaking through the skirt. The folded hem in [415](../../../references/415.jpg) extends over the legs, and [419](../../../references/419.jpg) separates the sleeves and torso in blue light. The revised flared skirt wraps the thighs, with an uneven hem, pleats and a narrower waist. Directional blue shading makes the sleeve ridges and bell visible at night. In Pileta the figure reads mostly in silhouette. The hands and face still look simplified under magnification. The patina, light direction and folds are artistic estimates. REF_02 still needs to establish the horn bearing on site.

In [411](../../../references/411.jpg) and [420](../../../references/420.jpg) the water connects successive rims. The old isolated dashes nearly disappeared against the Cathedral. A translucent strip beneath each jet now carries moving highlights along its flight path. The changing bright spots in Caída stay connected across the four samples, and the lower arcs remain visible at plaza distance. The streams are still more regular and the foam narrower than the night spray in [417](../../../references/417.jpg). QA_03 retains final visual approval.

## Reproduction and cost

Run `npm test` and then `FOUNTAIN_DIR=qa-output/ENV_19/replay node tools/check-streets.mjs --fountain`. For the earlier build use a0a1d4d with only the ENV_19 versions of src/tour.ts and tools/check-streets.mjs. The two study cameras require `/?fountainAudit`. Both builds use the same animation timestamps, dawn and night, five views each, headless Chrome 159 at 1280 × 720. Each route.json includes build hashes and raw samples. All four routes completed without page errors.

| Backend | Median callback CPU before → after | Median interval before → after | Draws per view |
|---|---:|---:|---:|
| WebGPU | 1.95 → 2.05 ms | 16.70 → 16.70 ms | +1 |
| WebGL 2 | 1.80 → 1.70 ms | 16.65 → 16.70 ms | +1 |

Each number aggregates ten view medians using the native clock, skipping three callbacks and retaining twelve per view. The small differences include run noise. These samples cannot establish physical GPU cost or sustained frame rate. Transfer at canvas readiness grew from 26,458,189 to 26,458,982 bytes (+793) on each backend. The shared 64 × 256 texture is generated locally. ART_03 should run QA_10 again on the integrated build for the startup budget.

The geometry tests sample both edges at all 17 vertices along each of 116 jets across three tiers. They check acceleration, radial travel and at least 50 mm clearance inside each receiving lip. The capture check rejects identical consecutive screenshots. Visual review of the flow is still required because other elements animate too.
