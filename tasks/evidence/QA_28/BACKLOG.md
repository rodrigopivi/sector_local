# QA_28 · Proposed authoring backlog

These findings come from the QA_28 review at 6e27f2f. The branch was then fast-forwarded to 24a9d01, with no change under `src/`, `content/` or `tools/generative/` other than this tool. They are proposals for the coordinator: I implemented none of them.

**Severity:**
- **High:** breaks the promise of data-only authoring, or misleads players.
- **Medium:** costs authors time or silently drops their data.
- **Low:** polish.

**Paths:** "file index" means the record's position in the author's file. "Sorted index" means its position after the validator sorts records by ID.

Run all reproductions from the repository root. The browser ones need `npm run dev`. [variant.json](variant.json) is the reference author pack.

## B1 · Forward and validate dialogue gestures

**Severity:** medium. Authored cues are silently dropped. The keeper never waves or nods on a line.

**Reproduce:**
1. `node tools/generative/pilotReview.mjs offline <new.json>` reports `hostCoupling.lineGestureForwarded: false`.
2. Open `?pilot=portales` on a build carrying [variant.json](variant.json) (`pilotReview variant`). Its `line.hello` has `"gesture":"wave"` and `line.route` has `"nod"`. The keeper only plays the resident's default gesture (`none`) once, on greeting.
3. Put `"gesture":"wave"` on the player's line `line.reply`. It passes `validatePack`, `resolvePack` and `plan()` (`negatives.gestureOnPlayer: ok` in [offline.json](offline.json)).

**Affected files:**
- `src/generative/pilot.ts`: the `showDialogue` host has no `gesture`.
- `src/generative/dialogue/pilot.ts`: `host.gesture` is optional, and a missing handler is ignored.
- `src/residents/pilot.ts`: `greet()` plays only the record's own gesture; it would need a cue API.
- `src/generative/validate.ts` and `content/schema/define.mjs`: no rule ties `gesture` to a resident speaker.

**Acceptance:**
- **Playback:** a keeper line with `gesture` plays that gesture once when the line appears. Advancing, skipping, cancelling or leaving stops it, with the same interruption continuity GEN_07 tests (largest velocity change between frames < 0.03 rad).
- **Reduced motion:** applies the existing damping (wave ×0.6, nod ×0.5).
- **Validation:** a `gesture` on a line whose speaker is not a resident fails with a structured `PackError` that names the line by ID, before any actor is built.
- **Tests:** the GEN_10 or GEN_12 tests cover playback, interruption and rejection. A matched view shows the wave on one line.

## B2 · Authorable speaker labels

**Severity:** medium. Every keeper is shown as "Comerciante" and the player as "Tú", whatever the author writes. Named characters, which the campaign needs, can't be authored.

**Reproduce:** `grep -n "Comerciante" src/generative/pilot.ts` shows `label:id=>id==='player'?'Tú':'Comerciante'`. Changing the keeper in data leaves the label unchanged ([variant greeting](views/storage-pilot-portales.jpg)).

**Affected files:**
- `src/generative/pilot.ts`;
- the label source, chosen by the owner: either the casting file (`content/pilot/keeper.json` via `src/generative/adapters/resident.ts`), or the pack schema (`content/schema/define.mjs`, which needs a coordinator-approved schema version);
- `src/generative/pilotCity.ts`, for the player's label as a city binding.

**Acceptance:**
- **Source:** each resident's display name comes from data in Spanish and English. A missing translation falls back to Spanish, then to the ID, as subtitles already do.
- **Player:** the player's label comes from the installed city policy, not the pack.
- **Limits:** labels are length-limited and plain text, with no markup.
- **Layout:** GEN_10's long-name wrapping check passes at 320 × 568 and in landscape touch.
- **Tests:** changing only the data changes the label; an invalid label fails validation at its field.

## B3 · One installed city policy for the compiler and the runtime

**Severity:** high. The documented compiler rejects content that the game accepts, so an author can't check a pack without engineering help.

**Reproduce:** `node tools/generative/compile.mjs arequipa tasks/evidence/QA_28/variant.json qa-output/QA_28/cli-check` fails with:

```
{"at":"/catalog/resources/0/source/key","code":"asset",…}
```

The cause: the compiler CLI reads the GEN_03 test inventory (`content/fixtures/gen03/cities.json`), which lacks `keeper.market`. `tools/generative/packagePilot.mjs` uses the installed `src/generative/pilotCity.ts`.

**Affected files:**
- `tools/generative/compile.mjs`;
- `tools/generative/packagePilot.mjs`;
- `src/generative/pilotCity.ts`;
- `content/fixtures/gen03/cities.json`, which should stay the test inventory.

**Acceptance:**
- **Default:** the CLI validates against the installed policy. The test inventory needs an explicit flag.
- **Agreement:** every published pack under `public/pilot/*` and `content/pilot/variants/*` compiles with the CLI, and the CLI rejects what the host rejects. A test runs the same fixtures through both and compares the verdicts.
- **Selectable variants:** today a new variant needs an engine change, because the host only accepts `mercaderes`, `night` and `portales` (`src/generative/pilot.ts`), so an author must replace one. Variants should be selected from a validated manifest produced by `packagePilot`, never from a URL path. An unknown name fails safely.

