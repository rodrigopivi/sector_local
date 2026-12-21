# GEN_11 · Greeting and pilot checkpoint

Base 3836845. The [720-byte mission](../../../content/pilot/mission.json) matches GEN_31 revision 2. This pure TypeScript adapter adds no imports to the ordinary game. The rebuilt production output matches the integrated GEN_04 build byte for byte. There is no visual change or new per-frame loop.

## GEN_12 handoff

Pass only a city-authorized GEN_03 validated pack. GEN_04 cosmetic overrides leave the mission graph fixed. Reuse one pilotLedger per host session and supply a storage port when available. Omit it when acquiring browser storage itself throws. The pilot uses a separate versioned key by city, pack, content revision and objective. The in-memory fallback lasts until page reload. It does not synchronize tabs.

Dispatch enter and leave from the trigger and interact from the host's proximity-checked selection. Recovery restores the safe step but requires fresh zone entry. The host supplies a synchronous presentation function that starts the camera and dialogue and returns one cleanup for both. Roll back partial setup on failure. Use the supplied attempt token and dialogue ID for subsequent skip, dialogueComplete or cancel events. Only a deliberate skip or completion commits the single flag. Cancellation returns to the meeting step. Leave resets the approach. Dispose the objective on scene teardown. No mission event calls progression, combat or weather APIs.

## Checks

With GEN_25 fixtures available, run from the root.

```
node --test tests/gen_11.test.mjs
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python node --test tests/gen_*.test.mjs
npm run build
python3 tasks/dispatch.py scope GEN_11
python3 tasks/check.py
```

Seven mission tests passed, including the GEN_09 camera handback, stale callbacks, overlap, invalid sequences, unsupported objectives, checkpoint replay, stale revisions and denied storage. All 103 framework tests passed. Type checking and production build passed. The full serial run through GEN_09 passed 639/639 before the seven mission tests were added. GEN_12 still needs live input, real dialogue and browser storage checks.
