# Combined bicycle acceptance

The combined runtime at d00b536 includes VEH_04 and ENV_57. [Iris’s earlier routes and readings](README.md) are retained at their original paths from 8f6dd3e. The updated [ride runner](rides.mjs) writes separate results and releases the brake at rest to avoid commanding a reverse step during dismount. No changes to the game, routes, controls, physics or bicycle tests.

## Method

The code drives the game with keyboard events at a 1280 × 720 viewport. Each route starts beside a parked bicycle. The dev hook is used for initial positioning and the final dismount command. Recorded speed is actual simulated speed. Lean is the peak signed angle. The screenshot captures the first qualifying lean, not necessarily the peak. The street ride reaches the first speed screenshot near the plaza. The separate sprint view shows the cobbled straight. The script counts tyre contact locations outside the walkable surface and within solid footprints for each simulation sample. That check does not rule out transient body collisions. A stop event means the simulation reported an obstacle, even when the bicycle slid free.

Run from the project root. Preserve these results in a separate checkout before repeating captures.

```sh
node tasks/evidence/QA_21/rides.mjs both all
node tasks/evidence/QA_21/check.mjs veh04
node tasks/evidence/QA_21/rides.mjs gpu all desktop
node tasks/evidence/QA_21/check.mjs desktop
```

The checker verifies routes, actual renderer, mount identity, arrival, dismount, peak lean, clearance, screenshots, frame records and speeds on the expected surfaces. At 10 Hz it also checks the trace against the final waypoint. The six original runs pass the same checks with `check.mjs results`.

## Speed and handling

VEH_01 originally measured 4.8 and 7.2 m/s on smooth paving. [VEH_03](../VEH_03/README.md) raised cruise to 8 m/s and sprint to 11 m/s. The cobble multiplier gives 9.35 m/s at sprint. [VEH_04](../VEH_04/README.md) changes visible steering and reverse response. The current routes exercise cruise on the plaza and garden paving, then sprint on the street's cobbles. They do not have a long enough unobstructed paved straight for full sprint. The bicycle, model and riding tests passed 44/44 with `node --test tests/bicycle*.test.mjs tests/riding.test.mjs`.

## Visual review

The rider swings onto the saddle from beside the frame. The inside shoulder drops with the bicycle through a bend. The plaza lean frames show the front wheel angled past a parked bicycle and a bench. The garden ride leaves the church forecourt clear of the planting beds. The chase camera makes handlebar deflection less legible at speed than the [front view](../VEH_04/gpu-1b-steer-front.jpg). The plaza autopilot runs close to the stone edge. Logged glancing stops and manual recovery counts are reported separately below.

## Device check

The owner confirmed testing in a browser. No hardware, browser version or pass/fail was specified in that reply. The following device result is from a separate scripted desktop test. A physical phone and manual control feel remain unverified.

The local computer reports model Mac16,5, Apple M4 Max, macOS 15.6.1 arm64. The desktop runner opens a fresh visible Chrome window and checks the WebGPU adapter and ANGLE device independently. The desktop run used Chrome 159.0.8154.110, Apple Metal 3, no fallback adapter, 1280 × 720 at DPR 1, high paving. Unlike the desktop measurements, the six headless sessions allow software fallback. Their renderer labels indicate the actual browser API, not the hardware.

[Plaza adapter](desktop/gpu-plaza-device.json) · [Street adapter](desktop/gpu-street-device.json) · [Garden adapter](desktop/gpu-garden-device.json) · [Sprint between the planters](desktop/gpu-street-sprint.jpg)

The desktop trace samples animation callbacks around 120 Hz. The game renders near 60 Hz. The tables use the game’s rendered frame interval at speed. The [debug readout](../../../src/debug/README.md) counts only the latest pass, which sometimes reported zero between rendered frames. A dash marks an unavailable draw count. Both headless passes have nonzero readings on all three routes.

### Headless Chrome

