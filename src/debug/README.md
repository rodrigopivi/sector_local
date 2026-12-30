# Development debug toolkit

These tools exist only on the Vite development server (`npm run dev`). Production builds do not contain them. `src/main.ts` loads `./debug` inside `if(import.meta.env.DEV){…}`, and `src/walk.ts` registers its hook inside `if(import.meta.env.DEV)registerWalk(…)`. Vite replaces `import.meta.env.DEV` with `false` in `vite build`, and Rollup then removes both blocks, the dynamic import and this whole directory. The QA_04 evidence shows the production output is byte-identical to the base commit.

## Menu

Press the **backtick** key (`` ` ``, `Backquote`) to open or close the menu. **Esc** also closes it. Both work only without Ctrl, Alt or Meta. The menu is in Spanish:

| Section | Controls |
| --- | --- |
| Lugares | Move to **Pasaje de la Catedral**, **Calle Santa Catalina**, **Monasterio de Santa Catalina**, **Calle San Francisco**, **Plaza San Francisco** or **Bici** (between the two parked bicycles on the Plaza de Armas north walk, both in reach of **E**) after a placement check. A teleport while riding parks the bicycle where it stands and puts the protagonist on foot first. |
| Estado | A **Bicicleta** row. On foot it names a bicycle within reach. While riding it shows the phase, speed in km/h, cadence in rpm and the surface. |
| Herramientas | **Modo dios**, **Rendimiento (FPS)**, **Perfil**, **Colisionadores** and **Editar**. |

The buttons of the light and the rain come and go with this menu (SL_51). In production, where this menu does not exist, the same key shows only them.

While the menu is open:

- Opening it releases every held game action, the joystick and any pending pointer-lock click. It exits pointer lock and moves focus to the first place button. Closing it releases again and returns focus to where it was.
- A window keydown listener in the capture phase blocks keys whose target is outside the menu. Keys aimed at the menu stop at the panel. Key releases always pass through, so nothing stays held.
- Pointer, mouse, click, wheel, context-menu and touch-start events outside the menu are blocked. That blocks canvas look, pointer lock, the touch joystick and the HUD buttons.
- The menu will not open while the pause dialog is open. While the menu is open, **P** and the pause button are blocked, so a pause cannot start.
- Repeated backtick presses (`e.repeat`) are ignored.

The game keeps rendering while the menu is open, so overlays and timing stay live.

## Places

The toolkit keeps no story state and never reads or writes `localStorage`. Before each move it checks the place with `checkPlacement`. The point must pass three checks:

- it is not below the pavement;
- it is at least the capsule radius from every collider built by `createTraversal(estimates.bays, estimates.floor)`;
- its height matches the traversal floor.

If any check fails, the player stays and the menu shows the reason.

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

## Profile

ENG_11. **Perfil** adds a second block to the overlay. It records nothing while it is off.

- Frame times over the last 1,200 frames: p50, p95, p99, and how many were longer than 17.5, 34, 50 and 100 ms.
- Prepared materials, geometries, textures and JavaScript memory, with the change per minute once half a minute has passed. Memory goes up and down with garbage collection, so read it over minutes. Only Chrome reports it.
- Streets in memory of the graphics chip, from what `streamSectors` reports.
- Obstacles within 5 m of the player, of all there are.
- Anything else that joins with `watch(name, read)` from `./profile`, such as the `stats` of a worker queue. Guard the call with `import.meta.env.DEV`.
- The mean cost of the overlay itself.

## Collider overlay

Colliders are drawn as `LineSegments` box edges. The live `player.blocks` are used while walking. Otherwise the overlay uses `collisionLayout(estimates.bays, estimates.floor).blocks`, the same function `createTraversal` uses. Corners use the traversal transform: a local corner (u, v) is at (x + c·u + s·v, z + c·v − s·u).

- Red marks walls whose `top` is unbounded, drawn 4 m tall.
- Amber marks props the player can land on, drawn up to their `top`.

Before each render, the overlay checks the live traversal and its active collision floor. It rebuilds when either changes, including on portal stairs. Jump height does not switch floors. It is added to the scene when shown, and hiding it removes it and disposes both geometries and materials. Physics never sees it. It casts no shadow and writes no depth.

## Editor

ENG_12. **Editar** changes the parked bicycles of both plazas, which are defined in `src/vehicles/parking.ts`. It never writes a file of the game.

1. Walk to a bicycle, open the menu and switch **Editar** on. While the menu is open, clicks in the picture belong to the editor.
2. Click a bicycle. **Mover** and **Girar** choose the handles. The fields take exact values. The box around it turns red while its place is not allowed, and letting go there puts it back and says why.
3. **Deshacer** and **Rehacer**, or Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z.
4. The text is the patch: only the bicycles and fields that changed, each with the value it replaces. Copy it or use **Descargar**. **Cargar** reads the text of the box, also in a new session, and can be undone.
5. Switching **Editar** off shows the plaza as defined. The edits wait until the page is closed, so this also compares before and after.

`node tools/generative/editor/preview.mjs FILE` checks a downloaded patch, prints the new definitions and opens a development server that has them in place of the old ones. To accept a patch, a person copies those values into `parking.ts` and runs the tests, which hold more rules than the editor (a free walk beside each bicycle, places in the furniture rows).

Refused: a wheel off the paving, another plaza, less than 5 cm to an obstacle or 12 cm to a bicycle, a value out of range, an unknown ID or field, and a patch whose old values are no longer those of the definition. A bicycle that leans on a lamp takes its place from the lamp, so only its looks can change. Getting on an edited bicycle still works from its old place, because riding reads the definitions once at the start. Use the preview to ride it.

`edits.ts` holds the patch, the checks and the history without a scene. `editor.ts` holds the picture and the handles, all owned by one `mount`.

## Test API: `window.__aqpDebug`

The API exists only in development. Every method runs synchronously.

| Member | Result |
| --- | --- |
| `version` | `2`. Version 1 also had the Parts of the older story, which MOD_20 removed |
| `state()` | A JSON snapshot with no timing data. Two snapshots of the same state are equal. Fields: `menu.open`; `player` (`{x,y,z,yaw,airborne}` rounded to 0.1 mm, or `null`); `walking`; `paused`; `god`; `colliders` (`{visible, count}`); `perf.visible`; `renderer` (`backend`, `paving`, `reflections`). |
| `perf()` | Frame summary plus `backend`, `drawCalls`, `triangles`, `geometries`, `textures`, `width`, `height`, `pixelRatio`, `measuring`, and `headless` (taken from `navigator.webdriver`). |
| `open()` / `close()` / `toggle()` | Menu control. `open()` returns `false` while paused. |
| `go(place)` | `{place, placed, placement}` for `'pasaje'`, `'catalina'`, `'monasterio'`, `'calle'`, `'plaza'` or `'bici'` (`PLACES`). Riding stops first. Throws `RangeError` for anything else. |
| `mount()` | Starts getting on the nearest parked bicycle in reach, as **E** does. Returns `true` if the mount began. |
| `dismount()` | `'ok'` (getting off), `'moving'` (brake first: under 0.6 m/s, off the saddle with a foot down), or `'none'` (not riding). |
| `bikeState()` | `null` on foot, otherwise `{bike, phase, x, y, z, yaw, speed, steer, lean, cadence, standing, footDown, surface, stopped}`; `phase` is `mounting`, `riding` or `dismounting`, `speed` is m/s and `cadence` rpm. |
| `setGod(on)` / `setPerf(on)` / `setColliders(on)` | Turn a tool on or off. |
| `setProfile(on)` | Turns the profile on or off. |
| `profile()` | The numbers of the profile as an object, also `visible` and `ownMs`. |
| `edit` | The editor: `set(on)` (a promise), `select(id?)`, `change(fields)`, `undo()`, `redo()`, `load(text)`, and to read `patch`, `selected`, `on`. `change` and `load` return `false` when refused. |
| `attachDamageGate(gate)` | Returns `detach`. |
| `defaults()` | Closes the menu and turns every tool off. |
| `counts()` | `{opened, closed, teleports, keysBlocked, pointersBlocked}`. |
| `frame(now, cost)` | Used by `main.ts`. Tests should not call it. |
| `dispose()` | Aborts every listener the toolkit added (one `AbortController`), hides the overlays, and removes the DOM and the global. |

A second `installDebug` call, for example after a hot reload, disposes the first instance. The toolkit starts no `requestAnimationFrame`, timer or interval of its own, and it adds no gameplay state.

### Example

```js
await page.goto(devUrl + '?play')
await page.waitForFunction(() => window.__aqpDebug?.state().walking)
const r = await page.evaluate(() => window.__aqpDebug.go('agustin'))  // {placed: true}
const s = await page.evaluate(() => window.__aqpDebug.state())   // s.player stands before San Agustín
await page.evaluate(() => window.__aqpDebug.defaults())
```
