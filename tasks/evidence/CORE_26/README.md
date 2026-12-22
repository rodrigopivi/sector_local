# CORE_26 evidence — unfinished pipelines no longer end the game

2026-12-22, on `22be0a1`. Apple laptop, headless Chrome with Metal. No phone, headed run or real 120 Hz screen was measured.

## Cause

`compileAsync` in Three.js r180 puts a WebGPU pipeline in its shared cache before the driver has finished it. A draw that uses the same pipeline in the meantime passes `undefined` to `setPipeline`, which throws. The frame is left half encoded, which gives the "Destroyed texture" and "includes writable usage" messages after it. The game asked for its next frame at the end of the current one, so no other frame followed.

Rain shows its drops while they are being prepared. If the game draws a frame first, they are finished at once and all is well. If that frame is skipped, preparation comes first and the next draw fails. On a 120 Hz screen the game skips every second frame.

## What changed

- `finishDraws` (`src/renderer.ts`): a draw that meets an unfinished pipeline finishes it at once. The object is not left out, because the sun's shadow maps are drawn once and kept.
- `drawFrame`: a draw that fails for another reason is put aside until the frame has been closed, then reported. Colours, targets and camera layers are put back, and the shadows are drawn again.
- `keepDrawing`: the next frame is always requested. Repeats of one error are logged once. After two seconds without a picture, the player gets a note with a button to reload.

`src/rain.ts` was reserved but needed no change.

## Reproduced before, gone after

`slow.mjs` delays background preparation by 1.5 s or 0.3 s and imitates a 120 Hz screen (`before.jsonl`, `after.jsonl`, `views.jpg`).

| Case | Before | After |
|---|---|---|
| Camera turns as play begins | stopped in 2 of 2 | 0 of 2 |
| Rain in the afternoon | stopped in 1 of 6 | 0 of 6 |
| No input | 0 of 2 | 0 of 2 |

The longest frame did not grow: 392 to 342 ms and 333 to 317 ms when turning, 225 to 242 ms with rain both before and after.

Rain is a matter of luck in that script, so six clean runs prove little alone. `tests/core_26.test.mjs` draws during preparation every time: unmodified Three.js stops there with the reported error, and ours draws the complete picture. `spin.mjs` turns the camera without any added delay, with four pages open at once: 0 of 28 starts stopped. The same script on the GEN_52 branch, without this fix, stopped in 29 of 36.

## Cost

`cost.mjs`, low tier, production builds, a still view, two loads each (`cost.jsonl`). WebGPU: median script time 9.7 and 9.8 ms before, 9.5 and 9.0 ms after, no frame missed. WebGL 2: 8.8 ms before and 8.4 ms after in the first pair. Other work on the machine disturbed the second pair (17.8 before, 13.6 after), so it says nothing. The high tier was not measured.

## Tests

- `tests/core_26.test.mjs`: 4 pass.
- Non-browser files: 805 tests, 800 pass, 5 skipped, 0 fail.
- Browser files, one at a time: 61 tests, 61 pass.
- Type check and build pass.

## Limits

- The owner's exact case, on a bicycle in Mercaderes, was not replayed.
- If the driver refuses a pipeline for good, that object stays missing and the error is logged.
- A lost graphics device still needs a reload.
- `finishDraws` can go once Three.js handles this itself. The first test then fails and says so.