| Ride | Metres | Peak m/s | Lean rad | Rendered ms at speed | CPU ms at speed | Draws | Stops | Recoveries | Images and trace |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|
| [WebGPU plaza](veh04/gpu-plaza.json) | 299.6 | 8.03 | -0.511 | 16.74 | 8.93 | 476 | kerb 1, wall 3 | 0 | [mount](veh04/gpu-plaza-mount.jpg) · [lean](veh04/gpu-plaza-lean.jpg) · [speed](veh04/gpu-plaza-speed.jpg) · [CSV](veh04/gpu-plaza-trace.csv) |
| [WebGPU street](veh04/gpu-street.json) | 428.7 | 9.35 | -0.478 | 16.83 | 8.79 | 465 | none | 0 | [mount](veh04/gpu-street-mount.jpg) · [lean](veh04/gpu-street-lean.jpg) · [speed](veh04/gpu-street-speed.jpg) · [CSV](veh04/gpu-street-trace.csv) |
| [WebGPU garden](veh04/gpu-garden.json) | 126.3 | 8 | -0.519 | 16.73 | 6.76 | 273 | none | 0 | [mount](veh04/gpu-garden-mount.jpg) · [lean](veh04/gpu-garden-lean.jpg) · [speed](veh04/gpu-garden-speed.jpg) · [CSV](veh04/gpu-garden-trace.csv) |
| [WebGL 2 plaza](veh04/gl-plaza.json) | 299.2 | 8.03 | -0.513 | 16.74 | 8.47 | 479 | kerb 1, wall 2, stairs 1 | 0 | [mount](veh04/gl-plaza-mount.jpg) · [lean](veh04/gl-plaza-lean.jpg) · [speed](veh04/gl-plaza-speed.jpg) · [CSV](veh04/gl-plaza-trace.csv) |
| [WebGL 2 street](veh04/gl-street.json) | 428.6 | 9.35 | -0.487 | 16.69 | 8.62 | 465 | none | 0 | [mount](veh04/gl-street-mount.jpg) · [lean](veh04/gl-street-lean.jpg) · [speed](veh04/gl-street-speed.jpg) · [CSV](veh04/gl-street-trace.csv) |
| [WebGL 2 garden](veh04/gl-garden.json) | 126.2 | 8 | -0.519 | 17 | 6.74 | 299 | none | 0 | [mount](veh04/gl-garden-mount.jpg) · [lean](veh04/gl-garden-lean.jpg) · [speed](veh04/gl-garden-speed.jpg) · [CSV](veh04/gl-garden-trace.csv) |

### Desktop Chrome, WebGPU

| Ride | Metres | Peak m/s | Lean rad | Rendered ms at speed | CPU ms at speed | Draws | Stops | Recoveries | Images and trace |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|
| [WebGPU plaza](desktop/gpu-plaza.json) | 300.9 | 8 | -0.508 | 16.65 | 9.12 | — | wall 3 | 0 | [mount](desktop/gpu-plaza-mount.jpg) · [lean](desktop/gpu-plaza-lean.jpg) · [speed](desktop/gpu-plaza-speed.jpg) · [CSV](desktop/gpu-plaza-trace.csv) |
| [WebGPU street](desktop/gpu-street.json) | 428.6 | 9.35 | -0.497 | 16.74 | 8.82 | — | none | 0 | [mount](desktop/gpu-street-mount.jpg) · [lean](desktop/gpu-street-lean.jpg) · [speed](desktop/gpu-street-speed.jpg) · [CSV](desktop/gpu-street-trace.csv) |
| [WebGPU garden](desktop/gpu-garden.json) | 125.9 | 8 | -0.519 | 16.74 | 6.74 | — | none | 0 | [mount](desktop/gpu-garden-mount.jpg) · [lean](desktop/gpu-garden-lean.jpg) · [speed](desktop/gpu-garden-speed.jpg) · [CSV](desktop/gpu-garden-trace.csv) |

All nine rides finished and dismounted with no browser errors, recovery manoeuvres, off-floor tyre samples or tyre penetrations. The street and garden were stop-free. Plaza glancing stops remain visible in the table. This passes the requested desktop device check without establishing mobile performance.
