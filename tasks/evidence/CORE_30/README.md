# CORE_30 • The greeter's first WebGL 2 draw

Fixed. The greeter was drawn before the shaders he shares with the crowd were ready. He now waits for them in the picture only: he still stands, walks and greets from the first moment.

![The greeter on both renderers, before and after](greeter.jpg)

## Cause

1. When the first resident arrives, `start.ts` asks WebGL 2 to prepare the crowd's two shader programs and hides the crowd until they are ready.
2. The greeter uses the same two programs. His own preparation finishes at once, because Three r180 (`Pipelines._getRenderPipeline`) finds them in its cache and returns no promise, even though they are still being prepared. He was not part of the hidden crowd, so he was drawn.
3. Three r180 tells a program which buffer belongs to which block only when preparation ends (`WebGLBackend._completeCompile`). Until then every block reads buffer 0.

A trace of the WebGL calls shows exactly that on the failing draw:

| Block | Needs | Reads buffer | Which holds |
| --- | ---: | ---: | ---: |
| Object | 240 bytes | 0 | 688 |
| Camera | 128 bytes | 0 | 688 |
| **14 bone matrices (`NodeBuffer`)** | **896 bytes** | **0** | **688** |

So 688 bytes is an unrelated buffer that happened to be bound at 0. No skeleton had the wrong size. The driver drops the draw: the greeter was missing for those frames, not misdrawn. Whether it happens depends on preparation finishing before or after his files arrive, hence one start in eight or so.

## Fix

`src/cities/arequipa/visitor.ts` draws a greeter only while the crowd is visible. The crowd is hidden exactly while those programs are prepared. This covers the greeter and the three others who live in the plaza. WebGPU never hides the crowd, so nothing changes there.

## Results

Tested on main at dc8cb12 plus this card's files, on the development server unless the row says otherwise, headless Chrome on one laptop, at most two starts at a time. The page reported `WebGL 2` or `WebGPU` in each run after the fix. "Slowed" makes programs report "not finished" for 3 s.

| Starts, WebGL 2 | Before, with the error | After, with the error |
| --- | ---: | ---: |
| Phone settings | 1 of 16 | 0 of 16 |
| Desktop settings | 1 of 9 | 0 of 8 |
| Phone settings, slowed | 10 of 10 | 0 of 16 |
| Desktop settings, slowed | not run | 0 of 8 |
| Production build, phone settings | not run | 0 of 8 |
| Production build, phone settings, slowed | 4 of 4 | 0 of 8 |
| **All** | | **0 of 64** |

After the fix no program was drawn before its buffers were assigned, by any object, in any of these starts. In the development runs the same trace also names the greeter as the one on screen when it happened. That is a stronger check than the message, which Chrome stops repeating. Four WebGPU starts had no errors.

**Present from the start.** Tests run the usual start with shaders ready at once and 200 frames late. His place, path and greeting are identical, and he is drawn on the very frame the shaders are ready. In the page he appears 0.03 to 0.5 s after the crowd, as before.

**Full check.** The production build and `npm test` ran once: 998 passed, 0 failed, 7 skipped by their own conditions. The 3 new tests are included.

Repeat with `node --test tests/core_30.test.mjs` and `node tasks/evidence/CORE_30/starts.mjs after 16 3000 phone gl`.

## Limits

- No physical phone was used.
- `prepareDraws` in `src/renderer.ts` still returns early for any object whose program is already being prepared for another one. Nothing else hit this in these starts. Anything new that shares the crowd's shaders and is drawn outside the crowd would need the same care.
