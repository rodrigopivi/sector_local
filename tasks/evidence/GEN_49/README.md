# GEN_49 generated walk and sit

2026-12-21 • Iris • base `d8fdcc7`

The clip library now holds the Kimodo walk and sit that the owner approved in GEN_48. The hand-keyed wave, bow and turn stay. The game does not play clips yet. GEN_42 connects them.

## Inputs

GEN_48 takes `walk-3` and `sit-2`, cleaned by `finish.mjs` and written by `adopt.mjs` to `content/fixtures/gen41/sources/`. The raw takes stay outside the repository. `tools/generative/kimodo/pins.json` and `prompts.json` record how they were made.

## Changes

- **Contacts.** A sole now has to stand still to count, at under 0.3 m/s over the ground. The walk's low left-foot swing is no longer listed. All ten contact lists in the previous library are unchanged by the new rule.
- **Walk.** It matches the walk the owner saw to within 0.0000001 per value. It now opens on the left foot's landing.
- **Sit.** The standing feet hovered up to 3 mm because straight legs could not reach the floor. The hips now come down by at most 3 mm, and both feet are in contact throughout. The rest of the take is unchanged. The walk skips this step because it made the figure crouch.
- **Packing.** The walk first packed to 0.377 of raw, above the 0.35 limit. The limit stayed. The encoder now drops more head and arm keys in every clip, so the wave, bow and turn were packed again with slightly larger errors.
- **Credit.** `README.md` credits Kimodo and Meta Llama 3. The owner decided on 2026-12-21 that the credit belongs in the repository only, because the models run offline and are not exposed.

## Results

The GEN_41 tolerances are unchanged. Figures are the worst across the short, reference and tall bodies, except the angle.

| Clip | Angle, 0.5° | Endpoint, 3 mm | Added contact drift, 3 mm | Bytes | Share of raw, 0.35 |
|---|---|---|---|---|---|
| Bow | 0.40° | 1.8 mm | 1.6 mm | 1,360 | 0.10 |
| Wave | 0.40° | 2.0 mm | 1.0 mm | 1,792 | 0.08 |
| Turn | 0.40° | 2.6 mm | 1.4 mm | 2,432 | 0.16 |
| Walk | 0.40° | 1.8 mm | 0.1 mm | 2,766 | 0.349 |
| Sit | 0.40° | 2.1 mm | 0.3 mm | 4,178 | 0.16 |

The pack is 12,528 bytes. After packing, a standing foot strays at most 0.8 mm in the walk and 2.8 mm in the sit on the reference body. No pose breaks a joint limit.

## Commands

    node tools/generative/kimodo/adopt.mjs TAKES walk-3 sit-2 --check
    node tools/generative/clips/compile.mjs --check
    node tools/generative/clips/study.mjs tasks/evidence/GEN_49
    node --test tests/gen_41.test.mjs tests/gen_39.test.mjs
    node tools/generative/kimodo/check.mjs
    npx tsc --noEmit -p .

All pass, with 19 of 19 tests. One is new and covers the low swing.

## Views

- `motion.png` is an animated PNG. Open it in a browser. From left: today's walk, the new walk, wave, bow, turn, sit.
- `walk.png` shows today's walk above the new one on the short, reference and tall bodies.
- `clips.png` shows the other four clips through time.

## Limits

- The walk's soles sink up to 3.4 mm on the short body.
- The walk is close to its size limit. A longer stride may need a tighter format.
- The rolling foot moves its heel and toe in turn, so `results.json` reports large slip for the walk before and after packing. The stray figure above follows whichever point is standing.
- One stride repeats, and the resident has no toe or wrist joint.
- Playback in the game, on a phone or in a browser was not measured. The full `npm test` was not run, because no game file changed.

## Next consumer

GEN_42 is unblocked now that SL_01 is accepted. It can load this library through `clip.mjs`.
