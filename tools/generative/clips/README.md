# Shared motion clips

`compile.mjs` turns the motion listed in `content/fixtures/gen41/catalog.json` into one small library that every resident body can play. It runs offline and never touches the game.

    node tools/generative/clips/compile.mjs            build the committed library
    node tools/generative/clips/compile.mjs --check    fail if it is stale
    node tools/generative/clips/walk.mjs [--check]     rebuild the keyed walk source
    node tools/generative/clips/study.mjs OUT          measure and draw every clip

## Library

`library.json` names one pack, `clips-<hash>.bin`. Each clip records its digest, sample rate, frame count, loop flag, root policy, contact intervals and markers. All times are seconds from the start of the clip.

`rights-<hash>.json` has the pack's hash in its name and records every clip's author, method, source, licence and source digest. It is for the repository only. A browser never needs it, and `library.json` does not mention it.

- **Root policy.** Navigation always owns position and heading. `fixed` clips stay in place. `yaw` clips carry a heading track in radians. `distance` clips loop and state the metres travelled per cycle on the reference body. For another body, multiply by its leg reach over the reference reach.
- **Loops.** The last frame repeats the first. `sample` wraps a loop and holds the ends of any other clip.
- **Contacts.** A sole within 2 mm of the floor and slower than 0.3 m/s over the ground, for at least three frames.
- **Markers.** Ordered names and times. `markersBetween` returns those passed in a step, and fires a loop's seam once.
- **Tracks.** One bit per frame, set where a key is kept, padded to 16 bits, then the keys. A rotation takes 6 bytes: its three smallest parts in 15 bits each. Hips take 6 bytes and yaw takes 2. Values are little-endian. Keys are kept at every contact boundary for the hips and legs.

`clip.mjs` holds the checks, decoder and sampler without Node or three.js, so the browser can use it. Call `validateLibrary` with a SHA-256 function, then `decode`, `sample`, and `retarget` for other statures.

## Sources

- `poses`: rig map v1 poses on the reference body, as written by GEN_40, `walk.mjs` and `../kimodo/adopt.mjs`. The hand-keyed walk from `walk.mjs` is kept as a control and is no longer in the library.
- `bvh`: a BVH text file. The catalog names a joint for each of 13 roles, the metres per unit, and whether the figure faces +Z or -Z. The file must be Y up, with soles flat in the rest pose and one root. Any rotation order works. Wrists, fingers and toes are not read. Sources that travel across the floor are not supported: the first frame's feet set the origin.

A source is refused if it lacks an author, method, source, licence or date, is not marked redistributable, breaks a joint limit, or exceeds 20 s, 1,200 frames or 4 MB.

## Publishing

Everything is built and decoded in memory first. The new pack and its rights record are then written under their own names, the manifest is renamed into place, and the old ones are deleted. A refusal or interruption before that rename leaves the previous library readable.
