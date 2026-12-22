# GEN_42 semantic character actions

2026-12-21 • Iris • base `6838d41`

A resident can now walk, turn and greet from a data file that names an actor, an action, a style and an anchor. The feature is opt-in and nothing in the game uses it yet.

## Changed paths

- `src/generative/motion/actions/resolve.ts` checks a motion document and turns it into frozen requests. Pure data.
- `src/generative/motion/actions/library.ts` leases the GEN_41 clip library through GEN_05.
- `src/generative/motion/actions/resident.ts` plays requests over a GEN_07 resident. `clip.d.ts` types the shared decoder.
- `content/fixtures/gen42/motion.json` holds two styles, `reserved` and `warm`, and three requests for the keeper.
- `tests/gen_42.test.mjs` and this folder.

No existing file changed.

## How it behaves

- **Choice.** Each request has its own GEN_04 stream, `motion.<request ID>`. The stream picks the clip, tempo and gain in that order. The resident's body, face and idle seeds are untouched.
- **Walk.** The clip advances only by the metres navigation reports. It never moves the actor. Without travel the resident stands.
- **Turn.** The resident keeps its own heading and steps. The clip adds the arms and is mirrored for right turns. A first version used the clip's legs. The resident's turning pauses for its own steps, so a foot hung in the air for about 0.4 s and planted feet slipped 71 mm. That version was dropped.
- **Greet.** Feet and pelvis stay as they were. The chest takes the bow's lean. The bow's hand reaches the chest in full in every style, because a partial arm left it hovering.
- **Cues.** The adapter never reads dialogue. `play` returns a handle whose `stop` fits the existing `DialogueHost.gesture` hook, so GEN_36 stays the owner. The resident's own gesture ends a clip greeting, and a clip will not start over one.
- **Markers.** They reach one callback with no attempt or event type. The pilot objective refused every one.
- **Missing motion.** A file that is absent, damaged or lacks the clip gives a reason and the resident's own motion. A walk without its clip stands, and `walks()` tells navigation so. A wrong rig, version, action, style or anchor rejects the preparation and keeps the live scene.

## Results

Measured on the keeper at 60 Hz, with walking at 1.3 m/s. Both styles gave the same contact figures.

| Motion | Deepest sole | Slip of a planted foot | Largest joint turn in one frame |
|---|---|---|---|
| Walk clip | 4.5 mm | 21.6 mm | 9.2° |
| Turn, left / right | 8.7 / 7.9 mm | 0 / 0 mm | 3.2° / 3.1° |
| Resident's own turn | 8.7 mm | 0 mm | 3.2° |
| Wave clip, reserved / warm | 6.7 mm | 0 mm | 2.6° / 4.5° |
| Resident's own wave | 6.3 mm | 0 mm | 6.7° |

A walking update takes about 11 µs of CPU in Node, including the resident's own pose. The production bundle is byte-identical to the one built from `main`.

## Commands

    node --test tests/gen_42.test.mjs
    node tasks/evidence/GEN_42/study.mjs tasks/evidence/GEN_42
    npm test
    npx vite build, on this branch and on main, then diff -r

The 16 focused tests pass. `npm test` did not finish in one run. A second full suite shared the machine, and `riding.integration.test.mjs` hung in its browser, so I stopped the run. By then 558 tests had passed. Two browser tests had failed: a debug menu timeout and a walking distance check in `gen_34.test.mjs`. Every file that had failed or had not reported was then run again apart from the rest, and all pass: debug 12, gen_34 4, riding 3, traversal 16, startup budget 2, shell 1, sunrise 1, and 168 without a browser.

## Views

- `motion.png` is an animated PNG. Open it in a browser. Columns: the resident's own motion, reserved, warm. Rows: greet, turn, walk. In the first column the walk row stands, because this resident has no walk today.
- `stills.png` shows the same nine through time, one per row.
- `bow.png` shows the bow, reserved above warm, from the front and the side. The fixture's seed picks the wave for both styles.

The figures are the keeper's real mesh and skeleton with flat colours, drawn in software. No lighting or textures are shown.

## Limits

- The visual critique is pending the owner.
- The styles differ clearly in the greeting and only slightly in the walk and turn.
- The walk slips up to 21.6 mm while a foot is planted. GEN_43 corrects contact. `Playback.contact` gives it the planted feet and blend weight.
- `createResident` cannot travel. The test host supplies the distance, and no resident walks across the plaza yet.
- Stopping a request cannot stop the resident's own gesture, which finishes by itself. GEN_36 needs that for its cancellation rule.
- An unavailable library is retried only after every scene using it is released. Browsers allow the digest check only on HTTPS or localhost. Elsewhere residents keep their own motion.
- Not measured: a browser, a GPU, a phone, or many residents at once.

## Next consumers

GEN_43 uses `Playback.contact`. GEN_44 adds a `sit` action to `ACTIONS`. GEN_47 adds styles. The first card to connect this to a scene must serve the clip files and call `prepareMotion` in its GEN_05 preparation.
