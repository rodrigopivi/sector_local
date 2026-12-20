# QA_21 — Bicycle acceptance

[Current ride report](combined.md) · [Route checker](check.mjs)

## Earlier VEH_03 evidence from Iris, commit 8f6dd3e

Three scripted rides on both renderers, ridden through the game's own input. All results are from headless Chrome with SwiftShader on the Vite dev server; nothing here was run on a device.

## How the rides are driven

- **`plan.mjs`** plans each route with A* over the game's walkable floor (`groundSampler`) and colliders (`createTraversal`), on a 0.5 m grid.
  - The bicycle footprint keeps 0.85 m from colliders, narrowed to 0.55 m only where a leg needs it (the plaza exit at (44, −44) and the Zela end).
  - Kerbs of 0.11 m or less are allowed and marked, so the autopilot slows below the 2.5 m/s kerb speed.
  - The path is thinned to waypoints, and every sample of a shortcut keeps the full 0.85 m clearance.
  - The result is written to `routes.json`.
- **`rides.mjs`** places the player beside the route's parked bicycle through the dev-only walk hook, then presses E.
  - An in-page autopilot rides the route with the real keys: W/S for pace, Shift to sprint on the street's straights, and A/D pulse-width modulated by pure pursuit.
  - It steers at a point on the path 3 m + 0.4 s ahead.
  - It aims for the VEH_03 speeds, cruising with W held and sprinting on the street. It brakes early enough for corners, kerbs and the route's end, looking one braking distance ahead.
  - Every frame of `bikeState()` is recorded. Tyre contacts are audited against the floor and the colliders, excluding the ridden bicycle's own home slot.
  - Stills are taken at the mount, at speed and during a lean. Perf is sampled at speed.
  - Run with `node tasks/evidence/QA_21/rides.mjs [gpu|gl|both] [plaza|street|garden|all]`.

Routes:
- **Around the main plaza:** `plaza-north-b`, a 294 m loop of the perimeter walks.
- **Down Calle San Francisco:** `plaza-north-lamp`. It leaves the plaza over a kerb, runs up the side street over a second kerb into the street, then follows the centre of Calle San Francisco to the Zela crossing: 431 m.
- **Into the San Francisco garden:** `sf-zela-a`, from the Zela entry into the garden circuit: 130 m.

## Results

| Route | Renderer | Ridden | Top km/h | Deepest lean (rad) | Stops | Recoveries | Contacts off floor / in colliders | Frame ms | CPU ms at speed | Draws at speed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Into the San Francisco garden | WebGL 2 | 126.2 / 130.5 m in 21.5 s | 28.8 | 0.52 | none | 0 | 0 / 0 | 16.77 | 6.65 | 273 |
| Around the main plaza | WebGL 2 | 299.3 / 294.2 m in 49.5 s | 28.9 | 0.51 | kerb 1, wall 2 | 0 | 0 / 0 | 16.67 | 8.51 | 479 |
| Down Calle San Francisco | WebGL 2 | 428.7 / 431 m in 50.6 s | 33.7 | 0.49 | none | 0 | 0 / 0 | 16.68 | 8.07 | 451 |
| Into the San Francisco garden | WebGPU | 126.1 / 130.5 m in 21.4 s | 28.8 | 0.52 | none | 0 | 0 / 0 | 16.71 | 6.57 | 273 |
| Around the main plaza | WebGPU | 299.6 / 294.2 m in 51.5 s | 28.9 | 0.51 | kerb 1, wall 3, stairs 1 | 0 | 0 / 0 | 16.66 | 8.81 | 479 |
| Down Calle San Francisco | WebGPU | 428.7 / 431 m in 50.7 s | 33.7 | 0.48 | none | 0 | 0 / 0 | 16.66 | 8.41 | 451 |

All six rides finished with no page errors. No tyre contact left the walkable floor or entered a collider in any frame (about 1,400–3,200 frames per ride).

### Speed against the VEH_03 targets

VEH_03 raised the speeds after the owner's second play test. Rerun at the new speeds, the routes take 21–51 s; at the VEH_01 speeds they took 32–74 s.

| Where | VEH_03 target | Measured |
| --- | --- | --- |
| Paving, cruise | 8 m/s (29 km/h) | 8.0 m/s in the main plaza and the garden |
| Cobbles, sprint | 11 m/s × 0.85 = 9.35 m/s | 9.35 m/s, holding on the Calle San Francisco cobbles |
| Paving, full sprint | 11 m/s (40 km/h) | Not on these routes: the street sprint is on cobbles. VEH_03's game run reached 37 km/h on the north walk before the plaza ran out, and `tests/bicycle.test.mjs` covers 11 m/s. |

Traces are in `results/<gpu|gl>-<route>-trace.csv`, at 10 Hz, with position, yaw, speed, lean, steer, cadence, standing, surface and stop reason.

### Stops

All stops below were glancing contacts. The bicycle slid off and rode on, with no recovery, and no tyre contact ever left the floor or entered a collider.

- **Main plaza, both renderers:** two or three glancing wall contacts at 5.7–7.5 m/s, and one kerb clipped at about 7.8 m/s (around (43, 15)).
  - The cause is the autopilot's line-holding at 8 m/s. Its on/off steering wanders up to about 1 m off the path. A gentler, speed-scaled steering gain was tried and wedged the bicycle instead, so it was reverted.
  - The bicycle's response is correct: it slides along the obstacle and slows.
  - The WebGPU ride also had one `stairs` stop.
- **Street and garden:** no stops on either renderer.

### Frame time and draws

The frame interval is about 16.7 ms throughout on both renderers, holding the 60 Hz pacer. At speed, main-thread CPU is:
- 8.1–8.8 ms in the main plaza and on the street, with 451–479 draws;
- 6.6 ms in the garden, with 273 draws.

### Stills

`results/<gpu|gl>-<route>-mount.jpg`, `-speed.jpg` and `-lean.jpg`.

## Found and fixed during this card

The first rides, at the VEH_01 speeds, passed on 2026-12-19 after VEH_02. The owner's second play test then led to VEH_03 (faster, smoother sprint), and these results are the rerun after it.

They found two bugs, both fixed in **VEH_02**:
- **Lamp bicycles stuck:** the three main-plaza bicycles parked against lamps could not be ridden away.
- **Parked copy left behind:** since CORE_13, the parked copy of a ridden bicycle stayed drawn at home.

## Earlier handoff

- **Device check:** requested from the owner on 2026-12-19. The result will be recorded here.
- **Mercaderes:** ride it once the street's bicycle routing is agreed with ENV_55/ENV_56.
