# GEN_41 shared motion clips

2026-12-21 • Iris • base `b425224`

Five clips now compile into one local library of 11,650 bytes, plus an 8,653-byte manifest: wave, bow, quarter turn, walk and sit. One decoder plays them on the short, reference and tall bodies. The game does not use them yet.

## Inputs

Rig map v1 and the resident bodies from GEN_39, the hand-keyed wave, turn and sit from GEN_40, and two sources made here. `walk.json` keeps the residents' own legs and trunk at a steady pace and replaces the arms. `bow.bvh` comes from a separate Python script with its own skeleton, rest pose, units, facing and frame rate. All motion is original to the project. No captured or generated motion is included.

## Changed paths

`tools/generative/clips/`, `content/fixtures/gen41/`, `tests/gen_41.test.mjs` and this folder.

## Results

Tolerances were written to `tolerances.json` before the first build and were not changed. Each figure is the worst across the clip and all three bodies, except angles, which are independent of body. Full figures are in `results.json`.

| Clip | Angle, 0.5° | Endpoint, 3 mm | Added contact drift, 3 mm | Bytes | Share of raw, 0.35 |
|---|---|---|---|---|---|
| Bow | 0.15° | 1.3 mm | 1.2 mm | 1,582 | 0.12 |
| Wave | 0.15° | 1.4 mm | 0.7 mm | 2,086 | 0.10 |
| Turn | 0.15° | 2.0 mm | 0.4 mm | 2,822 | 0.19 |
| Walk | 0.14° | 0.9 mm | 0.1 mm | 2,108 | 0.33 |
| Sit | 0.15° | 1.3 mm | 1.2 mm | 3,052 | 0.13 |

Markers keep their exact times. The walk closes with no measurable gap. Decoding all five clips took about 0.1 ms in Node on this Mac. No decoded pose breaks a joint limit.

Raw means 32-bit floats for every frame.

## Found while building

- The walk first packed to 0.43 of raw and failed its limit. Frame numbers were replaced by a bitmask. The limit stayed.
- Contacts first counted a sole within 8 mm of the floor, which included feet still landing and showed 65 to 82 mm of slip in the walk. The threshold is now 2 mm.
- The walk's planted feet move 2% slower than the gait's nominal speed. The clip states the distance its feet cover, so fore-and-aft slide is under 1 mm on the reference body.
- The first bow held its hand in front of the chest. The source was corrected so that the palm meets it. This was judged by eye, not measured.

## Commands

    node tools/generative/clips/compile.mjs --check
    node tools/generative/clips/study.mjs tasks/evidence/GEN_41
    node --test tests/gen_41.test.mjs tests/gen_39.test.mjs
    node tools/generative/motionResearch/check.mjs
    npx tsc --noEmit -p .

All pass: 18 of 18 tests, nine of them new. They cover two clean builds, 11 kinds of damaged BVH, missing rights, damaged sources and libraries, and a refused or interrupted publish that leaves the previous library usable.

## Views

- `motion.png` is an animated PNG. Open it in a browser. From left: today's walk, the new walk, wave, bow, turn, sit.
- `walk.png` shows today's walk above the new one on the short, reference and tall bodies.
- `clips.png` shows the other four clips through time.

**The owner's critique of the motion is still needed.**

## Limits

- The walking feet still slide sideways by about 10 mm on the reference body as the pelvis sways. That is in the shipped gait and was kept.
- In the seated clip the far hand sits slightly above the knee. The game's own hand placement from ART_33 is not part of a clip.
- The turn slips 3.6 mm on the short body and 6.9 mm on the tall one before packing.
- The BVH reader has only been run on the bow. No third-party BVH or captured take was compiled.
- Decode time is from Node, not a browser or phone. Frame rate and memory in the game were not measured.
- The full `npm test` was not run, because no game file changed.

## Next consumer

GEN_42 can load `clip.mjs` and the library, after SL_01. GEN_48 can import Kimodo's BVH output through `bvh.mjs`.