## B4 · Report validation errors by record ID

**Severity:** medium. Errors point at the wrong record in the author's file.

**Reproduce:** in a copy of `content/pilot/index.json`, set `bike.pilot`'s `paint` to `#A3402B`. The bike is the third record in the file (file index 2).
- `plan()` reports `format /records/0/paint` ([offline.json](offline.json), `negatives.uppercasePaint`), because the validator sorts records by ID before resolving.
- Similarly, the unregistered outfit is reported at `/records/1/outfit`, and the compiler reports `keeper.market` at `/catalog/resources/0` although the author wrote it at index 3.

**Affected files:**
- `src/generative/validate.ts`, whose `validatePack` sorts before `resolvePack` sees the pack;
- `src/generative/resolve.ts`, which builds pointers from sorted indices;
- `tools/generative/compile.mjs`, which reports the CLI's file, object and field.

**Acceptance:**
- **Paths:** every structured error after parsing names the record or resource by ID (`/records/bike.pilot/paint`), or carries the author's file index, consistently across validation, resolution and adapters.
- **CLI:** prints file, record ID, field and detail.
- **Tests:** one mutation per error class, with the record placed at a different file index than its sorted index, proves the reported location.

## B5 · Recover from a broken pack

**Severity:** high for players. The documented link `?pilot=mercaderes` with a broken pack leaves the player in the tour, not walking.

**Reproduce:** run `node tools/generative/pilotReview.mjs negative <previewURL> <new.json>` against a production preview of the build (QA_28 used its own preview on port 4281). In all eight cases ([negative.json](negative.json)):
- `walking: false`;
- an 8-second note «Encuentro no disponible · <path> <error>».

The eight cases: future schema, truncated, HTML, 404, other city, unregistered outfit, moved counter, redirect. Saves and state are safe. GEN_12 showed the `&play` form falls back to the plaza spawn.

**Affected file:** `src/main.ts` (`pilotError`, and the `if((params.has('play')||encounter)&&!walk.feet)` start condition).

**Acceptance:**
- **Fallback:** with `?pilot=<name>` and any failed pack, the player starts walking at the ordinary plaza spawn, exactly as `?play` does.
- **Message:** the error stays until dismissed or for at least the reading time of its text. It is announced politely to screen readers and offers Spanish and English text. Raw `SyntaxError` and `TypeError` text is replaced by a plain message, with the field path kept for authors.
- **No side effects:** no pilot save, no pilot objects and no pilot requests beyond the failed pack.
- **Tests:** the eight cases above in the browser suite, with and without `&play`.

## B6 · Configurable character and bicycle properties

**Severity:** medium. The families declare bicycle `lean` and `steer` and resident `gesture`, `heightM` and `idleLook` as overridable, but no data path reaches them:
- the pack schema has no such fields;
- GEN_12 resolves without a scenario (`hostCoupling.scenarioOverridesUsed: false`).

`content/pilot/variants/night.json` is a bespoke two-field preset applied by `packagePilot`, not a scenario.

**Reproduce:**
1. Add `"lean":0.2` to `bike.pilot` in a pack. It fails with `schema /records/…/lean Unknown field`.
2. Write a GEN_04 scenario `{"records":{"bike.pilot":{"lean":0.2}}}`. Nothing in the host loads it.
3. A taller keeper (`heightM` near the 1.95 range limit) is reachable only through a scenario. The frontage adapter still verifies the gaze anchor at counter + 1.58 m (`src/generative/adapters/frontage.ts`), and `src/residents/pilot.ts` only reports the difference as `eyeOffset`. I did not measure where the camera aims with a taller keeper.

**Affected files:**
- `content/schema/define.mjs`, the generated schema and contracts (a coordinator-approved version);
- `src/generative/pilot.ts` and `tools/generative/packagePilot.mjs`, for loading scenarios;
- `src/generative/pilotCity.ts` (families);
- `src/generative/adapters/frontage.ts`, which pins the gaze at counter + 1.58;
- `src/generative/adapters/resident.ts`.

**Acceptance:**
- **Data path:** one documented path sets each overridable property: closed-schema scenario files validated before use, or schema fields. Values outside family ranges and variants fail at their field.
- **Gaze:** a height override moves the live gaze target, or is rejected when it differs from the anchor by more than 3 cm.
- **Night preset:** expressed with the same scenario mechanism.
- **Tests:** a matched view per changed property. The pedestrian-parity and identity tests stay green.

## Other observations (low)

- **Repeat rewards:** a new content revision re-grants the pilot flag under a new ledger key. Fine for `pilot.greeted`; GEN_20 needs flags that can't be granted twice.
- **Stale copy:** `content/pilot/keeper.json` keeps a copy of the resident record that nothing compares against the pack. Compare it or remove it.
- **Disabled pilot:** after disabling the pilot, the ledger key stays in storage, unused. The rollback notes should say whether to purge `sectorlocal/pilot/*`.
- **Framing:** the protagonist's hair takes the centre of the over-the-shoulder shot, and the dialogue panel covers the keeper below the chest, from the shoulders on touch. This belongs to GEN_17.
