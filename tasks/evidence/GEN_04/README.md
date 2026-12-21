# GEN_04 evidence: stable identities and defaults

Owner iris · branch `codex/gen_04-iris` · base 9babecd · Node v22.19.0 · 21 December 2026

## What this delivers

Two pure modules that nothing in the game imports yet:
- `src/generative/identity.ts`: versioned per-ID random streams and identity keys.
- `src/generative/resolve.ts`: families with inheritance, the parameter layers, scenario overrides and anchor resolution.

Fixtures are in `content/fixtures/gen04/`. Tests are in `tests/gen_04.test.mjs`.

### Streams (`identity.ts`)

- **Key text:** `aqp-stream/1 ␀ generatorVersion ␀ worldSeed ␀ packId ␀ recordId ␀ feature ␀ (seed | -)`, in UTF-8 with decimal integers. An absent seed is `-`, so it never collides with seed 0.
- **Algorithm (stream version 1):**
  - hash the key with FNV-1a 32, then the murmur3 `fmix32` finaliser;
  - seed four state words from that hash with SplitMix32;
  - draw with SFC32, discarding the first 12 draws.
- **Determinism:** there's no shared state and no `Math.random`. Each stream depends only on its key, never on declaration order or an iteration index.
- **Content revisions:** the content revision isn't part of the key. A data-only revision such as GEN_31's keeps every stream unchanged. A generator version change reshuffles them on purpose.
- **Identity:** `identity(pack, recordId)` returns:
  - `stable`: `["cityId","packId","recordId"]`, the same across revisions, for actors and retries;
  - `revision`: also includes the content version, for caches and prepared resources.

  IDs are opaque and never split on dots.
- **Pinned vectors:** 12 stream vectors and 3 hash checks live in `content/fixtures/gen04/vectors.json`. They cover:
  - the pilot's records;
  - absent seed versus seed 0;
  - both uint32 extremes;
  - a changed generator version;
  - another pack;
  - a non-ASCII feature name, to pin the UTF-8 encoding.
- **Independent check:** `tasks/evidence/GEN_04/crosscheck.py` reimplements the algorithm in Python and reproduces every vector. Its FNV-1a step first checks the published values `''` → 0x811c9dc5 and `'a'` → 0xe40c292c.

### Resolution (`resolve.ts`)

`resolvePack(pack, {families, ground, scenario?})` takes a pack that `validatePack` has already accepted. It returns a deeply frozen scene with anchors and records sorted by ID. Each record carries:
- its stable and revision identities;
- its anchor ID and resolved world transform;
- `params`, plus `sources` saying where each value came from (`default`, `instance` or `override`);
- one 32-bit seed for each stream its family declares.

How it works:
- **Families come from the host, never from the pack.** Each is keyed by kind and selector: `family`, a bicycle's `frame`, a camera's `mode`, or `default`. A family declares:
  - defaults;
  - closed `variants`;
  - numeric `ranges`;
  - anchored string `patterns`;
  - `overridable` fields;
  - `streams`.

  `extends: {family, version}` merges parent first.
- **Rejected family tables:**
  - recursive inheritance, including a family that extends itself (`cycle`);
  - a missing parent (`missing`);
  - a parent at the wrong version, or a family written for another generator version (`version`);
  - duplicate registration (`duplicate`);
  - a record whose kind has no registered family (`family`).
- **Layers:** family defaults → authored instance → scenario overrides. An own property always wins, including `0`, `false` and `null`; only an absent field falls through. `undefined` is rejected (`value`). Authored and overridden values are both checked against the family's type, variants, range and pattern (`type`, `variant`, `range`, `format`).
- **Scenarios** are bound to one pack ID and content revision (`version`). They may change only allowlisted fields of records they name (`missing`, `override`).
- **Landmarks:** identity, placement, family selectors and references are fixed: `id`, `kind`, `anchor`, `family`, `frame`, `mode`, `owner`, `target`, `fallback`, `speaker`, `triggerZone`, `start`, `steps`, `lines`, `unlockReward` and `objectiveType`. Anchors, including the city's world anchors, can't be overridden at all (`landmark`).
- **Anchors** resolve parent first, using the contract transform: for owner yaw a, X += cos(a)·x + sin(a)·z and Z += −sin(a)·x + cos(a)·z, with yaw normalised to (−π, π]. `sample` mode queries the host ground once, at the transformed X/Z, and adds the authored y; no walkable ground is a `ground` error at that anchor. `absolute` mode adds y to the owner's resolved height.
- **Errors** are GEN_03's `PackError` (code, JSON Pointer, detail). Pointers index the pack as passed, which is validatePack's canonical ID order. Scenario errors point into `/scenario/...` and family errors into `/families/...`.

