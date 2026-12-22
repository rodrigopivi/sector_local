# GEN_48 Kimodo motion trial

2026-12-21 • Iris • base `1833d94`

Kimodo runs on the owner's Mac and makes usable motion from text. **Recommendation: use it for walking and sitting, keep the hand-keyed wave, and let the owner choose the turn.** No generated clip is in the game or the repository. The owner's critique is still needed.

## Inputs

`pins.json` lists revisions and SHA-256 hashes. `prompts.json` holds the four prompts, written before any prompted motion was generated. Four seeds of each gave 16 takes. Every take was kept and measured.

Kimodo ran in Python 3.12 on the CPU of an Apple M4 Max with 48 GB of memory. The GPU path failed because Apple's Metal backend lacks 64-bit floats.

| Step | Time | Peak memory |
|---|---|---|
| Load the Llama encoder and encode four prompts | 22 s | 15.3 GB |
| Generate 16 seconds of motion for one seed, alone | 85 s | 2.7 GB |
| The same for four seeds at once, 3 threads each | 223 s | 2.7 GB each |
| Clean one take | under 0.1 s | not measured |

The single run used a blank prompt. The scratch folder takes 18 GB.

## Results

GEN_40 measured raw foot travel, so the raw takes are repeated here with its method. That method also counts a foot swinging close to the floor, which makes the walk's figure meaningless.

| Take | Foot slip | Sole below floor | Frames outside joint limits | Hand-keyed slip | CMU slip |
|---|---|---|---|---|---|
| Wave 3 | 25 mm | 2 mm | 0 | 0 mm | 83 mm |
| Turn 3 | 81 mm | 2 mm | 0 | 4 mm | 203 mm |
| Sit 2 | 52 mm | 5 mm | 0 | 0 mm | 58 mm |
| Walk 3 | 2,103 mm | 17 mm | 0 | none | none |

`finish.mjs` then holds each standing foot in place, solves the legs, and closes one stride of the walk. It moved a foot by 29 mm at most. All four clips compile through GEN_41 with no joint outside its limits on the short, reference and tall bodies.

This is the farthest a standing foot strays within one stance, after compression, on the reference body. Both columns use the same method.

| Clip | Kimodo | Approved clip | Kimodo bytes | Approved bytes |
|---|---|---|---|---|
| Wave | 2.6 mm | 0.7 mm | 6,176 | 2,086 |
| Turn | 1.7 mm | 3.0 mm | 4,974 | 2,822 |
| Sit | 2.5 mm | 1.0 mm | 5,024 | 3,052 |
| Walk | 0.2 mm | 4.2 mm | 2,970 | 2,108 |

The walk covers 1.54 m in 1.17 s, or 1.32 m/s.

Of the 16 takes, turn 1 and sit 1 break joint limits. All four turns end between 95° and 101°, against 90° asked. All four waves bring the hand in front of the face, partly because the resident rig has no wrist to receive the source's wrist motion.

## Iris's view, from still frames

- **Walk:** clearly better. The heel lands first, the toe pushes off and the arms stay loose.
- **Sit:** better. The body leans to balance and the hands end in the lap.
- **Turn:** close. Weight shifts more naturally, and the feet start wider apart.
- **Wave:** worse. The hand covers the face.

## Views

- `compare.png` is an animated PNG. Open it in a browser. Top row: approved clips. Bottom row: Kimodo. From left: wave, turn, sit, walk.
- `compare-still.png` alternates the approved clip and Kimodo, in the same order.
- `takes.json` and `finished.json` hold the figures, including the 16 takes run through NVIDIA's cleanup.

## Rights

- The owner accepted the NVIDIA Open Model License on 2026-12-21, and Meta granted the owner access to Llama 3 the same day. NVIDIA claims no ownership of outputs.
- Iris read NVIDIA's Trustworthy AI terms. They ban illegal surveillance, illegal biometric collection, harassment and deception. This use does none of these.
- Meta asks products that use Llama 3 to show "Built with Meta Llama 3". It is unclear whether that covers motion made offline with its encoder. Showing the credit would be the cautious choice. This is a reading of the licence, not legal advice.

## Commands

    python generate.py encode MODELS KIMODO TAKES
    python generate.py motion MODELS KIMODO TAKES SEED
    node tools/generative/kimodo/import.mjs TAKES OUT
    node tools/generative/kimodo/finish.mjs TAKES OUT wave-3 turn-3 sit-2 walk-3
    node tools/generative/kimodo/check.mjs

Scope, board and `check.mjs` pass. `npm test` was not run because no game file changed.

## Limits

- One walking stride is looped, so its small quirks repeat.
- The resident has no toe or wrist joint. The foot stays rigid at push-off.
- GEN_41 finds contacts by height alone. It lists one false contact where the walk's left foot swings low. Fix that before publishing this walk.
- Takes were chosen from stills and measurements. Repeating a seed was not checked for identical output.
- NVIDIA's cleanup lowered the raw slip of the waves and sits. After `finish.mjs` it made little difference.

## Next consumer

If the owner approves, a new card adds the chosen clips to the GEN_41 library with their notices. GEN_42 then plays them.
