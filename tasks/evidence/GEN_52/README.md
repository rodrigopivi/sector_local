# GEN_52 evidence — he comes to the player and greets them

2026-12-22, on `021ac00` and later board commits. Apple laptop, headless Chrome with Metal. No phone or headed run was measured.

## What the owner reported

A first version (`4224215`) walked up to a player who stood still. The owner found that he did not appear nearby when they moved or looked toward the place he came in, that he sometimes appeared far away, and that he waved only when they stood right in front of him.

A second version (`8566182`) came in close by but only out of sight, about 7 s after play began. The owner found that he was missing for anyone who turned or moved early.

## What changed

- **There from the start.** He loads beside the crowd and stands at one fixed place on the path ahead of the usual start (x 3, z 23), whichever way the player looks. He no longer moves elsewhere because the player turned or walked away. Only a player more than 32 m off who has not met him makes him start again nearer, at most three times.
- **Elsewhere.** For a player who begins in another part of the plaza he comes in 8.5 to 15 m away, just outside the picture.
- **Walking up.** He heads for a spot the player can see, also at a fountain, hedge or wall. He has 60 s for this, then gets on with his day.
- **Greeting.** He notices from 8 m, on the way to a bench too, and raises his hand while still turning. The first greeting waits until he is well inside the picture.

## Results

`arrive.mjs` plays six starts with real keys and mouse in a development server (`arrive.jsonl`, `views.jpg`). In all twelve he was first at the same place, and he waved on screen. Seconds from page load:

| Start | There, WebGPU | Wave, WebGPU | There, WebGL 2 | Wave, WebGL 2 |
|---|---|---|---|---|
| Waits | 3.6 | 9.5 | 5.5 | 11.4 |
| Looks right | 3.6 | 12.6 | 5.7 | 14.8 |
| Looks back | 3.5 | 16.5 | 5.7 | 19.4 |
| Turns away, then looks back | 3.7 | 9.6 | 5.1 | 11.3 |
| Walks to the fountain at once | 3.5 | 5.4 | 5.1 | 7.0 |
| Wanders | 3.4 | 5.3 | 5.0 | 7.0 |

`startup.mjs` compares three starts with his module blocked and three with him, in a production build on the low tier (`startup.jsonl`). Play begins at the same time. The crowd is complete at 6.0 to 6.2 s without him and 6.1 to 6.3 s with him on WebGPU, 7.1 to 7.4 s in both cases on WebGL 2. In the first six seconds of play, frames over 25 ms go from 19-21 to 24-28 on WebGPU and from 39-46 to 43-47 on WebGL 2. The longest frame is the same.

`measure-*.json` and `lives.jsonl` are from the second version and were not repeated: no frame missed on the low tier, and 99.9% of his updates under 6 ms. The high tier was not measured.

## Tests

- `tests/gen_52.test.mjs`: 9 pass. `tests/gen_51.test.mjs`: 8 pass.
- Non-browser files: 810 tests, 806 pass, 4 skipped, 0 fail.
- Browser files, one at a time: 57 tests, 57 pass.
- Type check and build pass.

## Limits

- Later greetings are at least 75 s apart, or about 12 s once the player has been more than 13 m away.
- He does not wave while seated.
- Outside the plaza, or upstairs, he does not come to the player.

## Found, not from this card

On WebGPU the page can stop with "Failed to execute 'setPipeline'". `spin.mjs` turns the camera hard as play begins, with four pages open at once: 14 of 18 starts failed with him blocked and 15 of 18 with him (`spin.json`). Preparing his own pipeline in the background had made it worse (11 of 14 against 5 of 14), so he no longer does that on WebGPU. The owner also met the same error when turning rain on. CORE_26 fixes the cause.
