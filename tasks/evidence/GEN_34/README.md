# GEN_34 — Recover from unavailable encounters

**Tested revision:** `f739a5e`. Runtime code is from `c1c973b`; `f739a5e` changes only the test, which now runs the two renderers in parallel. Base: `53c6d0f`. The studies below ran on `c1c973b`; the full suite ran again on `f739a5e`. All results below are headless Chrome on one Mac (M4 Max, 60 Hz); no physical devices.

## Change

- `src/generative/launchRecovery.ts` (new):
  - `describeFailure(error, stage)` sorts a failure into one of six kinds: unknown, missing, download, damaged, incompatible or prepare.
  - It never copies the exception message. Only a validated JSON pointer (`error.at`), a validated rule code and an HTTP status reach the page.
- `showFailure()` renders the note:
  - It is a `role="status"`, `aria-live="polite"` region. The region is inserted empty and filled 60 ms later, so screen readers announce it.
  - It shows a Spanish block (`lang="es"`) and an English block (`lang="en"`), plus "Autores · Authors: <path> (<code>)".
  - Players close it with "Cerrar · Close". Otherwise it closes after its reading time: at least 20 s, or three words a second plus 5 s. Hovering or focusing it pauses the timer.
  - It never takes focus, so movement keys keep working.
  - It overrides the page's small uppercase `p` style, so its sentences are readable.
- `src/main.ts`:
  - Load failures and mount failures are recorded and logged to the console with the original error, for authors.
  - `startsWalking(params, mounted)` starts walking for `?play`, for any `?pilot=` link and for a mounted encounter. A failed encounter therefore starts at the ordinary `?play` spawn.
  - The note appears only once walking starts. The first attempt showed it immediately, so it timed out during the plaza load before anyone could read it.
  - With `?walkAudit`, the canvas carries `data-encounter="active|failed-load|failed-mount"` for audits.
- The pilot interface (`pilot.ts`) and the shared generative modules are untouched.

## Results

### Fallback with and without `&play`: `tests/gen_34.test.mjs` on the production build ([browser.json](browser.json))
- **Coverage:** 2 renderers (WebGPU, WebGL 2) × 10 failures × with and without `&play` = 40 failed launches.
  - The 8 QA_28 B5 packs: future schema, truncation, HTML, 404, wrong city, unregistered outfit, displaced counter, redirect.
  - An unknown pilot name.
  - A failed mount after validation: the crowd data returns 404, so the keeper's shared assets never arrive.
- **Behaviour:** every launch walks at the ordinary `?play` feet `[0, 0.055, 35]`, and holding W moves the player 1.36–1.44 m.
  - No conversation class, no open dialog. The prompt is the same as `?play` ("Explorar").
  - No page errors. Saves are identical to `?play`, with the seeded progression and unrelated keys unchanged and no `sectorlocal/pilot/*` key.
- **Requests:** exactly one pilot request (the failed pack), and none for the unknown name.
- **Note:**
  - polite status;
  - two Spanish and two English lines;
  - field path for schema, city, outfit and counter; `HTTP 404` for the missing pack; no path for damaged JSON or a download failure;
  - no raw exception text;
  - the close button removes it.
- **Controls:**
  - an ordinary tour launch stays in the tour with no note and no pilot requests;
  - the valid `?pilot=mercaderes` mounts (`active`) at its own spawn `[121.82, -0.01, -66.60]` with one pack request.
- **Unit tests:**
  - every case is classified;
  - an unknown name makes no network request;
  - hostile paths and codes are dropped;
  - a failed mount, whether from missing crowd assets or a failed compile, leaves the scene children and named pilot objects unchanged, adds no crowd blockers and installs no walk encounter or input suspension.

### Objects, blockers, input locks and camera, on the development server ([dev.json](dev.json))
- **Coverage:** the same 20 launches per renderer, read through the development hooks 1.5 s after walking starts.
- **Match:** all 20 match ordinary `?play` exactly on both renderers (20/20 WebGPU, 20/20 WebGL 2):
  - player feet;
  - camera position, quaternion, field of view 65 and near 0.18;
  - 629 traversal blockers, and the same count in the crowd;
  - 42 scene children and 6 lights;
  - 0 objects named `pilot`.
- **No locks or saves:** no conversation class, not paused, the walk moves 1.44–1.48 m, and no pilot saves.
- **Valid pilot, for contrast:** 631 blockers (keeper and bicycle) and 4 pilot objects.

### Launch time and bytes ([timing.json](timing.json), base and fix interleaved, 3 repeats, load 4.3–6.9)
Milliseconds to walking, or to a loaded tour (marked *tour*):

