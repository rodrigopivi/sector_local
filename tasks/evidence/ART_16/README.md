# ART_16 · Resident review

17 December 2026 · [Workshop instructions and asset sources](../../../src/residents/README.md)

## Face and silhouette

| View | c3f433d | ART_16 |
| --- | --- | --- |
| WebGPU, portrait 21 | [Before](before/webgpu-elder.jpg) | [After](after/webgpu-elder.jpg) |
| WebGPU, same person in profile | [Before](before/webgpu-profile.jpg) | [After](after/webgpu-profile.jpg) |
| WebGL 2, same profile | [Before](before/webgl2-profile.jpg) | [After](after/webgl2-profile.jpg) |
| WebGL 2, portrait 38 | [Before](before/webgl2-walker.jpg) | [After](after/webgl2-walker.jpg) |
| WebGPU, portrait 34 | [Before](before/webgpu-standing.jpg) | [After](after/webgpu-standing.jpg) |
| Emulated touch | [Before](before/touch-elder.jpg) | [After](after/touch-elder.jpg) |

In the earlier profile, a stripe runs from the cheek to the ear and a darker patch ends at the chin. The original cylindrical projection allowed inner mouth surfaces to overwrite the cheek. Resolving head and eye depth together and blending portrait lighting with continuous MakeHuman skin removes that stripe. Both eyes now show under the silver fringe. The [original generated portraits](../ART_14/README.md) have more fine skin detail than the in-game faces. The temples still look smoother than the cheeks, the hairline can look sharp and the eyes and expressions are fixed. These are approximations from front views, without measured side profiles.

The game uses 40 distinct portrait measurements. Eight residents have explicit body presets. The [seated visitor](after/webgl2-seated.jpg) and the wider suit above show changes to the fitted clothes. The neutral lineups cover residents [1–10](studio/faces-0.jpg), [11–20](studio/faces-10.jpg), [21–30](studio/faces-20.jpg) and [31–40](studio/faces-30.jpg) in groups ordered right to left.

## Character workshop

Compare [short and heavy](studio/heavy.jpg) with [tall and slim](studio/tall.jpg) using the same portrait, clothing and fixed camera. See the [face controls](studio/face.jpg) and [narrow layout](studio/mobile.jpg). Run `node tasks/evidence/ART_16/studio.mjs` with Vite on port 5176. The check exercises switching, editing, retaining existing settings, turning, reset and mobile layout. To keep a change, copy its entry to the source presets.

## Cost and reproduction

Run `RUN=after node tasks/evidence/ART_16/review.mjs` in the project root. For the baseline run the same script against c3f433d with RUN=before. The camera is relative to the same resident and uses the same distance, angle and lighting. Portraits use the settled tour, followed by 90 live frames in the lane for timing. The seated view was added after the baseline. All samples used headless Chrome at dry dawn. Desktop uses High 1280 × 720 and touch uses WebGL 2 Low 844 × 390 with reduced motion. No physical phone was tested.

| Profile | Frame ms before → after | CPU ms before → after | Draws before → after | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| webgpu [before](before/webgpu.json) · [after](after/webgpu.json) | 16.67 → 16.67 | 1.90 → 2.39 | 95 → 95 | 1,619,579 |
| webgl2 [before](before/webgl2.json) · [after](after/webgl2.json) | 16.68 → 16.67 | 1.75 → 2.62 | 95 → 95 | 1,619,579 |
| touch [before](before/touch.json) · [after](after/touch.json) | 33.33 → 33.34 | 1.95 → 4.63 | 105 → 105 | 1,846,581 |

The production entry grew by 3,598 bytes to 1,051,396. The streamed face atlas grew by 395,526 bytes to 799,740. Decoded RGBA with a full mip chain would require about 48 MiB instead of 21 MiB. The body binary and clothes atlas stayed byte-identical. CPU samples were higher, especially on emulated touch. Single runs cannot establish the cause. Test memory and pacing on physical phones before raising resolution again.
