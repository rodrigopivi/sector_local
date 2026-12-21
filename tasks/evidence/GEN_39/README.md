# GEN_39: Define the resident retargeting contract

**Date:** 2026-12-21. **Owner:** Iris. **Base:** `d1063a6`.

## Outcome

Rig map v1 describes the shipped 14-bone resident and, for comparison, the player. The contract is in [tools/generative/rigs/README.md](../../../tools/generative/rigs/README.md). Both shipped skeletons are unchanged, and no runtime file changed.

The two rigs already share axes and a zero pose, so rotations copy directly. Only leg lengths need solving.

## Results

Tolerances were written to `content/fixtures/gen39/tolerances.json` before any retarget was measured. Residents are the GEN_38 man at 1.50, 1.65 and 1.85 m. Worst value over the three statures:

| Check | Tolerance | Asymmetric pose | Stride, 16 frames |
|---|---|---|---|
| Round trip, rotation | 0.01° | <0.0001° | <0.0001° |
| Round trip, hips | 0.05 mm | <0.0001 mm | <0.0001 mm |
| Trunk, arm and foot orientation | 0.01° | <0.0001° | <0.0001° |
| Planted sole height | 2 mm | no level planted sole in this pose | 0.0001 mm |
| Ankle target | 2 mm | <0.0001 mm | <0.0001 mm |
| Step length against leg reach | 1% | 0.38% | <0.0001% |
| Shoulder-to-wrist reach | 2% | 0.002% | 0.026% |
| Joints outside limits | 0 | 0 | 0 |

- **How to read the ankle row:** the solver aims at that same target, so the near-zero value only shows that no leg ran out of reach.
- **Independent check:** the test poses the real `rigFor` bones with the results. Ankles, toes and wrists land within 0.02 mm, with the root moved, turned and scaled by "navigation".
- **Why the leg solve matters:** copying rotations alone misses the stride's ankle targets by 4.3–8.5 mm and fails the tolerance.
- **Shipped poses:** the crowd's own walk and bench poses stay inside the joint limits and survive the round trip between all three statures.
- **Left and right:** the authored pose reaches with the −X hand on every stature. Swapping sides is detected.
- **Rejections:** 29 damaged maps and one truncated file are refused with file and path. They cover versions, missing bones, cycles, order, scale, quaternions, limits, axes, ownership, swapped sides and a wrong zero pose.
- **Optional joints:** a neck folds into the head; hands and fingers are dropped and reported.
- **Deterministic:** two exports match each other and the committed files. Nothing is downloaded.

## Stride and arm review

Written by Iris, an AI agent. **A human critique is still needed.**

- [asymmetric.png](asymmetric.png): front and side at short, reference and tall. The pose reads the same on each.
- [stride-arms.png](stride-arms.png): one row each for the crowd's own walk, the player's stride, and that stride with relaxed arms.
  - The relaxed arms swing less, lag at the elbow and differ left to right. The improvement is modest.
  - **The hands still look stiff.** The fingers stay splayed because the mesh has no hand bones. Arm timing cannot fix this. It needs a relaxed hand shape in the body mesh, or finger joints.
  - The player's stride looks crouched on a resident. The crowd's own walk has straighter legs. GEN_41 should key resident clips from the resident walk or raise the hips.
- [stride-statures.png](stride-statures.png): relaxed stride at each stature, alternating side and front.

The relaxed arms are an authored fixture. **Residents in the game do not use them yet.**

## Limits

- One adult male shape at three statures. No children, other builds or outfits.
- Level ground only. Slopes and steps belong to GEN_43 and seats to GEN_44.
- Clothing penetration was not measured.
- Joint limits are my own authored values, checked against the shipped walk and bench poses. They are not medical ranges.
- Soles are measured on the bare foot, as the runtime does.
- Drawings are offline and flat-shaded. There was no device test.

## Commands

```sh
node tools/generative/rigs/export.mjs --check
node tools/generative/rigs/study.mjs tasks/evidence/GEN_39
node --test tests/gen_39.test.mjs
python3 tasks/check.py
```

All 9 focused tests pass in under 2 s. `npm test` was not run, because no runtime file changed. Full numbers are in [results.json](results.json).

**Review:** at the owner's request, Iris reviewed this card instead of a second person. The review found that the validator accepted swapped sides, a non-zero zero pose, sideways or upward limbs, soles above the ankle, and bind lengths that differ from neutral. All are now refused and tested. No independent review was done.

## Changed paths

`tools/generative/rigs/`, `content/fixtures/gen39/`, `tests/gen_39.test.mjs`, `tasks/evidence/GEN_39/`.

## Next consumers

- **GEN_41:** compile clips against `resident.rig.json`. Store the rig map version and id in each clip. Start arms from `stride-relaxed.pose.json`.
- **GEN_27 and GEN_46:** use the neck attachment.
- **GEN_43 and GEN_44:** correct feet and seats on top of this transfer.
- **Resident hands:** propose a card for a relaxed hand shape.
