# ENG_09 • An animation graph beside the game's own motions

25 December 2026. Measured on `9d411d0`. No game code was changed.

**Verdict: hold.** The graph works, but it does nothing that a much smaller piece does not do as well. Nothing of it is in `src`. The trial stays here as scripts.

- **Standing, walking, running, aiming and sitting gain nothing.** The game already lays the aim over the walk, puts hands and feet in place last, and can stop a sitting at any moment. The graph's figures there are the same or no better.
- **The gain is all in the seams**, where one motion is cut off by another. There the game jumps in two places (below). A helper of 51 lines, `carry.mjs`, removes both jumps. The graph uses the same helper inside, and adds 58 lines and a data format on top.
- **Who should pick it up:** [SZ_20](../../todo/SZ_20_PLAY_TOURIST_TAKEDOWN.md) for `carry.mjs`, because a tackle, a fall and getting up cut into running. Look at the graph again when [SZ_04](../../todo/SZ_04_BUILD_THE_STREET_ENCOUNTERS.md) is split up: the three fights of M03 are the first place where one person needs many motions that cut into each other.

## Two jumps in the game today

1. **Getting on a bicycle.** The player's place is eased, the way they face is not. Whoever looks at the bicycle turns 90° in one frame. Checked in the running game too, in Chrome with WebGPU (`live.json`).
2. **The rifle of M01.** When it is given and when it is taken away, the arms jump 0.40 m in one frame. Seen in the numbers only. I did not check whether something covers it on the screen.

![Getting on, frame by frame](mount.svg)

*From behind the bicycle, frames after the key. Above as it is now, below with the seam eased. Left limbs blue, right limbs orange.*

Easing only the turn also works, but it must turn about the body. The rider's root sits at the bicycle, 0.7 m away. My first try turned about that point and swung the player round by 1.06 m in one frame.

## What was tried

`graph.mjs` takes plain data: states, moves with a blending time, layers for the upper body and final steps for hands and feet. It knows nothing of Three.js. `PLAYER` in `player.mjs` and `SIT` in `sit.mjs` are the two graphs. Every motion comes from the game's own code. Only the blow is invented, to have something that cuts in.

All ways ran the same script at 60 frames a second in Node. "Eased" is the game with `carry.mjs` alone.

### The player

Farthest a hand, foot, head or hip moves in one frame, in mm, and largest turn of a joint in one frame:

| | Now | Eased | Graph |
|---|---|---|---|
| Stand | 0.6 • 0.2° | the same | the same |
| Walk, run, stop | 261 • 28.5° | the same | the same |
| Get on, looking along the bicycle | 160 • 35° | 160 • 35° | 160 • 35° |
| Get on, looking at the bicycle | **334 • 90°** | 160 • 35° | 160 • 35° |
| Get off, then stand | 160 • 35° | 160 • 35° | 160 • 35° |
| Getting on cut short | **1,359 • 87°** | 160 • 14° | 192 • 14° |
| Rifle given, taken away | **404 • 82°** | 45 • 9° | 55 • 10° |
| Aim, walk aiming, lower | 147 • 41° | 147 • 41° | 147 • 41° |
| Struck while running with the rifle | 411 • 81° | 148 • 22° | 148 • 22° |

- **Getting on cut short** happens today only when the player is moved elsewhere, so nobody sees that jump. The game has no blow either: that row plays the invented one with no seam.
- **The first two rows** are fast movements and not jumps. "The same" means equal to 0.1 mm at the end of the run.
- **Weapon while aiming:** both hands within 0.1 mm of the rifle, barrel within 0.2° of the mark, in all three ways. That comes from the rifle's own code. A shot kicks the barrel up by 3.4° in all three.
- **Root height:** largest step of the hips in one frame 42 mm getting on and 29 mm running, equal in all three.
- **Feet:** the standing foot slides 10 mm in the aimed walk, in all three. While getting on, the feet glide about 1.1 m in all, now and with the seam eased. No blending cures that. It would take real steps up to the bicycle.
- **Reduced motion:** nearly the same figures in every row (`try.json`). Raising the rifle then happens in one frame, 617 mm, on purpose (SZ_23), and in all three.

### Sitting on the plaza bench

One resident of 1.65 m, the game's sitting beside the same clip run by the graph:

| Worst of seven runs | Now | Graph |
|---|---|---|
| Hips in one frame | 8.6 mm | 8.6 mm |
| Hand in one frame | 11.0 mm | 13.8 mm |
| Joint turn in one frame | 9.2° | 6.0° |
| Slip of a planted foot | 2.1 mm | 2.1 mm |
| Sole off the ground | 3.9 mm | 3.9 mm |
| Clothes into the seat | 5.6 mm | 5.6 mm |

The runs: sit and rise, rise after 0.2, 0.5, 1, 1.5 and 2.2 s, and change one's mind twice. Only the graph can sit down again while rising; the game stands up first. No card asks for that. The graph replaces none of the hard parts: choosing the seat, turning, measuring the clothes, finding the hands' place. It took the last two from the game's run.

### Time and memory

Microseconds for one person and frame, Node, Apple Mac. Five rounds in changing order, 200 averages of 200 frames each, so one slow frame would not show:

| | Now | Eased | Graph |
|---|---|---|---|
| Stand, median / p95 | 9.8 / 10.3 | 11.0 / 12.1 | 11.5 / 12.3 |
| Walk with the rifle raised, median / p95 | 17.3 / 18.1 | 19.6 / 20.2 | 20.4 / 21.2 |
| Memory for one person | none | 3.1 kB | 5.6 kB |
| Code, gzip | none | 0.6 kB | 1.3 kB |

Too little to decide anything. The eased way costs its 1 to 2 µs also when nothing fades, because it keeps the last pose.

## What the next one should know

- **Give each motion its own bones back.** Some motions leave a joint as they found it. If they find the blend, the error feeds on itself. My first version tipped the player over that way.
- **Hands and feet come last, and go on until the fade ends.** When they stopped with the state, the feet of the sitter slid 246 mm.
- **A fade does not keep the speed** of the motion that was cut off. That did not show in the figures, but a tackle from a full sprint should be looked at.

## Limits

- Node, one fast computer. Phones were not measured.
- The figures say that nothing jumps, not that it looks good. In the picture the eased legs cross in frame 10. Nobody has judged it in the game.
- 60 frames a second only. One bicycle, one bench, one body size. Hair and cords were left out.
- Mission needs were read from the design plan and the cards. They name the actions but no list of motions yet.

## Tests

`npm test`: 1,418 of 1,425 pass, 7 are skipped, none fails. The type check passes. There is no `tests/eng_09.test.mjs`, because nothing was adopted.

## Repeat it

```sh
node tasks/evidence/ENG_09/try.mjs OUT      # try.json, the player
node tasks/evidence/ENG_09/sit.mjs OUT      # sit.json, the bench
node tasks/evidence/ENG_09/strip.mjs OUT    # mount.svg
node tasks/evidence/ENG_09/cost.mjs OUT     # cost.json, run it alone
node --expose-gc tasks/evidence/ENG_09/memory.mjs carry
node tasks/evidence/ENG_09/live.mjs OUT     # the running game, in Chrome
```
