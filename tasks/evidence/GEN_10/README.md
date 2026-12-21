# GEN_10 · Mercaderes greeting

Base 18e42f2. The [419-byte record](../../../content/pilot/dialogue.json) preserves the GEN_31 speaker IDs, text and line order. The pilot uses subtitles only. No new asset or voice rights are needed.

## GEN_12 handoff

Use the validated GEN_03 pack. In GEN_11's presentation callback, mount showDialogue on a visible host with the supplied dialogue and attempt, the host's localized actor labels and the objective's dispatch function. Return a cleanup that calls dispose and releases the shot. Dispose is silent when the host leaves the zone. Escape and Salir cancel. Omitir deliberately completes the greeting. Keyboard focus returns to the opener. The host still owns gameplay input suspension and pointer lock.

Spanish is the default. Missing required translations fail validation. Empty English text falls back to Spanish and the clip lookup receives the actual caption language. Gesture callbacks return an undo function. Supply only prepared, approved playback handles per line. The host must return undefined if the clip or language is unavailable. Mute immediately stops current playback. Unmuting permits the next clip. Failed playback leaves the text available. The adapter never requests speech, fetches audio or runs its own animation loop.

## Verification

From the root with the existing GEN_25 fixtures installed, run

```
node --test tests/gen_10.test.mjs
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python node --test tests/gen_*.test.mjs
npm run build
node tasks/evidence/GEN_10/views.mjs
python3 tasks/dispatch.py scope GEN_10
python3 tasks/check.py
```

Six focused and 109 total framework tests passed. The tests cover speaker changes, optional gestures and registered mock clip handles, late playback rejection, blocked audio, mute, stale line IDs and mission handoff. The production build remained byte-identical to the combined GEN_04 baseline. The full game suite was not repeated for this isolated adapter.

## Layout comparison

The harness renders the real DOM controls in headless Chrome over fixed GEN_09 camera captures. Preserve qa-output/GEN_10/views before recapturing. The file prefixes identify the reference renderer. These tests do not run the live game or measure a phone.

| View | Reference | Subtitle panel |
|---|---|---|
| Spanish 960 × 600 | [WebGPU dawn](../GEN_09/gpu-dawn-pilot-ots.jpg) | [Greeting](gpu-dawn-960.png) |
| English 960 × 600 | [WebGL 2 night](../GEN_09/gl-rain-pilot-ots.jpg) | [Greeting](gl-rain-960.png) |
| Spanish 320 × 568 | [WebGPU night](../GEN_09/gpu-rain-pilot-ots.jpg) | [Long name](gpu-rain-320.png) |
| English 568 × 320 | [WebGL 2 dawn](../GEN_09/gl-dawn-pilot-ots.jpg) | [First pass](initial-landscape.png) · [Compact](gl-dawn-568.png) |

The first landscape panel covered the mouth. Reduced vertical padding moves the top from about 158 to 197 px, leaving the full face visible. The long Spanish name wraps without pushing controls off screen. The light text stays legible against the illuminated display. Facial contrast at night still needs the actual GEN_07 keeper.

[Measurements](results.json) cover four layouts. All targets were at least 44 × 44 CSS px without scrolling. Rapid taps and held Enter stayed on the reply. A separate action completed it. Touch cancellation, Escape, skip and focus restoration passed. Over 30 frame intervals before and after opening, medians were 16.7 ms and p95 was 16.7–16.8 ms. These samples only describe the static backdrop and DOM.
