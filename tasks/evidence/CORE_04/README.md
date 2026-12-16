# CORE_04 • Manage parts

Owner iris • Branch `agent/core_04-iris` • Base 87e4dc7 • 2026-12-15

## Delivered

- `src/progression/` is a standalone TypeScript module with no Three.js, DOM or input imports. Its public API is in `index.ts`. The [module README](../../../src/progression/README.md) documents event types, ordering, the storage schema and a minimal integration example.
  - `types.ts` defines shared shapes, Parts 1–5 and story events.
  - `config.ts` holds provisional spawns, moods, seal prerequisites, the corridor count, the storage key, `PENDING_FACTS` and config validation.
  - `machine.ts` holds the explicit `TRANSITIONS`, `EVENT_PART`, the start fixtures, `parseEvent`, `eventKey` and the pure `apply`, plus the objective, mood and spawn accessors.
  - `storage.ts` holds the versioned checkpoint encode and decode, and a storage wrapper guarded with try/catch.
  - `controller.ts` provides `createProgression`: dispatch, retry, new game, debug jump and ordered listeners.
- `tests/progression.test.mjs` has 15 tests that load the real module through Vite SSR.
- In this directory:
  - `fixtures.json` is the start-of-Part table, transitions, event Parts, moods and pending facts.
  - `fixtures.mjs` regenerates it with `node tasks/evidence/CORE_04/fixtures.mjs`. The tests fail if the file and the module disagree.
  - `focused-test.txt` is the focused test run, with paths made relative.

Nothing outside the reservation changed. The scene, controls, UI, shared docs, dependencies and board are untouched. Nothing imports the module yet.

## Acceptance

**Restore fixture states for Parts 1–5 with correct spawn, inventory, seals and world mood.** Test 1 saves each Part's checkpoint, reloads it in a new session and checks the result against the table in [fixtures.json](fixtures.json).

- The stored JSON must match.
- `loaded.status` must be `restored`.
- The spawn, inventory, seals, mood and objective must match, with an empty trigger list.

Test 2 plays all 21 story events from Part 1 to the credits, starting from empty storage.

- Each transition must save the next Part's checkpoint.
- A reload in the middle of a Part must return to that Part's start fixture.
- Objectives and lights must follow the expected sequence: sunrise → morning → afternoon → dusk → eruption.
- Tremor must rise with each seal.

Test 14 checks that the Part 1–4 spawns stand at least the capsule radius away from every CORE_03 collider. Each spawn's y must equal `createTraversal` floor height, and the player must not move when idle.

**Test denied storage, corrupt data, repeated triggers and new game reset with try/catch.**

- **Denied storage (test 9):**
  - A `localStorage` getter that throws `SecurityError`.
  - A factory that throws.
  - `null` storage.
  - `QuotaExceededError` on write.
  - A read that throws.

  Each case plays to the credits in memory. The test then checks `checkpoint`, `loaded.status` and `storageAvailable`, then runs retry and new game. Storage that recovers is used again.
- **Corrupt data (test 8):** 13 corrupt values all start Part 1 with a reason and leave the stored value untouched:
  - invalid JSON, a non-object, the wrong schema, a string version, Part 6;
  - a missing field, an extra field;
  - an inventory that does not match the fixture, an unknown item, the wrong seals, an extra seal;
  - an oversized value, an empty string.

  Versions 0 and −1 are corrupt. Version 2 is `unsupported`, is kept on load and is replaced only at the next Part start.
- **Repeated triggers (tests 5 and 6):** every route event is sent four times. The repeats return `duplicate`, keep the same state object, write nothing and notify nobody. After a transition, the event that caused it returns `wrong-part`. All six orders of breaking the chamber seals are covered. Retry restores the shield.
- **New game reset (test 10):** new game works in the middle of Part 4 and after the ending. It removes the checkpoint, a reload then finds it empty, events from the abandoned run are refused, and listener order is kept. A corrupt save is cleared only by an explicit new game.
- **Further coverage:**
  - 20 invalid transitions across all five Parts (test 4).
  - 25 kinds of raw input or malformed event, including keyboard and pointer shapes, a DOM `Event`, extra fields, prototype keys and out-of-range payloads (test 7).
  - Listener order, events queued from inside a listener, listener exceptions (test 11).
  - Purity and frozen states (test 12).
  - Config validation, configurable spawns and `PENDING_FACTS` null (test 13).
  - Standalone imports (test 15).

## Checks at the tested commit

| Command | Result |
| --- | --- |
| `npm ci` | OK, own checkout |
| `node --test tests/progression.test.mjs` | 15/15 pass |
| `npm test` (typecheck, Vite build, all tests) | 164/164 pass |
| `python3 tasks/check.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope CORE_04`, before and after the commit | in scope |

Mutation check, with scratch output in `qa-output/CORE_04`. Each mutation below was applied alone and the sources were then restored byte-for-byte. Every one makes the focused suite fail:

| Mutation | Failing tests |
| --- | --- |
| Remove the duplicate check | 3 |
| Let the crack open after wave 2 | 1 |
| Drop the try/catch on JSON parsing | 2 |
| Accept other versions | 1 |
| Skip the transition checkpoint | 3 |
| Let a listener exception escape | 1 |

## Decisions

- Checkpoints store only start-of-Part fixtures. A transition replaces the state with the next fixture. So Part 5 always starts with the revolver, shotgun and flashlight, and a retry after defeat always matches a reload.
- Spawn and mood come from the current config rather than from storage. That lets provisional locations move without invalidating saves.
- The organ seal requires the fountain and arcade seals, because the clue needs dusk (STORY_02). Override this with `sealPrerequisites`. The chamber seals can be broken in any order (PLAY_06).
- Loading never writes, so a save from a newer build survives being opened by an older one until the player reaches a new Part.
- The default mood values are normalised placeholders for FX and ART owners, not photographic decisions.

## Limitations

- **Not integrated:** no scene, UI, input or debug menu calls the module yet. INPUT_01 and later cards own that wiring. Browser `localStorage` behaviour is simulated with fakes in Node, not exercised in Chromium or Safari private mode.
- **Provisional spawns:** all five are `verified: false`.
  - Part 2's vendor position under the Municipal portal is a placeholder for STORY_01.
  - Part 3 uses the nave aisle near the organ.
  - Part 5 is an invented tunnel point until ENV_09 exists.
  - The collision check uses the test bay counts `{15, 15, 15}` and floor 6.8 from the existing traversal tests.
- **Puzzle facts:** they stay unresolved. `PENDING_FACTS` records the REF_02 bearing and the REF_03 arch count as `null`. Seal events assume a STORY module has already validated the answer.
- **Out of scope:** hint levels, ammunition, health, wave rosters, difficulty and settings persistence belong to STORY_02, PLAY_* and UI_01. Seal display state in STORY_02 should read `state.seals` and not keep a copy.
- **Interface to agree:** event names, the `yaw` convention, the storage key and the listener ordering need agreement with Codex before INPUT_01 integration and STORY_01.
