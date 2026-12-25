# CORE_45 • People look only at those near them

25 December 2026. Before: `a155cd4`. Laptop only (Apple M4 Max, on its charger), Chrome 159 headless, 1440 × 900 at 2, high quality.

**Conclusion: adopt, but not as the card describes it.** Everybody still moves in every frame. What went away is the search: each of the 271 people looked at all the others, several times in every frame. Now each looks only at those within 5 m. All places stay the same, to the last digit, and the people's part of a frame is well below the budget of 2.5 ms.

## What changed

Only `src/pedestrians.ts`:

- **Neighbours:** once per step a list is made of who is near whom, in the order of the crowd. Nobody looks farther than 2.2 m, so 5 m leaves room for everything that moves within the step.
- **Seats:** the check of who sits where goes through the few people at or near a seat, not through everybody for every seat.
- **Pushchairs** more than 3 m away are left out before the exact distance is measured.

There is no switch, and the old search is gone.

## Same places

`same.mjs` runs the crowd before and now with the same input and compares 28 numbers of every person after every step, exactly. It also compares crossings and who holds a seat. **416 million values are the same.**

The five runs, each of five simulated minutes, have different seeds and frame times: a player who circles close round one person after another, four and eight visitors who jump about in the crowd, uneven frames up to 0.1 s, nobody near, and the tour. In them people talk, sit on benches, wait at kerbs and crossings, are held up, are sent away and come back.

So nobody can jump, slide or stand inside something who did not do so before, also on the bicycle. For the same reason there are no pictures of people coming into range: the drawing code did not change, and it gets the same numbers.

## Frames

WebGPU, five rounds in changing order, 6 s per scene. Milliseconds of the main thread per frame, the middle of the rounds; "worst" is the worst frame of all.

| | | Median | p95 | p99 | Worst | People |
|---|---|---|---|---|---|---|
| Standing, plaza | before | 5.7 | 7.5 | 7.9 | 9.2 | 3.3 |
|  | now | 3.7 | 5.8 | 6.2 | 6.6 | 1.2 |
|  | *rare, not kept* | 3.2 | 5.3 | 5.7 | 6.4 | 0.6 |
| Walking, plaza | before | 7.7 | 8.3 | 11.7 | 14.8 | 2.9 |
|  | now | 6.1 | 6.6 | 10.4 | 11.3 | 1 |
|  | *rare, not kept* | 5.7 | 6.3 | 10 | 12.5 | 0.6 |
| Standing, Jerusalén | before | 5.4 | 6.4 | 6.9 | 8.1 | 3.4 |
|  | now | 3.4 | 4.4 | 4.9 | 5.9 | 1.2 |
|  | *rare, not kept* | 2.9 | 4 | 4.4 | 5 | 0.6 |
| Walking, Jerusalén | before | 6.3 | 6.7 | 7.5 | 11 | 3.3 |
|  | now | 4.4 | 4.9 | 5.4 | 10.2 | 1.2 |
|  | *rare, not kept* | 3.8 | 4.2 | 4.8 | 10.7 | 0.6 |
| Riding, plaza | before | 7.5 | 8.3 | 12.4 | 23.3 | 3 |
|  | now | 5.8 | 6.2 | 10.7 | 22.2 | 1.1 |
|  | *rare, not kept* | 5.4 | 5.8 | 10.4 | 22 | 0.6 |

WebGL 2, two rounds; each cell gives both medians.

| | Whole frame, before | now | People, before | now |
|---|---|---|---|---|
| Standing, plaza | 5.8 and 5.8 | 3.8 and 3.7 | 3.5 and 3.4 | 1.3 and 1.2 |
| Walking, plaza | 7.5 and 7.5 | 6.1 and 5.9 | 2.9 and 2.8 | 1 and 1 |
| Standing, Jerusalén | 5.5 and 5.6 | 3.5 and 3.4 | 3.5 and 3.5 | 1.2 and 1.2 |
| Walking, Jerusalén | 6.3 and 6.4 | 4.4 and 4.5 | 3.4 and 3.3 | 1.2 and 1.1 |
| Riding, plaza | 7.3 and 7.2 | 5.8 and 5.7 | 2.9 and 2.8 | 1 and 1 |

- Every round agrees in every scene. No run was disturbed by other work.
- Riding on WebGL 2 has one frame of about 173 ms in both versions. It is not part of this card.

**The lap** of CORE_39 with phone settings on this laptop, WebGL 2, two pairs: no gain to see, because the game holds 30 frames a second there in both versions. The time between frames is even 0.4 to 1.1 ms longer at p95 and p99 in both pairs. I cannot explain that, and two pairs do not settle it. p95 is 37.7 and 37.9 ms between frames before, 38.3 and 38.4 now; p99 40.1 and 40.3 before, 41.0 and 41.2 now. Frames over 50 ms: 9 and 3 before, 4 and 2 now. The one long frame of 354 ms was in the first lap of all, before.

In Node, one step of the crowd alone takes 0.66 ms instead of 3.59 in the plaza, and 0.65 instead of 3.62 in Jerusalén (`cost.mjs`, medians).

## Why far people do not move less often

I tried it in a copy (`rare`): on top of the change above, people more than 140 m away took only one step in eight, spread over the frames. It is close to the most this idea can win, as the copy did not even make up for the lost time.

- It saves another 0.4 to 0.6 ms per frame on this laptop.
- It costs the identical places: meetings, kerbs and crossings would come out differently, and everybody who comes near would have to be brought back in time without being seen.

It is not worth that here. **On a slow phone** the same 0.5 ms may be 2 or 3. That is a guess. If a phone shows people as the problem, this is the next step.

## Not verified

- Phones, real screens, and riding and walking by hand.
- More than about 280 people. Making the list grows with the square of the crowd. It takes about 0.05 ms now, and with a crowd of 1,000 it would need squares like those of `src/engine/spatial/grid.ts`.

## Tests

`tests/core_45.test.mjs`, four tests: somebody far away is looked at a few times in a step and not once per person (28,137 times in 60 steps before), people far away or gone change nothing, a guest who appears in front of a walker is seen in the same step, and walkers stay at least 45 cm apart. The first fails with the old code, the third with a reach that is too short.

`npm test`: 1,393 of 1,400 pass, 7 are skipped, none fails.

## Repeat it

```sh
O=qa-output/CORE_45/old    # git archive a155cd4, as in ENG_06
node tasks/evidence/CORE_45/same.mjs $O minutes=5
node tasks/evidence/CORE_45/cost.mjs before=$O now=.
node tools/engine/profile/build.mjs qa-output/CORE_45/before $O
node tools/engine/profile/build.mjs qa-output/CORE_45/now
node tools/engine/profile/frames.mjs qa-output/CORE_45/now only=clock rounds=1 seconds=6
node tools/engine/profile/lap.mjs 2 before=qa-output/CORE_45/before now=qa-output/CORE_45/now
```

`table.mjs` puts the runs together in `frames.json`.
