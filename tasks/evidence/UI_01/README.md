# UI_01 • Spanish and English pause controls

Base 8857bc9. On mobile rotate to landscape first. Open `?play`, press P or tap pause. Choose English under Idioma and resume. H requests a hint. Pause again to change difficulty and check the stated duration. The existing preference record keeps sensitivity, volume and resolution. Invalid fields default independently. Storage denial keeps choices for the current session.

Difficulty controls exploration hint time only. Easy gives seven seconds, normal keeps the previous four and hard gives three. These values are provisional. Persistent interaction prompts remain visible while in range. No mission balance, campaign saves or achievement changes. Local place names remain in Spanish. Developer controls, audit-only camera names and the bilingual recovery notice retain their original text.

## Reproduce

Run from the repository root with Chrome and Node 22. Use a separate baseline build directory. Keep screenshots in qa-output/UI_01 before copying selected evidence.

```sh
mkdir -p qa-output/UI_01
npm run build
BASE=/absolute/path/to/baseline/dist node tasks/evidence/UI_01/check.mjs
node tasks/evidence/UI_01/check.mjs
BASE=/absolute/path/to/baseline/dist node tasks/evidence/UI_01/dialogue.mjs
node tasks/evidence/UI_01/dialogue.mjs
node --test tests/settings.test.mjs tests/sz_01.test.mjs tests/traversal.test.mjs
npm test
python3 tasks/check.py
python3 tasks/dispatch.py scope UI_01
```

## Visual review

Same default spawn, dawn, dry, low quality and default render scale. Headless Chrome, desktop WebGPU at 1280 × 720 and emulated touch WebGL 2 at 844 × 390. The 390 × 844 portrait view is reserved for the [rotation prompt](rotate.jpg). No physical phone measurements.

| View | Previous | Spanish | English |
|---|---|---|---|
| Desktop | [Original](desktop-before.jpg) | [Pause](desktop-es.jpg) | [Pause](desktop-en.jpg) |
| Touch | [Original](phone-before.jpg) | [Pause](phone-es.jpg) | [Pause](phone-en.jpg) |

The two selectors share a row. The longer Spanish help wraps above the controls on desktop. In landscape the attribution wraps to two lines on the left and the controls occupy the right column. All measured dialogs fit without scrolling. Smaller screens can scroll.

The rotation prompt covers the full screen and replaces all gameplay controls in portrait. The browser cannot guarantee OS-level rotation. On touch devices we wait for landscape before creating the renderer, then use the existing simulation pause path when rotating upright. The modal blocks input and keeps the previous dialog underneath. The traversal test covers startup, Escape, position retention and resumed touch input. The settings probe rotates during a pause and confirms the selected language, position and menu survive. Desktop resizing remains supported.

Both settings runs exercised language, difficulty, camera and volume sliders, resolution, resume, translated hints, storage reload and denied writes. The conversation probe approached Mercaderes in Spanish, switched languages with the greeting already offered and verified the English action, speakers and both lines.

## Cost and checks

Production output stayed at 39 files and grew by 9,897 bytes, including 3,515 extra bytes of individually gzipped scripts and CSS. No downloads added. Settings changes update existing controls. No translation polling loop.

The short touch sample measured 33.3 ms median and 33.4 ms p95 on both builds. Desktop median held at 16.7 ms and p95 moved from 16.7 to 16.8 ms. Median draws stayed at 223 on touch and 220 on desktop. The earlier UI-only desktop run had a 33.2 ms p95. A five-second repeat after warmup measured 16.7 ms on both builds. Headless results cannot establish GPU headroom.

The first suite exposed a shared encounter import of the UI language module. The Arequipa adapter now injects the language getter. All 16 settings and city checks passed after the fix. Two bike timing checks also failed under concurrent load. A stalled traversal worker in this checkout was stopped before restarting the suite.

The final landscape suite passed 737 tests with two optional model skips. I stopped a stalled plaza browser worker after 187 seconds. Keyboard riding measured 21.10 and 18.68 ms under load and failed both timing assertions. The rotation test, shared module boundary and startup budget passed. A serial rerun of the plaza, riding and startup-budget files passed 6/6 without threshold changes. The separate traversal run passed 16/16.
