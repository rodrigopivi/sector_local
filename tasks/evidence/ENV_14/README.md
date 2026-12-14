# Streets beyond the plaza · 14 December 2026

[Compare the 16 matched pairs](index.html) · [Photo review](../QA_11/README.md) · [Photo credits](../../../references/README.md)

The baseline uses 32378c1. The revised scene uses the existing local sillar maps on four groups of corner buildings, a distant terrace and one shared batch of illuminated panes. All setbacks, roof heights, window spacing and colors are provisional. These façades are for views from the plaza. They have no playable interiors or verified shop identities.

## What to look for

- **San Agustín, photo 37.** The street in the photo narrows into a small opening. The solid beige rectangle is gone. The near corner now overlaps a lower roof beyond it as the tour moves toward the fountain at 0%, 5% and 10%. The rendered road still looks empty and the façades remain more regular than the photograph.
- **Calle Flores, photo 10.** A recessed side wall now breaks up the small gap at the end of the arcade. The effect is modest at this distance. Night windows are an interpretation. The photo only supports the daytime composition.
- **Misti, photo 033.** Stepped elevations flank the Cathedral. Both tower tips and the summit retain clear sky above them. The photo has a denser skyline on the right. In Fachada, check the far right and the gap through the side arch.

## Cost and reproduction

Run `npm test`, then `node tools/check-streets.mjs` with local Chrome. Output defaults to `qa-output/ENV_14`. Use `STREET_DIR` to select a fresh directory. Each renderer folder includes route.json with the production file hashes, transfer entries, browser version, draw counts, samples and errors.

Headless Chrome at 1280 × 720, device scale 1, dry weather, reduced motion. Each of the eight views discards three frames and retains twelve. Values below are medians of the eight per-view medians. CPU measures time within the instrumented animation callback. These short runs cannot establish hardware FPS or isolate GPU time.

| Renderer | CPU before → after (ms) | Frame interval before → after (ms) |
| --- | --- | --- |
| WebGPU | 4.25 → 4.70 | 49.75 → 49.90 |
| WebGL 2 | 4.15 → 4.80 | 49.90 → 49.90 |

Every sampled view added four draw calls. Transfer at canvas readiness rose from 26,452,449 to 26,453,684 bytes on both paths. QA_10 owns the first-control measurement. ART_03 should recheck the distant mesh and window cost on physical devices.
