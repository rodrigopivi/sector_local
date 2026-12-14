# ENV_20 · Gardens and fountain walk

14 December 2026 · [Open the comparison](index.html) and [inspect photo 48](../../../references/48.jpg). Choose the night walk to step through four positions and toggle rain at each one.

## What changed

The original Jardines view had a sharp green cut at the paving and several palms with nearly identical fans. In 48 a compact crown sits beside a more open one, with old fronds hanging underneath. The narrow grass around the chains meets the pavement unevenly. The photograph also includes people, birds and overcast light. It supports silhouette and edge comparisons more directly than exposure matching.

The central turf now slopes down to the paving with a short irregular fringe. The effect is subtle in the wide view. Alameda shows the changes to frond pitch, curling tips and the mix of hanging and fresh leaves more clearly. All 14 palms keep their planting points and share two base models with different proportions at each location. Individual blades still look angular up close. The raised beds along Paseo retain their straight curbs.

In the dry night samples the towers and fountain stay visible through the approach. With rain on WebGPU, lamp reflections break across paving joints and give way to the blue basin highlight at the last stop. WebGL 2 shows broader pools of light with less reflected detail. No abrupt loss of a palm or hedge was apparent at these stops. Four positions cannot rule out shimmer between them. QA_03 retains visual approval.

## Matched runs

Use `npm run build` then `GARDEN_DIR=qa-output/ENV_20/replay node tools/check-streets.mjs --garden`. Before uses 78fb580 with only the updated capture tool. Both runs use headless Chrome at 1280 × 720, reduced motion and matching simulation times across builds. An initial attempt reset time between dry and wet views and stalled the animation loop. Both saved runs advance time monotonically. Each renderer directory contains the build hashes, browser version, transfer entries and frame samples in route.json.

| Renderer | Day CPU ms | Dry night CPU ms | Rain CPU ms | Dry night draws | Rain draws |
|---|---:|---:|---:|---:|---:|
| WebGPU | 2.00 → 2.10 | 2.10 → 2.05 | 3.05 → 3.00 | 114–124 | 215–233 |
| WebGL 2 | 2.00 → 2.10 | 1.75 → 1.90 | 1.80 → 1.90 | 114–124 | 115–125 |

No draw count changed in any of the 22 matched pairs. Day views used 107–121 draws. Values aggregate per-view medians of twelve native callback timings after three warmup samples. Group median intervals were 16.65–16.70 ms. These short runs include scheduling noise and do not establish sustained device performance. The central turf replaces two triangles with 7,680 in one mesh. Check the cost of thin triangles on mobile in ART_03.

Transfer through canvas readiness increased from 26,458,982 to 26,459,520 bytes (+538) on both backends. No new textures were downloaded. Repeat QA_10 on the integrated build to measure transfer through first control.
