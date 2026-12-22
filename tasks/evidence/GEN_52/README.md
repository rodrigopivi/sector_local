# GEN_52 evidence — he greets the player early

2026-12-22, on `021ac00`. Apple laptop, headless Chrome with Metal. No phone or headed run was measured.

## What changed

- `src/residents/visitor.ts`: soon after coming in, he walks to an open spot in front of the player and greets there. He tries at most three times per visit. He may now greet on the way to a bench: he gives up that seat and takes one afterwards.
- `src/cities/arequipa/visitor.ts`: picks that spot, 2.4 m ahead in the direction of the camera and 1.3 m to one side, for a player within 40 m on the same level. He comes in at the nearest entry that is out of sight.

## Results

`arrive.mjs` opens the ordinary start in a development server and sends no input (`arrive.jsonl`, `views.jpg`). Seconds from page load, one run each:

| Renderer | Comes in | In view | Begins to greet |
|---|---|---|---|
| WebGPU | 9.6 | 22.6 | 27.0 |
| WebGL 2 | 10.7 | 23.8 | 28.2 |

The wave follows a few seconds after the greeting begins. There were no page errors.

`tests/gen_52.test.mjs` covers a waiting player, one far off or upstairs, one who keeps moving, and a greeting on the way to a bench.

- Non-browser files: 791 tests, 789 pass, 2 skipped, 0 fail, including GEN_51.
- Browser files, one at a time: 57 tests, 57 pass.
- Type check and build pass.

## Limits

- Frame times were not measured again. He uses the same motion, drawing and route search as in GEN_51.
- Later greetings are still at least 75 s apart.
- A player who starts walking at once may miss the first greeting. He then greets when they pass within 3.4 m.
