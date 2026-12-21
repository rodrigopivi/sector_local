# ART_33: Relax resident hands

**Date:** 2026-12-21. **Owner:** Iris. **Base:** main with the ART_33 claim, after GEN_39 (`241130e`).

## Change

The resident skeleton ends at the forearm, so every resident kept the flat, splayed fingers of the MakeHuman rest pose. The owner found this robotic. The fingers are now loosely curled in the shipped body data.

- `tools/residents/relax_hands.py` poses the fingers offline with MakeHuman's own CC0 finger joints and weights, then writes the result into `residents.bin`.
- The curl grows toward the little finger. The fingers sit closer together, the thumb moves in, and the right hand is slightly more open than the left.
- No runtime code changed. The file is still 4,033,072 bytes, and the rig still has 14 bones.

This applies to every resident, adult and child. The player is a separate model and is unchanged.

## Results

| Check | Before | After |
|---|---|---|
| Bend between first two finger bones, index to little, left | 0–6° | 11–28° |
| Spread, index to little finger | 29° | 17–19° |
| Finger-to-finger or finger-to-palm crossings, 9 body shapes | 0 | 0 |
| Garments that moved | | 0 |

- **Only fingers changed:** 3,012 finger vertices in `mean`, `basis`, `child0` and `child1`. With those blanked, the old and new files have the same SHA-256. Joints are untouched.
- **Shape kept:** the median finger edge keeps 99.5–99.9% of its length. The 1st and 99th percentiles are 79% and 109%, at the creases.
- **Accuracy:** the shape model reproduces the posed fingers within 0.08 mm on average and 0.9 mm at worst, over 500 random bodies.
- **Crossing check works:** pushing one finger into its neighbour produces 120 crossings. The check covers the outer two bones of each finger.
- **Repeatable:** two builds are byte-identical. Running the tool on its own output is refused.
- **Found in testing:** five garments have cuffs fitted to vertices at the thumb's root, which first moved by up to 0.17 mm. Those vertices now stay fixed.

SHA-256 before `2d150d8e1ab0680105c98101850660cec156b67710ed92f4095666077d33410c`, after `c896c142684965ee09ce403c0fc0a0d2c75f203e1f5b44c33af7d6625ffea461`.

## Visual critique

Rows are a man, a woman and a child. Each pair is before, then after. Bodies and poses come from the shipped code; the drawing is offline and flat-shaded.

- [hands.png](hands.png): left and right hand while walking, then the seated left hand.
- [walk-seated.png](walk-seated.png): full bodies, walking and seated.

Notes by Iris, an AI agent: the fan of straight fingers is gone and the hands read as resting. A first version curled about twice as far and looked like claws, so it was halved.

**A human critique is still needed.**

## Limits

- One hand shape for everyone, all the time. Hands do not open, close or grip.
- Seated hands still hover above the thighs. That is GEN_44.
- Arm swing is unchanged. That is GEN_41 and GEN_42.
- No device test. Hands on stroller handles and café tables were not inspected closely.

## Commands

`ART_14` stands for the scratch folder described in `tools/residents/bake.py`.

```sh
ART_14/venv/bin/python tools/residents/relax_hands.py ART_14/src/mh/makehuman/data ART_14/src/sys src/residents OUT
node tasks/evidence/ART_33/check.mjs BEFORE.bin src/residents/residents.bin
node tasks/evidence/ART_33/review.mjs BEFORE.bin src/residents/residents.bin OUT
node --test tests/art_33.test.mjs
npm test
```

`BEFORE.bin` is `src/residents/residents.bin` from `241130e`.

NPMRESULT

## Changed paths

`tools/residents/relax_hands.py`, `src/residents/residents.bin`, `src/residents/README.md`, `tests/art_33.test.mjs`, `tasks/evidence/ART_33/`.

## Next consumers

GEN_41, GEN_42 and GEN_44 inherit these hands. After any new run of `bake.py`, run `relax_hands.py` again.
