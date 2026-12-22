# GEN_53 evidence — four residents with the adopted motion

2026-12-22, on `0a13478`. Apple laptop, headless Chrome with Metal. No phone or headed run was measured.

## What changed

- **Three more people** (`members` in `src/cities/arequipa/visitor.ts`): a student (1.58 m, backpack, 1.24 m/s), a grandfather (1.68 m, suit and hat, 0.98 m/s) and a neighbour (1.54 m, skirt and scarf, 1.05 m/s). Each has their own seeds, so plans differ.
- **One host.** Only the man from GEN_51 walks up to the player. The others greet when the player is near.
- **Turns.** Six seconds pass between the starts of two greetings, whoever they come from.
- **Shared once:** the route map and the clip library. Everyone goes round everyone, and seats come from the one record.
- **Arrival.** The host is there from the start, as before. The others come one by one once the crowd is complete, at their own places, or out of sight if the player is within 12 m of that place.

## Two older faults found and fixed

Both were in `src/residents/visitor.ts` since GEN_51 and could have stopped the first resident too.

1. Someone creeping up to a bench could be taken over by the sitting code before their walk had ended. They then stood there for good (seed 11, after 37 s).
2. Someone who met a crowd walker face to face at 0.95 m planned a way round, but refused to start because the walker was too close (seed 7, from 46 s on). A planned way round now needs 0.7 m. The limit of 0.6 m that nobody steps across is unchanged.

`tests/gen_53.test.mjs` runs both seeds.

## Long lives

`life.mjs`, six runs of eight minutes with the full crowd, three with nobody near and three with a player walking round (`lives.jsonl`):

- Never off the ground, no jump, no shared seat.
- Closest to a crowd member who was up and about: 0.50 m. Closest to each other: 0.60 m.
- Longest standstill outside a bench: 19 s, which includes ordinary pauses of up to 13 s.
- Each person sat one to three times per run and walked 250 to 400 m.
- The shortest time between two raised hands was 8.7 s.

The scripted player ignores collision, so distances to the player are not reported. All four together take 0.09 ms per frame (median), and up to about 7 ms in one frame of a thousand, while looking for a way.

## Cost

`measure.mjs`, production builds, low tier, two loads each (`measure.jsonl`). "One" is the same code with only the first resident.

| | WebGPU, one | WebGPU, all | WebGL 2, one | WebGL 2, all |
|---|---|---|---|---|
| Play begins (s) | 2.5–2.7 | 2.5–2.6 | 3.1–3.2 | 3.0 |
| Crowd complete (s) | 6.2–6.4 | 6.1–6.2 | 6.8–6.9 | 6.7 |
| Everyone there (s) | — | 6.8–7.0 | — | 7.3 |
| Frames over 25 ms in the first 6 s | 22–23 | 25–26 | 41 | 41–44 |
| Frames over 25 ms, steady play | 0 | 0 | 0 | 0 |
| Script time per frame, median (ms) | 8.4–8.5 | 8.4–8.6 | 7.9 | 8.1–8.2 |

A first version brought them in beside the crowd. That gave 57 slow frames instead of 24 on WebGPU and delayed the crowd by 0.8 s, so they now wait. `longest` in the file includes the loading pause before play. GPU time below the 60 Hz cap is not visible here. The high tier was not timed.

More than four was not tried. The cost leaves room, but each person needs a look and an owner's critique.

## Views

`views.jpg`: student, grandfather and neighbour walking, greeting and sitting, WebGPU, high tier. WebGL 2 on the low tier looks the same. The owner's critique is pending.

## Tests

- `tests/gen_53.test.mjs`: 7 pass. `tests/gen_51.test.mjs` and `tests/gen_52.test.mjs`: 17 pass, unchanged.
- Non-browser files: 831 tests, 824 pass, 7 skipped, 0 fail.
- Browser files, one at a time: 61 tests, 61 pass.
- Type check and build pass.

## Limits

- They do not greet or talk to each other.
- A bench seat can be next to a crowd member, which looks natural, but they ignore one another.
- They live in the plaza only.
- Their choices use fixed seeds, so each visit begins with the same plans.
