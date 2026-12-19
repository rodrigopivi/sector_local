# CORE_13 — Bicycle controls, camera and integration

Milestone: A3
Depends on: ANIM_09
Priority: required
Owner: iris
Writes: src/walk.ts, src/input.ts, src/follow.ts, src/main.ts, src/rideControl.ts, src/style.css, src/debug/index.ts, src/debug/hooks.ts, src/debug/README.md, tests/debug.test.mjs, tests/follow.test.mjs, tests/riding.integration.test.mjs, tasks/evidence/CORE_13
Blocked by: none

## Outcome

Controls:
- **Keyboard:** E mounts or dismounts near a bike, with a prompt. W pedals, S brakes, A and D steer, Shift sprints.
- **Touch:** the stick uses the same mapping, plus a brake button.

Camera: when riding, the follow camera uses a longer boom, a lower pitch and speed-based field-of-view easing. It keeps the existing occlusion handling.

Safe dismount: pause, reduced motion and debug teleports dismount the rider safely. Saved progression is untouched.

Debug: a Bici teleport, a speed readout, and `mount()` and `bikeState()` in the debug API.

## Acceptance

- [x] Keyboard and touch tested in the browser on both renderers.
- [x] The rider cannot leave the walkable floor or pass through colliders.
- [x] Frame time stays within the current budget while riding.

## Evidence and handoff

Done by Iris; merged in 588516b. See `tasks/evidence/CORE_13/README.md`.

- **New:** `src/rideControl.ts` owns the parked bicycles during Caminar: get on, ride, get off, park.
  - A bicycle's parked collider leaves the walker's blocks while it is ridden.
  - When the rider gets off, it returns as the VEH_01 `footprint()` where the bicycle stopped.
  - Teleports and leaving Caminar park the bicycle where it stands first.
- **Controls:**
  - **Keyboard:** E gets on (with a prompt) and off once braked under 0.6 m/s. W pedals, S brakes, A/D steer, Shift sprints.
  - **Touch:** the stick maps the same way; **Frenar** replaces **Saltar**, and Explorar reads **Subir** or **Bajarse**.
- **Camera (`follow.ts` `RIDE`):** a 4.6 m boom, a flatter pitch, a yaw that trails the heading (a manual look holds for 1.5 s), and a field of view that widens up to +9° with speed. Reduced motion keeps the field of view fixed. Occlusion handling is unchanged.
- **Debug:** a **Bici** place, a Bicicleta state row, a `bici` perf line, and `mount()`, `dismount()` and `bikeState()`.

Tests (headless Chrome with SwiftShader, not a device):
- `tests/riding.integration.test.mjs`, 3/3:
  - keyboard on WebGPU and on WebGL 2;
  - touch with reduced motion on WebGL 2.
- Every recorded frame's tyre contacts are on the walkable floor and outside every collider.
- Pause freezes the ride exactly.
- **Frame time:** riding versus walking the same walk is 16.7 / 16.7 ms on both renderers. Riding adds about 0.8 ms of CPU and about 20 draw calls.
- `tests/follow.test.mjs` has 2 new tests, and the `debug.test.mjs` places include `bici`.
- **Full serial suite:** 516/516 after the build.

Not changed: `src/input.ts` and `src/main.ts`; progression and saves.

Handoff to QA_21:
- Ride the plazas and San Francisco on a device.
- Add a Mercaderes ride once ENV_55 lands; bike routing there is agreed with codex.
- Known: pedalling cancels a backward roll only slowly (VEH_01 finding).