## Fixtures

| File | Purpose |
| --- | --- |
| `gen04/families.json` | Pilot host families: frontage display (stream `stock`); resident adult (`body`, `face`, `idle`); bicycle base and step, where step extends base and changes the default basket; camera ots; dialogue and mission defaults |
| `gen04/scenario.json` | Author B against revision 2. Changes the display seed to 8, keeper gesture to `wave`, idle look to `false`, bike paint, `lean: 0`, basket `none`, camera FOV 52 and `blendSeconds: 0` |
| `gen04/vectors.json` | Pinned stream vectors |
| `gen31/mercaderes.json` | Corrected placement (revision 2): read only |
| `gen01/mercaderes.json` | Original revision 1: read only, kept as the regression control |

## Results

### Placement against GEN_02

Resolving revision 2 with the real `marketFloor` (`src/mercaderes/route.ts`) and comparing with `tasks/evidence/GEN_02/reference.json` (`studies[2]`, the proposal):

| Anchor | x, y, z (m) | Yaw (rad) | Ground (m) |
| --- | --- | --- | --- |
| `market.north.pilot` | 122.80000, −0.01, −71.65200 | 3.08560 | −0.01 |
| `shop.pilot.entry` | 122.68807, −0.01, −69.65513 | 3.08560 | −0.01 |
| `shop.pilot.counter` | 120.94966, −0.01, −70.80422 | 3.08560 | −0.01 |
| `shop.pilot.stand` | 125.73285, −0.01, −68.58306 | **−1.62679** | −0.01 |
| `keeper.pilot.gaze` | 120.94966, 1.57, −70.80422 | 3.08560 | absolute (+1.58) |

- **Accuracy:** the largest deviation from GEN_02 is 0.34 mm in position and 0.015 mrad in yaw, both from GEN_02's rounding (1 mm and 0.1 mrad).
- **Stand yaw:** the stand already carries its quarter-turn, so its resolved yaw equals the bicycle yaw GEN_02 reported (`bike.yaw` −1.6268), with the front wheel pointing east. `bike.pilot` takes this transform unchanged.
- **Regression control:**
  - Revision 1 fails with `ground`, because its yaw puts the shop anchors behind the facade.
  - With ground forced everywhere, it resolves exactly to GEN_02's frozen-yaw study, and `marketFloor` confirms each position is inside the building.
  - Its records keep the same stable identities and stream seeds as revision 2; only the revision identity differs.

### Determinism, order and defaults

- **Reordering:** reversing the records and anchors and inserting an unrelated resident (`npc.vendor` on a new anchor) leaves every existing anchor and record deeply equal. The new resident gets its own streams.
- **Repeatability:** two resolutions are deeply equal and frozen. `Math.random` is swapped for a throwing function during resolution, then restored. A source scan confirms no `three`, `Math.random(`, `document.` or `window.` use in either module.
- **Seed links:**
  - `shop.pilot`'s `stock` seed is vector 0 (seed 7), and vector 1 under author B's seed 8.
  - `keeper.pilot`'s `body` and `face` seeds and `bike.pilot`'s `wear` seed are vectors 5, 4 and 6.
- **Layer order:**
  - The authored `finish: stone` beats the family's `plaster`.
  - The step frame inherits `stand: kickstand` and `lean: −0.12` from base.
  - Author B's `lean: 0`, `blendSeconds: 0` and `idleLook: false` apply and are marked `override`.
  - Anchors, unnamed records and the keeper's streams are unchanged.
- **Rejected overrides:**

  | Override | Code |
  | --- | --- |
  | An unknown basket variant | `variant` |
  | `rideable: true` (not allowlisted) | `override` |
  | A bad paint | `format` |
  | `lean` 0.5 | `range` |
  | A string height | `type` |
  | `undefined` | `value` |
  | Moving an anchor, re-anchoring a record or replacing dialogue lines | `landmark` |
  | An unknown record | `missing` |
  | A revision-1 or other-pack scenario | `version` |

  An authored value outside a stricter family's variants is also rejected.
- **Graded example:**
  - **Setup:** revision 2 re-anchored on the plane y = 1 + 0.1x − 0.05z, with the frame at (10, 0, 20) and yaw π/2, plus a third-level lamp anchor owned by the bicycle.
  - **Results:** it resolves to the hand-derived values within 1e-12:
    - entry (8, 0.8, 20);
    - counter (7, 0.8, 18);
    - gaze (7, 2.38, 18);
    - stand (8, 0.75, 21) at yaw π;
    - lamp (8, 1.85, 22) at yaw −π/2, wrapped.
  - **Ground sampling:** the host is asked exactly once per sampled anchor, and a gap in the ground reports `ground`.

