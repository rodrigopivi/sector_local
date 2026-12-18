# Hair and drawcords follow body motion

[Card](../../in-progress/ANIM_07_FOLLOW_BODY_MOTION.md) · [Secondary motion](../../../src/secondaryMotion.ts) · [Protagonist](../../../src/protagonist.ts) · [Tests](../../../tests/secondaryMotion.test.mjs)

## What changed

**Pivots:**
- **Hair:** the protagonist's long locks and side strands move off the rigid head batch onto a crown pivot named `Melena`. The scalp cap, fringe and stray hairs stay rigid on the head.
- **Drawcords:** each of the two hood drawcords, with its brass aglet, hangs from its own eyelet pivot (`Cordón izquierdo`, `Cordón derecho`).

**Motion:**
- Each pivot is a damped angular spring (`createSway`). Its rest angle leans against the body's acceleration and turn rate in the body frame.
- **Starting** leaves the hair behind. **Braking** throws it forward and swings the cords away from the chest. **Turning** swings both outward. **Landing** drops the hair tips and lifts the cords.
- Springs run in substeps of at most 1/240 s, so frame rate barely changes the result.
- Acceleration is smoothed over about 60 ms. A teleport, respawn or curb snap is ignored.

**Reset and reduced motion:**
- `reset()` zeroes every spring.
- `pose()` keeps reporting motion until the hair and cords settle, so on-demand rendering does not freeze them mid-swing.
- With reduced motion, the push drops to a quarter, each range narrows to about a third, and the springs damp almost critically.

**The backpack:** the card's backpack was removed in ANIM_05, so there is none to animate.

## Limits from rigid locks

The locks are rigid tubes that already rest on the hood. A swing can only rotate them, not drape them, and swinging back pushes them into the hood. The limits were therefore set by measuring hair vertices more than 4 mm inside the hood and torso surface:

| Limit | Range (rad) | Effect |
|---|---|---|
| Hair pitch | −0.10 to +0.015 | Forward swing has room. Backward trail is about 5 mm at the tips. |
| Hair roll | −0.03 to +0.07 | Asymmetric, because of the side parting. |
| Drawcords pitch | 0 to 0.6 | Never swing behind their eyelet. |
| Drawcords roll | ±0.4 | |

At every hair corner, the hair inside the hood stays within 7 % of rest (about 2,060 vertices already overlap the hood at rest). An unlimited swing (0.14, −0.12) adds more than 30 %, and the test checks that this case is caught. Strand hair or skinned locks would allow a fuller backward trail.

## Views

Each sheet is one sequence on the southern footway: every second (or third) 60 Hz frame, side-on, with stamped time and seeded randomness. "Base" is the archived `main` at 4043c57.

| Sequence | Base | Branch WebGPU | Branch WebGL 2 | Reduced motion | Touch emulation |
|---|---|---|---|---|---|
| Start (sprint from rest) | [Base](stills/base-start.webp) | [Branch](stills/branch-start.webp) | [GL](stills/branch-gl-start.webp) | [Reduced](stills/branch-reduced-start.webp) | [Touch](stills/branch-touch-start.webp) |
| Stop (release from a sprint) | [Base](stills/base-stop.webp) | [Branch](stills/branch-stop.webp) | [GL](stills/branch-gl-stop.webp) | [Reduced](stills/branch-reduced-stop.webp) | [Touch](stills/branch-touch-stop.webp) |
| Turn toward the door | [Base](stills/base-turn.webp) | [Branch](stills/branch-turn.webp) | [GL](stills/branch-gl-turn.webp) | [Reduced](stills/branch-reduced-turn.webp) | [Touch](stills/branch-touch-turn.webp) |
| Running jump and landing | [Base](stills/base-landing.webp) | [Branch](stills/branch-landing.webp) | [GL](stills/branch-gl-landing.webp) | [Reduced](stills/branch-reduced-landing.webp) | [Touch](stills/branch-touch-landing.webp) |

The per-frame angles are in [branch.json](stills/branch.json) and the sibling JSON files:

| Run | Max hair pitch | Max hair roll | Max cord pitch |
|---|---|---|---|
| WebGPU | 0.100 | 0.070 | 0.56 |
| WebGL 2 | 0.100 | 0.070 | 0.56 |
| Touch | 0.100 | 0.070 | 0.60 |

After a stop, the hair swings forward to its limit and settles within about a second. At this scale the hair moves only a few centimetres: the drawcords read clearly, while the hair reads mainly on braking and turning. Reproduce with `ROOT=<checkout> TAG=<name> node tasks/evidence/ANIM_07/capture.mjs`, adding `GL=1`, `REDUCED=1` or `TOUCH=1`.

## Checks

`tests/secondaryMotion.test.mjs` passes 6/6. It covers:
- trailing on a start, a forward swing on braking, and settling at a steady pace with no persistent oscillation;
- outward swing on turns, and the landing response;
- limits held at 15, 30, 60 and 144 fps, with the same motion agreeing within 0.03 rad across rates;
- reduced motion at no more than 30 % of the full swing, and within half of each range even on a hard sprint;
- no kick on a teleport or reset;
- the protagonist pivots, and `pose()` animating until settled;
- the hood-clipping budget at every limit, plus a past-limit swing that must fail;
- drawcords staying in front of their eyelets.

Other checks:
- **Existing character tests:** the idle, gait, turn, jump, foot-placement, follow and stair tests pass unchanged (76/76).
- **`npm test`:** passes 410/410 file by file ([log](npm-test-serial.txt)). After merging `main` with QA_20 (0008424), it passes 429/429 ([combined log](npm-test-combined.txt)).

## Cost

- **Meshes:** 19 instead of 16, with the same 60,096 triangles. That is three more draws per colour pass and shadow pass.
- **Posing:** 7.2 instead of 6.0 µs per frame in Node.
- **Entry bundle:** grows from 1,141,500 to 1,143,875 bytes (+2,375, +987 gzipped).
- **Browser:** frame time was not measured separately. The extra work is three springs and three draw calls.
- **Device:** headless only, with no physical phone.
