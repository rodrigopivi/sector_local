# CORE_52 — The fountain rests when nobody sees it

25 December 2026, on base `7b08c5d1`. **Out of view, the spray now costs nothing, instead of 0.22 to 0.25 ms per frame, and no picture changed.** With the fountain in view it costs the same as before.

## The rule

The place of every drop follows from the time alone. So the game only notes the time, and the drops are placed when Three is about to draw the spray (`onBeforeRender`). Three asks this for every camera, so the mirror of the wet ground counts as well as the player's camera. Once per moment is enough: a second camera in the same frame finds the drops in place. The spray casts no shadow and is not in the sky picture, so neither needs it.

One exception: from streets farther than 150 m the fountain is often in the direction of view, but behind houses. There the drops are left where they are. Above 8 m, where the camera looks over the roofs, they always move.

When the time stands still, nothing is placed or sent again. Reduced motion had no rule of its own for the spray and still has none.

## Work per frame

Laptop (Apple M4 Max), Chrome 159 headless, 1440 × 900 at twice the pixels, High. Three rounds, old and new build by turns, 4 s each. Medians in ms:

| | Spray, before | Spray, after | All work, before | All work, after |
|---|---:|---:|---:|---:|
| **WebGPU** | | | | |
| Plaza, fountain in view | 0.21 | 0.21 | 4.2 | 4.2 |
| Plaza, looking away | 0.23 | 0 | 3.4 | 3.2 |
| Jerusalén, looking along it | 0.23 | 0 | 3.3 | 3.1 |
| Jerusalén, towards the plaza | 0.24 | 0 | 3.6 | 3.4 |
| **WebGL 2** | | | | |
| Plaza, fountain in view | 0.22 | 0.23 | 4.1 | 4.1 |
| Plaza, looking away | 0.25 | 0 | 3.5 | 3.2 |
| Jerusalén, looking along it | 0.25 | 0 | 3.4 | 3.2 |
| Jerusalén, towards the plaza | 0.25 | 0 | 3.6 | 3.4 |

292 kB of drops per frame are no longer sent to the graphics chip either.

## Is the picture the same?

| | Result |
|---|---|
| First frame after turning towards the fountain, against a fountain always in view, both renderers | Same pixels |
| First frame after coming back from 210 m, both renderers | Same pixels |
| Only a second camera sees it, as the mirror does, both renderers | Same pixels |
| Guided tour, 134 pictures, old and new build | All equal |
| Five kinds of light, 64 pictures | All equal |
| 214 places on 15 streets beyond 150 m, each at eye height and at 7.9 m, drawn with and without the spray, both renderers | The spray shows in none |

The first three are tests in `tests/core_52.test.mjs`. The last one is in [measure.mjs](measure.mjs), which also measured the times. It counts a difference of more than 1 of 255.

The last check found a fault in the first version: from above the roofs the spray can be seen at 250 m, about 470 pixels. That is why the height is part of the rule. The times and the tour were taken before that addition. It changes nothing for a camera below 8 m or nearer than 150 m.

## Tests and limits

On `dbc8c9e9`: `npm test` 1,392 tests, 1,385 passed, 0 failed, 7 skipped.

Nearer than 150 m the drops still move when the fountain is in the direction of view behind a house, for example on Mercaderes. Phones and battery were not measured.
