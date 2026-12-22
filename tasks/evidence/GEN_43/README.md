# GEN_43 resident foot contact

2026-12-21 • Iris • base `1afc15a`

A resident playing the GEN_42 walk now sets its shoes on the installed city ground: slopes, curbs and the Cathedral side steps. The feature is opt-in and nothing in the game uses it yet.

## Changed paths

- `src/generative/motion/contact/resident.ts` is the new solver, `createContact(actor, {ground, enabled})`.
- `src/generative/motion/actions/resident.ts`: a walk now opens at 35% of the left foot's first contact, where the feet pass each other. From standing, this cut the largest hold on a shoe from 107 mm (halfway through the contact) to 22 mm.
- `tests/gen_43.test.mjs` and this folder. `tests/gen_42.test.mjs` needed no change.

## How it behaves

- The host moves the root, updates the performer, then calls `contact.update(dt, playback.contact)`. The solver moves only the pelvis and legs. It never writes the collision root, and the upper body keeps its exact pose.
- **Planted foot.** The sole point it stands on stays still over the ground, up to 16 cm and 0.35 rad from the clip. Height follows ANIM_06's rule, sampled at this shoe's own heel, ball and toe. Across an edge or crease the shoe is let down once it rolls off the highest support.
- **Swinging foot.** It heads for the height of its predicted landing and may land up to 8 cm away to find an even tread.
- **Pelvis.** It smooths the root's snap at each riser and drops up to 16 cm so the standing leg reaches.
- **Leaving.** With no walk playing, holds decay and the resident returns to its own stance. When `enabled` turns false the correction fades over 0.25 s, then stops running. Missing samples and rises above 0.3 m count as level ground.

## Results

Headless, 60 Hz, 1.25 m/s. Each figure is the worst of the three bodies (1.50, 1.65 and 1.85 m) after the first half second, given as **raw clip / corrected / crowd gait**. The crowd gait is a copy of the `src/pedestrians.ts` formula on the same resident: the procedural control. Only the lowest 3 cm of each shoe is measured. `results.json` has every body and both Cathedral sides. Corrected during GEN_44: the sidewalk was first labelled 9%, which is the average over the route including its level ends.

| Route | Slip mm | Sink mm | Gap mm | Contact frames with a gap % | Knee speed °/s | Pelvis mm per frame |
|---|---|---|---|---|---|---|
| Level | 27 / 17 / 14 | 5 / 4 / 10 | 11 / 6 / 2 | 39 / 7 / 0 | 606 / 701 / 868 | 5 / 5 / 15 |
| 14.7% sidewalk up | 31 / 20 / 13 | 65 / 8 / 11 | 69 / 20 / 2 | 44 / 8 / 0 | 606 / 777 / 1542 | 7 / 18 / 36 |
| 14.7% sidewalk down | 36 / 22 / 16 | 49 / 9 / 12 | 59 / 6 / 2 | 43 / 14 / 0 | 606 / 1804 / 1152 | 9 / 18 / 23 |
| Curb up | 27 / 22 / 14 | 113 / 5 / 10 | 121 / 14 / 2 | 41 / 10 / 0 | 606 / 1982 / 3040 | 113 / 19 / 112 |
| Curb down | 27 / 37 / 17 | 112 / 8 / 14 | 115 / 44 / 5 | 35 / 7 / 13 | 606 / 2199 / 2966 | 114 / 28 / 110 |
| Side steps up | 27 / 21 / 17 | 132 / 10 / 42 | 125 / 25 / 2 | 38 / 9 / 0 | 606 / 2753 / 3179 | 119 / 21 / 126 |
| Side steps down | 35 / 37 / 23 | 117 / 8 / 20 | 120 / 56 / 36 | 35 / 10 / 11 | 606 / 2520 / 3122 | 118 / 31 / 126 |
| Ramp and steps up | 39 / 34 / 22 | 275 / 11 / 171 | 348 / 26 / 2 | 40 / 14 / 0 | 606 / 3850 / 3952 | 173 / 49 / 178 |
| Ramp and steps down | 41 / 75 / 16 | 275 / 30 / 20 | 174 / 96 / 19 | 37 / 13 / 11 | 606 / 2802 / 3892 | 174 / 48 / 183 |
| Steep flight up | 41 / 53 / 18 | 336 / 14 / 169 | 180 / 37 / 2 | 35 / 14 / 0 | 606 / 4048 / 4221 | 174 / 39 / 184 |
| Steep flight down | 38 / 93 / 37 | 290 / 55 / 20 | 177 / 164 / 4 | 33 / 29 / 6 | 606 / 2377 / 4387 | 173 / 42 / 183 |

On the card's routes a shoe sinks at most 10 mm and the pelvis no longer jumps at risers. The crowd gait still slips less and usually leaves smaller gaps.

| CPU per frame, Node on the author's Mac, side by side on level ground | No contact | Distant | Corrected |
|---|---|---|---|
| 1 resident | 7 µs | 7 µs | 60 µs |
| 31 residents | 185 µs | 220 µs | 2547 µs |

Correction costs about 0.05 to 0.08 ms per resident, mostly ground sampling. Use it for the few residents near the camera and keep `enabled` false for a crowd.

## Tests

`tests/gen_43.test.mjs` has 11 tests: the card's routes on the three bodies, uneven frames, stops at four moments, interruption, turning in place and on a curve, missing samples, a 0.85 m rise and drop, a distant resident, reduced motion, and the untouched upper body.

- The ten test files that open a browser: 62 pass, 0 fail.
- The 89 other test files: 698 pass, 2 skipped, 0 fail.
- `npm run build` passes. The production bundle is byte-identical to the one built from the base.

```
node --test tests/gen_43.test.mjs
node tasks/evidence/GEN_43/study.mjs OUT
```

## Views

Raw clip, corrected and crowd gait, at the same frames: `steps-up.png`, `steps-down.png` and `slope.png` (rows), and `motion.png` (animated, columns). They come from a software renderer, not the game. **The owner's visual critique is open.**

## Limits

- **Steep flights.** The walk clip's stride is fixed and does not fit 0.39 m treads, so shoes land across edges. Going down, a shoe can hang up to 164 mm, sink 55 mm and slip 93 mm. Do not route a clip walk there. Use the crowd gait or author a stair clip.
- **Steps down.** On the side steps a planted shoe can still hang 56 mm for a moment, and 44 mm at a curb.
- **Knees.** They move quickly when a foot leaves for a higher or lower step, still slower than the crowd gait on steps. On the sidewalk going down they are faster than the crowd's.
- **Wet ground.** The city's ground has no wet state. Rain changes only how it looks, so dry and wet contact are the same by construction. No wet walk was measured separately.
- Nothing was measured in a browser or on a device.

## Next consumer

GEN_44 can reuse the leg solve for seat approaches. QA_31 reviews the motion as a whole.