| Renderer | Launch | Base 53c6d0f | Fix c1c973b |
|---|---|---|---|
| WebGPU | `?play` | 3091 2676 2734 | 2969 2750 2724 |
| WebGPU | failed pack | 4681 4345 4352 *tour* | 3009 2690 2693 |
| WebGPU | valid pilot | 3841 3495 3609 | 3871 3471 3482 |
| WebGPU | tour | 4647 4296 4310 | 4661 4284 4312 |
| WebGL 2 | `?play` | 3590 3172 3194 | 3489 3164 3311 |
| WebGL 2 | failed pack | 5378 4963 4962 *tour* | 3513 3199 3170 |
| WebGL 2 | valid pilot | 4627 4159 4096 | 4577 4175 4160 |
| WebGL 2 | tour | 5383 5020 4940 | 5161 4964 4983 |

- A failed pack now reaches play as fast as `?play`. The ordinary, valid and tour launches are unchanged within noise.
- There were no page errors.
- The main chunk grows by 3,860 bytes raw (1,592 gzip): 1,260,301 → 1,264,161 bytes.
- No per-frame work was added; `tick()` is unchanged.

### Screenshots ([shots/](shots))
`desktop-futureSchema.jpg` (960×600) and `phone-futureSchema.jpg` (390×844, touch): the note sits below the time-of-day bar and above the player, in 15 px sentence case, with the path in monospace.

## Checks
- `npx tsc --noEmit` passes.
- `node --test tests/gen_*.test.mjs`: 139 pass, 1 pre-existing skip (GNM_INPUT).
- `node --test tests/gen_34.test.mjs`:
  - 4/4 on c1c973b, run serially (about 3.5 minutes for 46 production page loads);
  - 4/4 on f739a5e, one browser per renderer in parallel (2:07).
- `npm test` ([tests.txt](tests.txt)):
  - **Run 1 (c1c973b):** 684 pass, 2 fail, 1 cancelled. The gen_34 browser study hit its 15-minute limit beside the rest of the suite. Also failing: the known debug-menu load timeout and the riding frame-interval flake.
  - **Run 2 (f739a5e):** 685 pass, 1 pre-existing skip, 2 fail. Both failures are the keyboard riding frame-interval check (19.9 and 19.8 ms against about 16.65 ms). gen_34 and the debug menu pass.
  - **Riding alone:** passes 4/4, alternating fix and base 53c6d0f, at load 2.9–7.9. It never loads the pilot.
- `python3 tasks/dispatch.py scope GEN_34` and `python3 tasks/check.py` pass before and after each commit.

## Failures and reruns during development
- **First browser run:** the note appeared during the plaza load and expired before walking started, which is a real defect. Fixed by showing the note when walking starts.
- **Test harness defects, all fixed:**
  - a `code` locator waited 30 s while absent;
  - the residents route missed the hashed file name, so the "failed mount" case mounted successfully at the pilot spawn;
  - a wall-clock movement ratio against the control flaked, because the WebGL 2 control was compiling. Replaced with absolute bounds.
- **Development probe defects, fixed:**
  - the feet axes were read out of order;
  - the residents route also blocked the module import (`?import&url`);
  - one wrong expectation: crowd blockers share the traversal list.
- **Full-suite timeout:** the serial gen_34 browser study took more than 15 minutes in the full suite (npm test run 1). Fixed in f739a5e with one browser per renderer and a 30-minute limit. A first parallel attempt shared one browser, and the keyboard reached only the focused page (moved 0 m), so each renderer now has its own browser.
- The earlier probe runs are scratch only and are not committed.

## Remaining limits
- **Portales failed mount:** a failed mount keeps the pack's display stock seed on the shop frontage, because `plazaScene` builds before the mount. The seed is 7 for Mercaderes and night, which is the default parcel seed, so nothing changes. For Portales (seed 8) the frontage keeps the Portales stock after a failed mount. Undoing it needs a plaza rebuild or a frontage swap (GEN_32 and SL_01 territory).
- **Mount hang:** a mount that never settles (crowd assets that never load and never fail) still holds walking, as before. With `?pilot` the walk starts only after the crowd loads or fails. A timeout needs a cancel handle from `pilot.mount`, which is SL_01's file.
- **Note position:** the note covers the upper centre of the view for 20 s unless dismissed. It does not cover the HUD buttons at the tested sizes; other aspect ratios were not checked.
- **Coverage:** headless Chrome only. Screen reader announcement was checked through ARIA attributes, not with VoiceOver or NVDA.
- **Coordination:** `src/main.ts` now imports `launchRecovery`. If SL_01 changes the `pilot()` call site, the merge touches the same lines.
