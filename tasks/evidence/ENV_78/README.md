# ENV_78 • The Río Chili and its banks

23 December 2026

**The river, its bed, boulders, river wall and bushes are ready as two modules, `src/chili/water.ts` and `src/chili/banks.ts`.** The water runs, breaks white at stones, pillars and banks, and stands still with reduced motion. WebGPU and WebGL 2 give the same picture. The river is not in the game yet: ENV_77 adds it. Rodrigo has not judged the pictures yet.

![Photograph and model](compare.jpg)

The photograph is `references/puente-grau/arches.jpg` (Velune15, CC0). The two views are close, not the same: the model has a taller river wall on the right and fewer plants. The other photographs were used for comparison by eye only.

![Four views](views.jpg)

The pictures come from a test page with the bridge, plain ground and the key, sky, fog and reflection values of the game for Amanecer, Ocaso and Noche. The plain green and grey ground and the blue gaps in it belong to that page.

## Numbers

| | From the bridge, up or down the river | Everything |
|---|---:|---:|
| Triangles | 117,900 | 137,300 |
| Draws, without shadows | 10 | 12 |

- Geometry and instances: 0.65 MB. Three generated textures: about 3 MB with their smaller copies (calculated, not measured).
- Shadows draw the wall, the three near groups of stones, the bushes and the small trees again. The far stones cast none.
- Building both modules takes about 0.5 s on the Mac used here, before the first frame.
- In 0.7 s the moving water changed about 69% of the pixels in the lower part of the view, and 0% with reduced motion, on both renderers.
- `tests/env_78.test.mjs` checks every corner of every stone and leaf against the avenue, the bridge and its pillars, the wall against the outline, the ground against `land()`, repeatability and the budget.

## Estimated and invented

- Course, width and levels of the river come from `src/chili/layout.ts`; its heights are estimates.
- Every boulder, bush, small tree and white break is invented. The photographs only show how many there are and of what kind. The gravel bar with bushes below the middle pillar is in the 2025 photograph; its place and size are estimates.
- The river wall is 0.45 m thick and 0.95 m high by estimate. Its joints are invented. It goes on past the south rail to Z −345, because the 2014 photograph shows it there.
- The low road bridge of the 2014 photograph is left out.

## Limits

- The water is a flat sheet. Waves are shading only, so the edge at a stone does not move.
- From far away the ripples show a faint regular pattern.
- The leaves are the game's leaf picture on flat cards, rougher than the willow-like leaves in the photograph.

## Not measured

Frame time on any device, memory on the graphics card, phones, rain, and the look inside the game with its own sky and shadows.
