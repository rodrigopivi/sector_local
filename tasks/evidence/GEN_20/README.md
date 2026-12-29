# Campaign checkpoints

Base ae63ddc. Run `node --test tests/gen_20.test.mjs`, `npm run build`, `npm test`, `python3 tasks/check.py` and `python3 tasks/dispatch.py scope GEN_20`. Compare dist to the unmodified build with `diff -qr`.

## Contract for SL_02, SL_03 and GEN_21

Use campaign(config, storage) once per player and city. Storage is optional. Call begin(id) only after the handler, trigger and world are ready. Its optional synchronous preparation callback must work on detached resources and throw on failure. Read a fresh snapshot when a stage changes. Keep the opaque token with the originating actor callbacks. Verify actor, area, target, line of sight and equipped action in the encounter before dispatch. Never read a new token to authorize a delayed hit. Send witnessed pressure changes with response before settling an event, or supply panic on the same event. Discard the attempt with abort(token). Begin the same mission again to retry from its start.

Success alternatives converge. Each successful stage contributes one evidence entry. An explicit retry truncates evidence and resets targets but preserves witness and retry history. M01 counts four distinct home IDs. M02 accepts either stop but only recovery completes it. Only dialogue can skip. Begin on a completed ID reconstructs its original inventory and world, with no additional settlement. Use ledger for repeated cash credits. Inventory only reports unique names.

Only mission boundaries persist. A single city-specific record contains the seed, version, ordered evidence, clean flags and end pressure. The authored data deterministically rebuilds flags and grants. Pressure resets entering the last act. Change content version for any incompatible change. A reviewed compatible prior version and ordered IDs may be supplied as argument three. Unknown, incompatible, malformed and stale records stay protected. A denied write keeps progress in this session. Concurrent changes are checked before write, without cross-tab locking.

## Limits

Pure simulation only. No handler or trigger registration in the live city, renderer changes, per-frame work, physical measurements or new downloads. The scenario is a 27,443-byte authoring input. Study triggers, reward options including the M01 air rifle, stage boundaries, seed, pressure scale and M30 handoff are configurable assumptions. Cash is denominated in reward IDs pending economy tuning. M03 onward uses provisional sequences. SL_03 owns live actions and civilian checks. Save validation catches malformed progress and does not authenticate client data.

## Verification

Six focused tests passed after adding pressure and per-stage evidence. Type checking passed and the rebuilt production directory matched main byte for byte. The full run started before the final checkpoint changes and sixth test. It recorded 728 passes, two optional skips and three timing failures. The default debug HUD timed out waiting for 20 frames and keyboard riding measured 19.32 and 18.58 ms. All three passed serially with the same thresholds. The next combined suite includes the final checkpoint tests.
