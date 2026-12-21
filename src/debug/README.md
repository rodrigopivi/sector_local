# Development debug toolkit

These tools exist only on the Vite development server (`npm run dev`). Production builds do not contain them. `src/main.ts` loads `./debug` inside `if(import.meta.env.DEV){…}`, and `src/walk.ts` registers its hook inside `if(import.meta.env.DEV)registerWalk(…)`. Vite replaces `import.meta.env.DEV` with `false` in `vite build`, and Rollup then removes both blocks, the dynamic import and this whole directory. The QA_04 evidence shows the production output is byte-identical to the base commit.

The toolkit loads only for the plaza view. The `?calibration` and `?sunrise` views do not load it.

## Menu

Press the **backtick** key (`` ` ``, `Backquote`) to open or close the menu. **Esc** also closes it. Both work only without Ctrl, Alt or Meta. The menu is in Spanish:

| Section | Controls |
| --- | --- |
| Parte | Jump to Parts 1–5, **Reintentar** (retry the Part), **Nueva partida** (new game). |
| Lugares | Move to **Pasaje de la Catedral**, **Calle Santa Catalina**, **Monasterio de Santa Catalina**, **Calle San Francisco**, **Plaza San Francisco** or **Bici** (between the two parked bicycles on the Plaza de Armas north walk, both in reach of **E**) after the same placement check. Progression is unchanged. A teleport while riding parks the bicycle where it stands and puts the protagonist on foot first. |
| Estado | Part, objective, inventory, seals, mood and location. While riding, a **Bicicleta** row shows the phase, speed in km/h, cadence in rpm and the surface. The location reads `provisional`, `verificada` or `no disponible` with a reason. |
| Herramientas | **Modo dios**, **Rendimiento (FPS)** and **Colisionadores**. |

While the menu is open:

- Opening it releases every held game action, the joystick and any pending pointer-lock click. It exits pointer lock and moves focus to the current Part button. Closing it releases again and returns focus to where it was.
- A window keydown listener in the capture phase blocks keys whose target is outside the menu. Keys aimed at the menu stop at the panel. Key releases always pass through, so nothing stays held.
- Pointer, mouse, click, wheel, context-menu and touch-start events outside the menu are blocked. That blocks canvas look, pointer lock, the touch joystick and the HUD buttons.
- The menu will not open while the pause dialog is open. While the menu is open, **P** and the pause button are blocked, so a pause cannot start.
- Repeated backtick presses (`e.repeat`) are ignored.

The game keeps rendering while the menu is open, so overlays and timing stay live.

## Part navigation

The toolkit runs its own CORE_04 session: `createProgression({storage: memoryStorage(), config: {storageKey: 'sector-zone-arequipa/progression/debug'}})`. Storage is a `Map` in memory. Debug jumps, retries and resets never read or write `localStorage` and never touch the player's checkpoint at `sector-zone-arequipa/progression`. No game code consumes progression yet, so this session is the only one running.

After each jump, retry or reset, the toolkit checks the Part's spawn with `checkPlacement` before moving the player. The spawn must pass three checks:

- it is not below the pavement;
- it is at least the capsule radius from every collider built by `createTraversal(estimates.bays, estimates.floor)`;
- its height matches the traversal floor.

If any check fails, only the progression state changes, and the menu shows the reason. With the current CORE_04 spawns, Parts 1–4 teleport. Part 5 is refused with `below-ground` because the ENV_09 tunnels do not exist yet. All spawns are still `verified: false` and are shown as `provisional`.

A teleport calls the walk hook's `place(x, z, yaw)`. It starts walk mode if needed, releases input, exits pointer lock, creates a fresh traversal at the point, resets the protagonist pose and aligns both character and camera to `yaw`.

## God mode

`godMode()` is a flag plus a gate contract for future health and damage systems:

```ts
interface DamageGate { readonly id: string; setInvulnerable(on: boolean): void }
const detach = window.__aqpDebug.attachDamageGate({ id: 'player-health', setInvulnerable: on => health.invulnerable = on })
```

A gate receives the current state as soon as it attaches. It receives `false` when it detaches. `state().god` reports `{enabled, protecting, gates}`. `protecting` is true only when god mode is on **and** at least one gate is attached. Until PLAY_* adds health, the menu says *Activado sin efecto*. Health systems must attach in development code only, for example inside their own `import.meta.env.DEV` block. Production code must not import `src/debug`.

## Performance overlay

Without changing `tick()`, the DEV block in `main.ts` wraps `walk.advance` and `lighting.render`. These run exactly once for each rendered frame. `frame(now, cost)` records the interval between frames and the main-thread time from `advance` to the end of `render`. That time is CPU only, not GPU time.

- The data lives in fixed 240-sample ring buffers. Recording a frame never allocates.
- The HUD text refreshes every 500 ms. It shows fps, mean, p95 and worst frame time, CPU mean and p95, plus `renderer.info` draw calls, triangles, geometries and textures. It also shows drawing-buffer size, pixel ratio, paving quality and reflections mode.
- A gap of more than 1 s, such as a pause or a hidden tab, resets the history.
- While riding, a `bici` line adds speed, cadence and surface.
- The draw-call and triangle counts are what Three's `renderer.info.render` reports for its most recent pass. They are not a full-frame total.

## Collider overlay

Colliders are drawn as `LineSegments` box edges. The live `player.blocks` are used while walking. Otherwise the overlay uses `collisionLayout(estimates.bays, estimates.floor).blocks`, the same function `createTraversal` uses. Corners use the traversal transform: a local corner (u, v) is at (x + c·u + s·v, z + c·v − s·u).

- Red marks walls whose `top` is unbounded, drawn 4 m tall.
- Amber marks props the player can land on, drawn up to their `top`.

Before each render, the overlay checks the live traversal and its active collision floor. It rebuilds when either changes, including on portal stairs. Jump height does not switch floors. It is added to the scene when shown, and hiding it removes it and disposes both geometries and materials. Physics never sees it. It casts no shadow and writes no depth.

## Test API: `window.__aqpDebug`

The API exists only in development. Every method runs synchronously.

| Member | Result |
| --- | --- |
| `version` | `1` |
| `state()` | A JSON snapshot with no timing data. Two snapshots of the same state are equal. Fields: `menu.open`; `progression` (`part`, `objective`, `inventory`, `seals`, `mood`, `triggers`, `complete`, `storage: 'memory'`); `location` (`spawn`, `verified`, `note`, `placeable`, `reason`); `player` (`{x,y,z,yaw,airborne}` rounded to 0.1 mm, or `null`); `walking`; `paused`; `god`; `colliders` (`{visible, count}`); `perf.visible`; `renderer` (`backend`, `paving`, `reflections`). |
| `perf()` | Frame summary plus `backend`, `drawCalls`, `triangles`, `geometries`, `textures`, `width`, `height`, `pixelRatio`, `measuring`, and `headless` (taken from `navigator.webdriver`). |
| `open()` / `close()` / `toggle()` | Menu control. `open()` returns `false` while paused. |
| `jump(part)` | `{part, placed, placement}`. Throws `RangeError` for anything but 1–5. |
| `go(place)` | `{place, placed, placement}` for `'pasaje'`, `'catalina'`, `'monasterio'`, `'calle'`, `'plaza'` or `'bici'` (`PLACES`). Riding stops first. Throws `RangeError` for anything else. |
| `mount()` | Starts getting on the nearest parked bicycle in reach, as **E** does. Returns `true` if the mount began. |
| `dismount()` | `'ok'` (getting off), `'moving'` (brake first: under 0.6 m/s, off the saddle with a foot down), or `'none'` (not riding). |
| `bikeState()` | `null` on foot, otherwise `{bike, phase, x, y, z, yaw, speed, steer, lean, cadence, standing, footDown, surface, stopped}`; `phase` is `mounting`, `riding` or `dismounting`, `speed` is m/s and `cadence` rpm. |
| `retry()` / `reset()` | Restart the current Part, or start a new game in Part 1. Each places the player when it can. |
| `dispatch(event)` | Sends a validated CORE_04 story event to the debug session. Returns `{status, reason, part}`. |
| `setGod(on)` / `setPerf(on)` / `setColliders(on)` | Turn a tool on or off. |
| `attachDamageGate(gate)` | Returns `detach`. |
| `defaults()` | Closes the menu and turns every tool off. Progression is left as it is. |
| `counts()` | `{opened, closed, jumps, teleports, keysBlocked, pointersBlocked}`. |
| `frame(now, cost)` | Used by `main.ts`. Tests should not call it. |
| `dispose()` | Aborts every listener the toolkit added (one `AbortController`), hides the overlays, and removes the DOM and the global. |

A second `installDebug` call, for example after a hot reload, disposes the first instance. The toolkit starts no `requestAnimationFrame`, timer or interval of its own, and it adds no gameplay state beyond its isolated progression session.

### Example

```js
await page.goto(devUrl + '?play')
await page.waitForFunction(() => window.__aqpDebug?.state().walking)
const r = await page.evaluate(() => window.__aqpDebug.jump(3))  // {placed: true}
const s = await page.evaluate(() => window.__aqpDebug.state())   // s.player ≈ Part 3 spawn
await page.evaluate(() => window.__aqpDebug.defaults())
```