### Review fixes (after c2c34f8)

The coordinator tested c2c34f8 independently against GEN_32 and found four defects. Each now has a regression test (`review 1`–`review 4`), and all four tests fail against the c2c34f8 `resolve.ts`, reproducing the reported behaviour:

1. **Resource fields are checked against the catalog.**
   - After the layers merge, `frontage.finish`, `resident.outfit` and `resident.voice` must name a declared resource of the right kind: material, outfit or voice.
   - `outfit: "stone"` is now `kind`, and `outfit: "unknown"` is `missing`, each at `/scenario/records/keeper.pilot/outfit`.
2. **Seeds are uint32 at every layer.**
   - `null`, −1, 1.5, `"8"`, 2³² and `true` are rejected with `seed` at the field path. 0 and 4294967295 resolve, and the stream follows the overridden seed.
   - Null may replace a value only where it is already null or absent, or where `null` is a declared variant. So `idleLook: null` or `paint: null` are `type` errors.
3. **A missing family is a PackError.** An override naming a record whose family isn't registered raises `PackError('family')` at the override's field path (for example `/scenario/records/keeper.pilot/gesture`), not a `TypeError`.
4. **Caller data is never frozen.**
   - Defaults, instance values and overrides are deep-cloned into the result before it's frozen.
   - Nested family defaults and scenario values stay mutable and unchanged.
   - Resolved values are frozen copies that later edits by the caller don't affect.

### The tests can fail

I mutated scratch copies and restored them byte-for-byte:
- Flipping the transform's sign fails the GEN_02 comparison and the graded test.
- Skipping falsy overrides fails the layer-order and override tests.
- Treating an absent seed as zero fails the vector and key tests.

### Checks

```sh
npm ci
node qa-output/GEN_04/vectors.mjs            # one-off generator of vectors.json (scratch)
python3 tasks/evidence/GEN_04/crosscheck.py  # 12 vectors, 3 hashes match
node --test tests/gen_04.test.mjs            # 14/14
node --test tests/gen_01.test.mjs tests/gen_02.test.mjs tests/gen_03.test.mjs tests/gen_04.test.mjs tests/gen_05.test.mjs tests/gen_31.test.mjs   # 81/81
npx tsc --noEmit -p .
npm test -- --test-concurrency=1
python3 tasks/dispatch.py scope GEN_04
python3 tasks/check.py
```

- **Compatibility and cost:** production builds of 9babecd and this branch are byte-identical (`diff -qr`): 31 files, 27,343,798 bytes. No startup bytes, draws or frame cost were added, and with no visible change no matched views were needed.
- **Full suite:** serial `npm test` (TypeScript and build included) passed 620 of 622, with 1 skip and 1 failure.
  - **Skip:** the GNM 4 offline check, because `GNM_INPUT` wasn't set.
  - **Failure:** `riding.integration.test.mjs` on WebGL 2, CPU per frame riding 16.6 ms against walking 11.4 ms. GEN_04 can't affect this: the bundle is byte-identical and nothing imports the new modules.
  - **Reruns by load:**

    | Run | Load average | Result |
    | --- | --- | --- |
    | This branch, alone | about 3 | Failed both renderers (19.0 against 11.2 ms; 187 frames) |
    | Clean 9babecd | about 2 | Passed 3/3 |
    | This branch, again | 1.8 | Passed 3/3 |

  The riding timing assertions are load-sensitive on this shared machine, as also noted in CORE_17 and ENV_58.

## Limitations and risks

- **The families are test data.** The real catalog of families is a host binding for GEN_06–08 and GEN_12. The fixture values (keeper height 1.68 m, lean and steer limits) only exercise the resolver.
- **Scenarios aren't data-only documents yet.** They arrive as host objects; v1 has no scenario document. A JSON scenario format would need GEN_03's duplicate-key parse and a schema before authors could ship one.
- **Dialogue and mission changes go through new content revisions,** like GEN_31's, not overrides: lines, steps and references are landmarks here.
- **Pointer order:** error pointers follow the order of the pack passed in. Callers that pass validatePack's sorted output get canonical indexes, not the author's original order. The GEN_03 CLI pattern (file plus pointer) still applies.
- **Clearance isn't enforced.** `clearanceM` is passed through; checking it against scene obstacles belongs to the adapters (GEN_06–09) and, for the pilot, to GEN_02's measurements.
- **Host input is trusted.** The `ground` sampler must be pure. Family patterns are compiled as regular expressions and must come from the trusted host, never from a pack.
- **The streams aren't cryptographic.** SFC32 is for content variation only.
