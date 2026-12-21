# GEN_40: Evaluate motion generation sources

**Date:** 2026-12-21. **Owner:** Iris. **Base:** main with the GEN_40 claim, after ART_33 (`09e0b65`).

## Decision

**GEN_41 should start from the hand-keyed clips.** Recorded CMU motion is allowed as a second source, once feet are locked. No generator is approved today.

| Source | Verdict | Reason |
|---|---|---|
| Hand-keyed control | Permitted | Original work. Fixture included |
| CMU motion capture | Permitted | May go in sold products. Recordings may not be resold directly |
| 100STYLE | Permitted, not measured | CC BY 4.0. Walks, idles and turns only |
| NVIDIA Kimodo SOMA-RP v1.2 | Held for the owner | Good terms: commercial, worldwide, no claim on outputs. Running it means accepting the NVIDIA licence and Meta's gated Llama 3 licence |
| BONES-SEED | Held | Companies under 1,000,000 USD a year only, with a personal access form |
| HY-Motion 1.0 | Rejected | Outputs may not be used or shown in the EU, UK or South Korea |
| MoMask | Rejected | Checkpoints trained on AMASS, which bans commercial use |
| Kimodo SMPL-X, Bandai Namco, LAFAN1 | Rejected | Research or non-commercial terms |

[sources.json](../../../tools/generative/motionResearch/sources.json) covers code, weights, datasets, performers, outputs, territory, redistribution, commercial use, notices, revisions, links and open questions for each. It is an AI agent's reading of the published terms, not legal advice.

## Comparison

Both measured sources follow one [brief](../../../tools/generative/motionResearch/brief.json), on the shipped resident at 1.65 m and 30 frames per second.

| Clip | Source | Length | Foot slip | Sole below floor | Frames outside joint limits |
|---|---|---|---|---|---|
| Wave | Hand-keyed | 3.2 s | 0 mm | 0 mm | 0 |
| Wave | CMU 143_25 | 4.7 s | 83 mm | 33 mm | 9 |
| Turn 90° | Hand-keyed | 2.2 s | 4 mm | 0 mm | 0 |
| Turn 90° | CMU 69_16 | 2.1 s | 203 mm | 22 mm | 7 |
| Sit | Hand-keyed | 3.4 s | 0 mm | 0 mm | 0 |
| Sit | CMU 143_18 | 1.9 s | 58 mm | 29 mm | 38 |

- The hand-keyed feet are solved onto fixed targets, so low slip is expected by design.
- The CMU rows are raw imports with no foot lock. Part of the slip comes from the recording and part from moving it onto another body.
- The CMU wave uses the left hand first and then both hands, so it does not fully match the brief.
- Take 141_16, "Wave Hello", was tried first and dropped. Its skeleton has hips about 1.6 times as wide as subject 143's, and the feet tilt and sink.

**Time and hardware:** Apple M4 Max. Importing one CMU take ran in under 30 ms. No generator ran, so there are no seeds or inference times. Cleaning a CMU take was not attempted, and no human animator was timed.

**Published claims, not measured here:** HY-Motion needs 24–26 GB of video memory. Kimodo needs about 17 GB, or under 3 GB with its text encoder on the CPU, and its card warns of foot skating. Kimodo lists Linux and Windows, not macOS.

## Visual critique

[motions.png](motions.png) has six rows: hand-keyed wave, CMU wave, hand-keyed turn, CMU turn, hand-keyed sit, CMU sit. Drawn offline and flat-shaded.

Notes by Iris, an AI agent:

- **CMU** has better weight shift and a more convincing forward lean when sitting. Its heads look down, and its seated hands end beside the thighs.
- **Hand-keyed** is clean and on brief, but its timing is simpler. In the turn the pelvis stays rather upright.

**Human critique.** On 2026-12-21 the owner judged the poses in this sheet natural enough to build on, and later wrote "All good from me so far with this". Codex reviewed the card, agreed to start from the hand-keyed clips, and noted that CMU has the more convincing weight transfer, particularly when sitting. Still frames cannot show timing, so motion has not been judged yet.

## Fixture

`tools/generative/motionResearch/handkeyed.json` holds the wave, turn and sit with provenance. Poses follow rig map v1, and navigation's yaw is stored apart from them. It can be redistributed with the project.

No CMU file is in the repository. Prompts, model weights and inference stay out of game packs.

## Limits

- No generator was downloaded or run, so motion quality was compared for two sources only.
- The CMU site timed out. Its terms and takes came from the Internet Archive. File hashes are in `sources.json`.
- 100STYLE downloads from Zenodo timed out.
- One stature was measured. Seated hand contact on clothing was not measured here.
- `npm test` was not run, because no game file changed.

## Correction after review

Codex found that the AMC reader accepted malformed root rotations, which became invalid joint values. That was reproduced, along with related gaps: missing or repeated bones, skipped frames, and damaged ASF skeletons. The reader now refuses 33 kinds of damaged recording, naming the frame and bone. The CMU results and drawing are byte-identical after the fix, because the takes used were not damaged.

## Commands

```sh
node tools/generative/motionResearch/handkey.mjs --check
node tools/generative/motionResearch/check.mjs
node tools/generative/motionResearch/compare.mjs OUT CMU_DIR
```

`CMU_DIR` holds `69.asf`, `69_16.amc`, `143.asf`, `143_18.amc` and `143_25.amc`. Without it, only the hand-keyed clips are measured.

## Changed paths

`tools/generative/motionResearch/`, `tasks/evidence/GEN_40/`.

## Next consumer

GEN_41: compile `handkeyed.json` first, then add BVH or AMC import with foot contacts. The owner decides whether to try Kimodo.
