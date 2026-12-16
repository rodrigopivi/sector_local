# QA_04 • Add debug tools

Owner iris • Branch `agent/qa_04-iris` • Base e97f485 • Code commit 085867c • 2026-12-16

## Delivered

`src/debug/` holds a development-only toolkit. The [API documentation](../../../src/debug/README.md) covers the menu, input isolation, the god-mode contract, the frame timing and `window.__aqpDebug`.

| File | Role |
| --- | --- |
| `index.ts` | `installDebug`: menu, input guard, Part navigation, HUD, test API and `dispose` |
| `hooks.ts` | `registerWalk` / `walkHook`: the only channel into `walk.ts` |
| `placement.ts` | `checkPlacement` against live traversal floors and colliders |
| `colliders.ts` | Edge overlay built from traversal `Block`s, with full disposal |
| `god.ts` | God-mode flag and `DamageGate` contract |
| `stats.ts` | Fixed ring-buffer frame statistics, no allocation per frame |
| `storage.ts` | In-memory `StorageLike` for the isolated progression session |
| `labels.ts` | Spanish labels |

The integration adds lines only:

- **`src/main.ts` (+18 lines):** one `if(import.meta.env.DEV){…}` block. It dynamically imports `./debug`, installs the toolkit, and wraps `walk.advance` and `lighting.render` to time frames. `tick()` is unchanged.
- **`src/walk.ts` (+20 lines):** one `if(import.meta.env.DEV)registerWalk({player, release, place})` block before the unchanged return. `place` reuses `createTraversal`, `followCamera`, `clear` and `advance`. It changes no gait, camera or physics code.

Also delivered: `tests/debug.test.mjs` with 11 tests, and in this directory `capture.mjs`, `production.json`, `perf.json`, `screens/` and the test logs.

## Acceptance

**1. Use each tool and reset state twice without duplicate listeners or events.** These run in `tests/debug.test.mjs` tests 9–11, in real headless Chrome against the Vite dev server:

- **Coverage:** the default renderer test ran on WebGPU and the forced fallback ran on WebGL 2. Each does two full rounds:
  - **Menu:** open with the backtick, and Escape closes it without leaving walk mode.
  - **Isolation while open:** W, Shift, D, Space, E, P and C (with focus inside and outside the menu) plus a canvas click cause **no movement**, emit **no `plaza-action` events**, take no pointer lock and open no pause.
  - **Part jumps:** each of Parts 1–5 through its button. Parts 1–4 land exactly on their spawn (±0.1 mm). Part 5 reports *no disponible* and does not move the player.
  - **Retry and new game.**
  - **Story events:** valid, duplicate and raw-input events (raw input is refused as `malformed`).
  - **God mode:** the flag reads *sin efecto*. A fake gate makes it `protecting`, and detaching it ends that.
  - **Perf HUD:** frames are counted.
  - **Colliders:** 189 traversal blocks are drawn. `renderer.info.memory.geometries` returns to exactly its prior value after hiding.
  - **`defaults()`.**
- **Listeners:** the count of window and document listeners, including those removed through an `AbortSignal`, is identical after each round. `dispose()` removes exactly the toolkit's 10 listeners.
- **Events:** after closing the menu, one W press yields exactly `['forward+','forward-']` and the player walks.
- **No stuck input:**
  - The position holds still after release.
  - Holding W while opening the menu and releasing it while open leaves nothing held.
  - The pause dialog keeps priority over the menu.
- **No checkpoint changes:** a player checkpoint is seeded in `localStorage` before load. After both rounds, the full `localStorage` and `sessionStorage` contents are byte-identical.
- **Repeatability:** `jump(3)` → `state()` equals `reset()`, then `jump(3)` → `state()`.
- **After `dispose()`:** the menu, HUD, style and global are gone, the backtick does nothing, and walking still works.
- **Touch and reduced motion:** emulated with `isMobile`, `hasTouch` and `reducedMotion: 'reduce'`. Two rounds run real CDP touch drags on the joystick. The player walks with the menu closed and is blocked with it open. Jumps work, and the 30 fps touch pacing is visible in `perf()`.
- **Errors:** zero page errors or console errors in every browser test.

**2. Production bundle and runtime expose neither menu nor test hooks.**

- **Byte-identical build:** [production.json](production.json). `capture.mjs` builds the base e97f485 and this branch with the normal `vite build`. All **28 output files are byte-identical**, including main chunk `assets/index-jq42Kvto.js`, sha256 `57f6c0ee…`. So the toolkit, the walk hook, the frame wrappers and the backtick shortcut add nothing to production.
- **Clean scan:** a scan for `__aqpDebug`, `aqp-debug`, `Depuración`, `installDebug`, `debug-colliders`, `registerWalk`, `progression/debug`, `Backquote` and `Modo dios` finds 0 hits.
- **Test 8:** it builds in a child process with no `NODE_ENV`, like `npm run build`, then scans the output and file names. It serves the result with `vite preview` and checks:
  - the backtick opens nothing;
  - there is no `__aqpDebug` and no debug-named global;
  - W still walks;
  - there are no errors.
