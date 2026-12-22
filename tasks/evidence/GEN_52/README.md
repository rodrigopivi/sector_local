# GEN_52 evidence — he comes to the player and greets them

2026-12-22, on `021ac00`. Apple laptop, headless Chrome with Metal. No phone or headed run was measured.

## What the owner reported

A first version (`4224215`) walked up to a player who stood still. The owner found that he did not appear nearby when they moved or looked toward the place he came in, that he sometimes appeared far away, and that he waved only when they stood right in front of him.

Causes: he had five fixed places to come in. He noticed the player only within 3.4 m. He finished turning before raising his hand, which took 1.4 s for a player in front and up to 4.4 s otherwise. A walking player was 7 m away by then.

## What changed

- **Coming in.** For a player in the plaza, he comes in 8.5 to 15 m away, just outside the picture, preferably where he can walk straight up. If the player walks off before anyone has seen him, he starts again nearer, at most ten times.
- **Walking up.** He heads for a spot the player can see, also at a fountain, hedge or wall, and goes on walking while he plans again. He has 60 s for this, then gets on with his day.
- **Greeting.** He notices from 8 m, on the way to a bench too, and raises his hand while still turning. The first greeting waits until he is well inside the picture.

## Results

`arrive.mjs` plays five starts with real keys and mouse in a development server. All ten waved, on screen, and he never appeared inside the picture (`arrive.jsonl`, `views.jpg`). Seconds from page load to the wave:

| Start | WebGPU | WebGL 2 |
|---|---|---|
| Waits | 19.0 | 21.6 |
| Looks right | 16.9 | 19.5 |
| Looks back | 17.6 | 20.2 |
| Walks to the fountain at once | 18.1 | 19.2 |
| Wanders | 14.1 | 15.4 |

About 7 s of this is loading. A busy machine takes longer.

With the player 3 to 8 m away, his hand is up after 0.7 s from in front, 1.3 s from the side and 2.5 s from behind.

Frame times on the low tier (`measure-*.json`, as in GEN_51, one load each): no frame was missed, also while loading. The p95 script time before and with him was 8.5 and 8.7 ms on WebGPU, 9.4 and 9.6 ms on WebGL 2. The high tier was not measured again. An earlier draft spent 45 ms in single frames looking for a place to come in. The search now runs over several frames, and 99.9% of his updates take under 6 ms (`lives.jsonl`).

## Tests

- `tests/gen_52.test.mjs`: 8 pass. `tests/gen_51.test.mjs`: 8 pass.
- Non-browser files: 795 tests, 793 pass, 2 skipped, 0 fail.
- Browser files, one at a time: 57 tests, 57 pass.
- Type check and build pass.

## Limits

- Later greetings are at least 75 s apart, or about 12 s once the player has been more than 13 m away.
- He does not wave while seated.
- Outside the plaza, or upstairs, he does not come to the player.

## Found, not from this card

Spinning the camera in the first second of play can stop the page with "Failed to execute 'setPipeline' on 'GPURenderPassEncoder'" on WebGPU. It happened once in four starts with this resident blocked, so it is older.
