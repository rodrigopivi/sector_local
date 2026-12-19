# QA_21 — Bicycle acceptance: evidence

Three scripted rides on both renderers, ridden through the game's own input. All results are from headless Chrome with SwiftShader on the Vite dev server; nothing here was run on a device.

## How the rides are driven

- **`plan.mjs`** plans each route with A* over the game's walkable floor (`groundSampler`) and colliders (`createTraversal`), on a 0.5 m grid.
  - The bicycle footprint keeps 0.85 m from colliders, narrowed to 0.55 m only where a leg needs it (the plaza exit at (44, −44) and the Zela end).
  - Kerbs of 0.11 m or less are allowed and marked, so the autopilot slows below the 2.5 m/s kerb speed.
  - The result is written to `routes.json`.
- **`rides.mjs`** places the player beside the route's parked bicycle through the dev-only walk hook, then presses E.
  - An in-page autopilot rides the route with the real keys: W/S for pace, Shift to sprint on straights, and A/D pulse-width modulated by pure pursuit.
  - Every frame of `bikeState()` is recorded. Tyre contacts are audited against the floor and the colliders, excluding the ridden bicycle's own home slot.
  - Stills are taken at the mount, at speed and in the deepest lean. Perf is sampled at speed.
  - Run with `node tasks/evidence/QA_21/rides.mjs [gpu|gl|both] [plaza|street|garden|all]`.

Routes:
- **Around the main plaza:** `plaza-north-b`, a 294 m loop of the perimeter walks.
- **Down Calle San Francisco:** `plaza-north-lamp`. It leaves the plaza over a kerb, runs up the side street over a second kerb into the street, then follows the centre of Calle San Francisco to the Zela crossing: 431 m.
- **Into the San Francisco garden:** `sf-zela-a`, from the Zela entry into the garden circuit: 130 m.

## Results

| Route | Renderer | Ridden | Top km/h | Deepest lean (rad) | Stops | Recoveries | Contacts off floor / in colliders | Frame ms | CPU ms at speed | Draws at speed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Into the San Francisco garden | WebGL 2 | 128.8 / 130.4 m in 32.5 s | 17.3 | 0.51 | none | 0 | 0 / 0 | 16.72 | 6.07 | 268 |
| Around the main plaza | WebGL 2 | 290.5 / 293.8 m in 70.8 s | 17.3 | 0.46 | wall 1 | 0 | 0 / 0 | 16.67 | 8.62 | 471 |
| Down Calle San Francisco | WebGL 2 | 429.1 / 431 m in 73.7 s | 22.8 | 0.48 | stairs 1 | 0 | 0 / 0 | 16.69 | 8.58 | 443 |
| Into the San Francisco garden | WebGPU | 128.8 / 130.4 m in 32.5 s | 17.3 | 0.51 | none | 0 | 0 / 0 | 16.7 | 6.74 | 268 |
| Around the main plaza | WebGPU | 290 / 293.8 m in 67.4 s | 17.3 | 0.46 | none | 0 | 0 / 0 | 16.67 | 9.06 | 471 |
| Down Calle San Francisco | WebGPU | 429.1 / 431 m in 73.6 s | 22.8 | 0.49 | stairs 1 | 0 | 0 / 0 | 16.67 | 8.77 | 442 |

All six rides finished with no page errors. No tyre contact left the walkable floor or entered a collider in any frame (about 2,000–4,500 frames per ride).

### Speed against the VEH_01 targets

| Where | VEH_01 target | Measured |
| --- | --- | --- |
| Paving, cruise | 4.8 m/s (17.3 km/h) | 4.80 m/s on both plaza and garden routes |
| Cobbles, sprint | 7.2 m/s × 0.85 comfort = 6.12 m/s | 6.12 m/s, holding on the Calle San Francisco cobbles; 6.33 m/s peak on a paving crossing |
| Paving, full sprint | 7.2 m/s (26 km/h) | Not reached: no paving straight on these routes is long enough. The sprint target on open paving is covered by `tests/bicycle.test.mjs` (VEH_01). |

Traces are in `results/<gpu|gl>-<route>-trace.csv`, at 10 Hz, with position, yaw, speed, lean, steer, cadence, standing, surface and stop reason.

### Stops

- **Street, both renderers, "stairs":** the route ends at the Zela crossing in front of the atrium steps. The autopilot brakes there, and the steps stop the bicycle at walking pace, as designed.
- **Plaza, WebGL 2, one "wall":** at (−41.4, 13.3) the autopilot drifted into the west lamp's parked bicycle at 4.8 m/s. The wall slide took the speed to 0.4 m/s and the ride carried on with no recovery. This is a correct collision response to autopilot drift, not a bug.

### Frame time and draws

The frame interval is about 16.7 ms throughout on both renderers, holding the 60 Hz pacer. At speed, main-thread CPU is 8.6–9.1 ms in the main plaza and on the street, and 6.1–6.7 ms in the garden. Draws are 442–471 and 268 respectively.

### Stills

`results/<gpu|gl>-<route>-mount.jpg`, `-speed.jpg` and `-lean.jpg`.

## Found and fixed during this card

The first rides found two bugs, both fixed in **VEH_02** before these results were taken:
- **Lamp bicycles stuck:** the three main-plaza bicycles parked against lamps could not be ridden away.
- **Parked copy left behind:** since CORE_13, the parked copy of a ridden bicycle stayed drawn at home.

## Still to do

- **Device check:** requested from the owner on 2026-12-19. The result will be recorded here.
- **Mercaderes:** ride it once the street's bicycle routing is agreed with ENV_55/ENV_56.