- **Test 7:** a static check that `main.ts` reaches `./debug` only through the dynamic import inside the DEV block, and `walk.ts` calls `registerWalk` only behind `import.meta.env.DEV`.

## Checks

| Command | Result |
| --- | --- |
| `npm ci` | OK, own worktree |
| `node --test tests/debug.test.mjs` | 11/11 pass ([log](focused-test.txt)) |
| `npm test` | 194/194 pass ([summary](npm-test-summary.txt)) |
| `python3 tasks/check.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope QA_04`, before and after each commit | in scope |

Mutation check: each change was applied alone, and the sources were then restored byte-for-byte. Every one makes the targeted tests fail:

| Mutation | Result |
| --- | --- |
| Remove the capture-phase key block | the default-renderer test fails |
| Skip collider geometry disposal | the overlay unit test and the browser test fail |
| Do not abort listeners on dispose | the listener count fails |
| Replace the DEV guard in `main.ts` with `true` | the production test and the static test fail |

## Performance observations (headless only)

From [perf.json](perf.json). Headless Chrome 159 with SwiftShader allowed, on the development Mac. rAF caps the rate at 60 Hz. **These are not physical hardware measurements.** The QA_05 laptop and phone targets still need real devices.

| Session | fps | mean / p95 / worst frame ms | CPU mean / p95 ms | draw calls |
| --- | --- | --- | --- | --- |
| WebGPU, idle, tools off | 60.0 | 16.67 / 18.5 / 19.5 | 2.69 / 4.1 | 127 |
| WebGPU, colliders on | 60.0 | 16.67 / 17.5 / 18.6 | 2.53 / 2.9 | 129 |
| WebGL 2, idle, tools off | 60.0 | 16.66 / 18.1 / 19.6 | 2.42 / 3.6 | 127 |
| WebGL 2, colliders on | 60.0 | 16.67 / 17.3 / 19.1 | 2.56 / 3.2 | 129 |
| Touch 844×390, reduced motion | 30.0 | 33.34 / 37.2 / 38.5 | 4.18 / 6.9 | 129 |

- The collider overlay costs two draw calls (walls and props) and no measurable frame time here.
- CPU time is main-thread time from `walk.advance` to the end of `lighting.render`. It excludes GPU completion.
- The menu screenshot shows a 190 ms worst frame right after a teleport into the nave. That is a first-view hitch from culling and the shadow update, not steady state. The history resets after any gap over 1 s.
- The toolkit adds no animation loop. With the HUD off, its per-frame work is two `performance.now()` calls and a few comparisons.

## Screenshots

All are 1280×720 (touch: 844×390) on the dev server. Matching pairs exist for `webgpu-` and `webgl2-`:

- `colliders-part1`: red walls and amber props at the Part 1 spawn, with the perf HUD.
- `menu-part3-nave`: the menu after jumping into the nave.
- `menu-part5-unavailable`: the Part 5 state with *no disponible · Túneles sin construir (ENV_09)*.
- `menu-god-flag`: god mode enabled with no gate, shown as *Activado sin efecto*.
- `perf-hud`: the timing HUD with the menu closed.

`touch-menu-reduced-motion` shows the menu over the touch layout.

Regenerate everything with `node tasks/evidence/QA_04/capture.mjs [base-sha]`. Scratch builds go to `qa-output/QA_04/evidence`.

## Limitations

- **Dev server only:** the toolkit is not in `vite preview` or `dist`, so QA hooks need `npm run dev` or Vite's `createServer`. A separate debug build mode was not added.
- **Isolated progression:** the debug session is separate. No game code consumes CORE_04 yet, so the jumps change the debug state and the player position only. Lighting mood, story UI and encounters do not follow the Part. When STORY or PLAY integrate progression, the debug menu should drive their session through a memory-storage instance supplied by the integrator.
- **Provisional spawns:** they come from CORE_04 and are all unverified. Part 5 cannot teleport until ENV_09 exists.
- **God mode:** a flag plus a contract only. No health system exists to protect.
- **Touch:** touch devices have no backtick key. There, the menu opens only through `window.__aqpDebug.open()`.
- **Draw counts:** `drawCalls` and `triangles` come from Three's last render pass, not a full-frame total. GPU time is not measured.
- **Headless only:** all browser results are headless Chrome on one machine. Safari, Firefox and physical devices were not run.

## Combined review against main 9aed6c8

The [original WebGPU capture](screens/webgpu-menu-part3-nave.png) shows the character facing sideways after the Part 3 jump. In the [combined capture](screens/combined-menu-part3-nave.png) he faces along the camera heading. Both use the same 1280 × 720 nave view and lighting. The new PNG adds 700,485 evidence bytes. Three-second headless WebGPU samples averaged 16.66 ms both with and without the overlay, too short to infer a hardware performance bound.

The toolkit now reads the active floor when traversal changes the contents of its block array. The regression walks up and down through the collision switch at each portal, checks elevation and vertex counts, and checks that previous geometry is removed. Browser tests check the character heading for every Part jump. Tests use the shared portal dimensions introduced since the original branch point.
