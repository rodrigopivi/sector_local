# CORE_31 • Objects that share a shader now wait together

`prepareDraws` on WebGL 2 now waits for a shader program that another object is already preparing. Starts are no longer than before within what this machine can show, and WebGPU is unchanged. One full-suite failure was a stalled test file, described below.

## What was wrong

Three r180 waits only for the programs a call starts itself. If the program is already being prepared, it takes the unfinished one from its cache and reports the object ready. The test does this with two boxes and one program that takes 1.2 s: Three alone reports the second box ready in under 0.4 s, and drawing it gives the CORE_30 error. With the change both wait at least 1.1 s and the second draws without an error.

## The change

`shareWaits` in `src/renderer.ts` remembers each unfinished program and adds the same wait for every later object that needs it.

- **Three r180 internals used:** one, `renderer._pipelines.getForRender(object, promises)`. It adds a promise when it starts a program and returns a cached one silently. A Three upgrade must recheck this. The tests cover it.
- **It cannot hang because of a shared wait.** Each ends when the program is ready, when its preparation breaks, or after 10 s. Then the object goes ahead as it did before. Tests cover a lost context, a disposed owner, a disposed waiter, a broken preparation and one that never ends.
- **Ordinary draws are not delayed.** Only preparation waits.
- **WebGPU** returns before anything is installed. The CORE_30 guard in `visitor.ts` stays.

## Starts

Two production builds, before and after, alternating, one browser at a time, headless Chrome on one laptop. All start timings ended by 21:34 on 22 December 2026, before the period when other work overloaded the machine. Times are milliseconds from load: median, then the full range. "Slowed" makes programs report "not finished" for 3 s.

| WebGL 2 | Starts each | First picture, before → after | Crowd complete, before → after | Frames drawn by then |
| --- | ---: | --- | --- | --- |
| Phone settings | 12 | 3409 (3222–4643) → 3369 (3236–4949) | 5580 (5417–7489) → 5642 (5398–7922) | 62 → 64 |
| Desktop settings | 12 | 3350 (3185–4816) → 3322 (3182–4427) | 5260 (5030–7225) → 5263 (5032–6746) | 94 → 95 |
| Phone, slowed | 10 | 3201 (3176–3443) → 3197 (3183–3364) | 6432 (6416–6670) → 6430 (6414–6596) | 17 → 17 |
| Desktop, slowed | 10 | 3142 (3127–3164) → 3140 (3122–3154) | 6381 (6360–6398) → 6381 (6365–6397) | 27 → 27 |

The largest difference in medians is 62 ms, well inside the spread of either build, so this shows no longer start but cannot rule out a few tens of milliseconds. Worst frame gaps match too. [All figures](starts.txt).

**Errors:** none in 44 WebGL 2 starts with the change, and no program was drawn before its buffers were assigned. Four more on the development server were also clean. The old build also had none here, because CORE_30 already covers the only case known in the game. The tests, not these starts, show the general fix working. Four WebGPU starts per build had no errors.

**The greeter does not wait.** With the shared wait in place, he first joined only once his shaders were ready, and so reached the player later after a slow preparation. `visitor.ts` no longer waits for that: he stands and walks at once, and only his picture is held back. A test covers a preparation that never ends.

## Tests

- `node --test tests/core_31.test.mjs`: 6 of 6.
- `npm test`, once: 1014 passed, 1 failed, 7 skipped. The failure is `tests/debug.test.mjs`. Its process used no CPU for more than three minutes during the touch joystick test, so it was stopped. That test uses the default renderer, normally WebGPU, where this change does nothing. Another suite was running on the machine.
- `debug.test.mjs` alone afterwards: 12 of 12.
- In a further partial run on the busy machine, its WebGL 2 test failed once, and the message was not kept. Rerun with the reason recorded: 1 of 1, then 10 of 10 with the change and 10 of 10 without it, four of each at background priority. The cause of that single failure is not known. Nothing links it to this change, but it is not ruled out.

Repeat the starts with `node tasks/evidence/CORE_31/starts.mjs normal 24 <before folder> <after folder>`.

## Limits

- No physical phone was used.
- A program that takes longer than 10 s to prepare is treated as before this change.

## After the greeter change

Twenty more WebGL 2 starts of the production build, ten slowed by 3 s: no error, and nothing drawn before its buffers. The start times in the table above were taken before this change.

`npm test`, one run beside other jobs: 1,030 passed, 2 failed, 7 skipped of 1,039. Both failures were the bicycle CPU comparison (12.23 ms against a limit of 12.11, and 12.10 against 11.63). That file then passed 3 of 3 alone, twice. CORE_32 covers the test.
