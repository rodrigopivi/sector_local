# CORE_13 — Bicycle controls, camera and integration: evidence

The protagonist can now get on any parked bicycle (ART_20) and ride it with the VEH_01 physics and the ANIM_09 rider.

## Code

- **`src/rideControl.ts` (new).** It owns the parked bicycles during Caminar.
  - `nearest(feet)` finds a bicycle within 1.6 m and 0.6 m of height.
  - `mount` takes that bicycle's collider out of the walker's blocks, builds a `createBicycle` on the same floor and colliders, picks the near side, and hides the parked copy.
  - `step` drives the vehicle and poses the rider and the model each frame. Controls are zeroed during the mount and dismount clips.
  - `dismount` is refused above 0.6 m/s, or while still on the saddle. Otherwise it holds the bicycle still for the clip.
  - When the clip ends, the bicycle is parked on its kickstand where it stopped, with a new `footprint()` collider. The walker steps off on the rider's side if that spot is floor within a kerb step (0.25 m) and clear of colliders; otherwise at `beside()`.
  - `forceOff` parks at once. Teleports, leaving Caminar and debug placement all use it.
- **`src/walk.ts`.**
  - **E / Explorar:** gets on ("E · Subir a la bicicleta" prompt; the button reads **Subir**) and off (**Bajarse**). Moving too fast to get off shows "Frena del todo para bajarte."
  - **Pedalling:** W or stick forward pedals; S, stick back or **Frenar** brakes; A/D or the stick steers; Shift sprints.
  - While riding, the HUD hint changes, **Saltar** is replaced by **Frenar**, and `body.riding` is set.
- **`src/follow.ts`.** `RIDE = {boom 4.6 m, pitch −0.09, fov 65 + up to 9° with speed, hold 1.5 s}`.
  - While riding, the camera trails the heading above 0.6 m/s. A manual look round holds for 1.5 s.
  - The boom lengthens to at least 4.6 m and the pitch flattens.
  - The field of view widens with speed and eases back to 65° after. Reduced motion keeps it fixed.
  - The occlusion pull-in is unchanged and still applies to the longer boom.
- **Debug** (`src/debug/*`):
  - a **Bici** place, between the two bicycles on the Plaza de Armas north walk;
  - a **Bicicleta** state row and a `bici` line in the perf HUD;
  - `mount()`, `dismount()` and `bikeState()`, documented in `src/debug/README.md`.
- `src/style.css`: the brake button and the riding HUD swap.

Not changed: `src/input.ts` and `src/main.ts`. The existing `back` action and pad cover braking. Progression and saves are untouched.

## Safe dismount

- **Pause:** the frame loop stops, so the bicycle freezes in place. Resuming releases all input, so the bicycle coasts and the rider is not pedalling.
- **Teleports and leaving Caminar:** the bicycle is parked where it stands and the protagonist is put on foot first (`forceOff`).
- **Reduced motion:** the same clips play. The camera field of view stays at 65°.

## Tests

- `tests/riding.integration.test.mjs` (new; Chrome, SwiftShader, Vite dev server), 3/3:
  - **Keyboard, WebGPU and WebGL 2.**
    1. Go to Bici; the prompt and **Subir** appear.
    2. Press E: mounting, then riding. The prompt clears.
    3. Swerve round the next bicycle, then ride the north walk at 3–4 m/s on paving, with cadence above 20 rpm. E while moving asks to brake.
    4. S stops; E gets off. The walker stands on the floor beside the bicycle, then walks again.
    5. Every recorded frame's tyre contacts are on the walkable floor and outside every collider except the ridden bicycle's home slot.
    6. A debug mount followed by a teleport parks the bicycle.
  - **Touch with reduced motion, WebGL 2.**
    1. Tap Subir; **Frenar** shows and **Saltar** hides.
    2. The stick pedals and steers right.
    3. Pause freezes the state exactly, and Continuar resumes.
    4. Holding Frenar stops the bicycle; Bajarse gets off.
    5. Leaving Caminar mid-ride parks the bicycle and clears `riding`.
- `tests/follow.test.mjs`, +2:
  - riding boom, pitch, trailing yaw, look-round hold, field-of-view range, and return to walking;
  - reduced motion holds the field of view, and walking never changes it.
- `tests/debug.test.mjs`: the place list includes `bici`, and its placement is validated.
- Full serial suite: 516/516 after the build (`npm-test-serial.txt`).

## Frame time (headless SwiftShader, not a device)

These figures compare riding with walking the same walk at the same view, in the same session.

| Renderer | Frame mean walking / riding (ms) | CPU mean walking / riding (ms) | Draw calls walking / riding |
| --- | --- | --- | --- |
| WebGPU | 16.66 / 16.68 | 7.53 / 8.35 | 413 / 433 |
| WebGL 2 | 16.66 / 16.67 | 7.30 / 8.03 | 413 / 433 |

- **Frame rate:** both renderers hold the 60 Hz pacer.
- **CPU:** riding adds about 0.8 ms on the main thread, for the vehicle step, rider IK and bicycle pose.
- **Draw calls:** riding adds about 20, for the bicycle parts in the colour and shadow passes. The folded kickstand is hidden while riding.
- **Test bounds:** CPU ≤ 1.3× walking + 1.5 ms, frame interval ≤ 1.1× walking, and at most 40 extra draws.
- **Touch capture:** it runs at 30 fps in this headless mobile emulation (`shots/touch-webgl-*`). That run used the mobile quality settings and is not a device measurement.

## Screenshots

`shots/` (headless) are captured by `node tasks/evidence/CORE_13/shots.mjs`, for WebGPU, WebGL 2 and touch WebGL 2. Each set has five shots: 1 prompt, 2 mounting, 3 riding with the perf HUD, 4 dismounting, 5 parked.

## Known limits and findings

- **No device testing:** keyboard and touch were exercised only in headless Chrome.
- **Backwards roll:** pedalling cancels a backward roll only slowly (VEH_01 finding, unchanged).
- **Bici place:** the bicycle ridden from it is `plaza-north-b`. The bench and parked bicycle ahead of it need a short swerve.
- **Next card:** QA_21 should add a Mercaderes ride once ENV_55 lands.
