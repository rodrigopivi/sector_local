# ENG_13 Let residents avoid and choose

**Adopt.** Nobody walked through anybody or into anything today. But a few people were caught at corners for minutes, turning to and fro, and a running player pushed people along like a puck. Both are repaired with two small rules.
They cost 0.03 ms more per frame for 271 people. The limit was 0.2.

A crowd engine, free choice of destinations and less simulation far away are **not** added. The measurement does not ask for them.

![Ways people went, before and after](paths.jpg)

*Seen from above. Grey: walls and things. Dashed: the drawn path. Coloured: where people went in ten minutes. Red rings: somebody stood there for a long time.*

## What was wrong

The real crowd of the game, 271 people. Three seeds, 30 minutes in all with nobody playing, 15 with a player who walks along the paths and 15 with one who runs.

| | Nobody plays, before | after | Player walks, before | after | Player runs, before | after |
|---|---|---|---|---|---|---|
| Turned back in the middle of the way | 1,711 | 29 | 563 | 8 | 669 | 17 |
| Seconds stuck (over 10 s in one place without a reason) | 5,268 | 2 | 1,438 | 0 | 2,274 | 1 |
| Times somebody was stuck | 32 | 2 | 24 | 1 | 28 | 1 |
| Walked through somebody, or into a thing | 0 | 0 | 0 | 0 | 0 | 0 |

- **Where:** seven of 161 street paths, on Jerusalén, Morán and Chili. The side of the path came too near to a planter, a corner or a front. The person could not take the next step, their place on the path went on without them, and they turned back every four seconds. One did so 135 times in ten minutes.
- Narrow pavements, benches, crossings and the paths near the bridges showed nothing else. In the plaza a few people still turn back when a pushchair or a family is in the way.

**A player who goes straight at people** (about 100 people for each line, before and after not always the same ones):

| | Shoved over 0.5 m, before | after | Metres on average, before | after | Over 10 cm in one frame, before | after | Off the pavement, before | after |
|---|---|---|---|---|---|---|---|---|
| Walks, from the front | 11 | 1 | 0.25 | 0.01 | 19 | 1 | 19 | 0 |
| Walks, from behind | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 1 |
| Walks, from the side | 0 | 0 | 0.01 | 0 | 2 | 0 | 5 | 0 |
| Runs, from the front | 99 of 99 | 10 of 104 | 2.38 | 0.16 | 27 | 1 | 13 | 1 |
| Runs, from behind | 98 of 99 | 11 of 105 | 1.45 | 0.20 | 14 | 0 | 8 | 3 |
| Runs, from the side | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |

Some of the few that are left off the pavement are on slopes, where the path beside them has another height.

## What changed

- `src/engine/navigation/lane.ts`, 43 lines: finds which part of the width of a path is free, once, when somebody first takes it. People ease to the free side before the narrow place. It knows nothing of Arequipa.
- `src/pedestrians.ts`:
  - People see where they and the player will pass, step aside in time, at most 2.2 m/s, and come back to the path afterwards. Not into a wall and not down the kerb.
  - Somebody who is pushed along goes on from there. Before, they walked against a wall for ever.
  - Two people whom the player pushes onto each other can part again.
- Pairs, children with an adult, and pushchairs wait as before. There is seldom room for two.
- There is no switch, and nothing replaced is left.

**Same as before:** without a player, every number of the plaza crowd is the same (two seeds, three minutes). The same seed and the same player give the same crowd. Actors of missions do not use this code. The fastest turn is 201° a second and the largest step without a player 67 mm at 30 frames a second, both as before.

## Cost

One step in Node, middle of 7,200 steps, on this laptop. The player walks.

| Crowd | People | Before | After | p99 before | after |
|---|---|---|---|---|---|
| Plaza | 42 | 0.032 ms | 0.034 | 0.047 | 0.058 |
| With San Francisco | 73 | 0.085 | 0.089 | 0.193 | 0.206 |
| Whole town | 271 | 0.670 | 0.696 | 0.981 | 1.007 |

To set up the crowd takes 15.2 ms instead of 3.6, once, at the start.
**On a phone** the same code runs: about 4 % more for the crowd, and about four times its short set-up. No phone was measured.

## Why not more

- **Choice of destinations:** 141 people in Jerusalén, Morán, Grau, Chili and Bolívar walk to and fro on one pavement, because the paths there do not meet. There is nothing to choose until somebody joins those paths. That is work on the paths and needs its own card.
- **Recast or another crowd engine:** nobody collides, so it would solve nothing that is seen.
- **Less simulation far away:** CORE_45 found 0.4 to 0.6 ms to win, at the price of a different crowd. Nothing here changes that.

## What is left

- On the narrowest pavements (Jerusalén past Moral, about 1.4 m) there is no room to step aside. A player who runs along the middle still pushes people ahead. Pairs and pushchairs are still moved aside as before, at worst half a metre in one frame.
- Once, in a trial version, two people crossed through each other when their conversation ended. That is in `src/life/conversations.ts`, which this card does not touch. In the final runs it did not happen.

## Tests

Full `npm test` twice on `a842b0b`. The second run: 1,446 of 1,453 pass, 7 skipped, none fails. In the first, one failed: "ride a parked bicycle with the keyboard on WebGL 2" looks for the 0.8 s of getting on, and saw the ride already under way. Alone it passed three times out of three here and on main. I did not find it to fail on main, so the cause is not proven.

## Not measured

Phones. Whole frames in the browser: the cost above is the crowd alone. How it looks in motion to a person. The four residents of GEN_51 have their own rules and were not part of the runs.

## Again

`OLD` is an unpacked copy of `79b66b1`. All numbers are in `results.txt`.

    node --test tests/eng_13.test.mjs
    node tasks/evidence/ENG_13/measure.mjs OLD minutes=10 seeds=11,5,23 player=none
    node tasks/evidence/ENG_13/meet.mjs OLD
    node tasks/evidence/ENG_13/cost.mjs OLD .
    node tasks/evidence/ENG_13/plan.mjs OLD tasks/evidence/ENG_13/paths.jpg
