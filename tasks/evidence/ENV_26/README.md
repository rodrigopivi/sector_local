# ENV_26 • Café terraces and sidewalks

16 December 2026 · [Photo study](../../../references/pasaje/README.md) · [Original passage](../ENV_24/README.md)

## What to look for

- [Santa Catalina](webgpu-side.jpg) and [San Francisco](webgpu-francisco.jpg) each have stone footways on both sides. Follow the narrow coping strip next to the cobbles. Each crossing slopes down at the plaza and meets the broad paving behind the Cathedral. The widths and 9.5 cm rise are gameplay estimates.
- [Looking east](webgpu-lane.jpg) and [looking west](webgpu-reverse.jpg) match the previous dry dawn cameras. Compare [before](../ENV_24/webgpu-reverse.jpg) with the [WebGL 2 result](webgl2-reverse.jpg). The long street now breaks into smaller groups like photo 3. Scalloped cream canvas, dark bent chair backs and honey-coloured wood frame the walking route. From the [side](webgpu-cafe.jpg) the regular spacing and repeated chairs are still apparent.
- Pink flowers echo photo 7. The taller plants in pale stone containers alternate with smaller terracotta pots on the shop side. The silhouette is more compact than in the reference. Photos 1 and 4 show iron lamps, and photo 2 shows evening illumination. Those remain with weather in ENV_27. The [rear gate](webgpu-gate.jpg) stays closed by design.

The layout uses 33 tables, 66 chairs, 25 umbrellas and 13 planters. All are procedural. Tests cover curb height, both directions on all four footways, a clear 2.4 m central path, every shop door axis, jumping into each seating group and planter, and camera clearance beneath the cloth. The collision shapes enclose groups of chairs, so a player cannot squeeze between a chair and its table.

## Reproduce

Run `node tasks/evidence/ENV_26/review.mjs` from the repository root. Stills and logs go to `qa-output/ENV_26/review/`. Set `MODES=webgpu` or `SHOTS=1` to narrow the run. The script preserves the ENV_24 positions, yaw, default chase camera, dry Amanecer and 1280 × 720 viewport. It adds a view down each street and a closer table view. It places the player once per route, then jumps and sprints three legs. Keyboard travels from the west, reduced-motion emulated touch from the east (844 × 390). Both check the passage label at the turn.

## Measurements

The production entry grew from 1,005,850 to 1,011,950 bytes (+6,100). No new runtime downloads of images or models. Headless Chrome timings cover the last 240 frames of the lane traverse. Draws are a nonzero renderer snapshot including any extra passes, not a fixed per-frame count. ENV_24 recorded 152 desktop draws. These timings do not measure physical phones.

| Mode | Mean ms | P95 ms | CPU mean ms | Snapshot draws |
| --- | ---: | ---: | ---: | ---: |
| [webgpu](webgpu.json) | 16.67 | 17.40 | 3.78 | 174 |
| [webgl2](webgl2.json) | 16.66 | 17.50 | 2.82 | 174 |
| [webgpu-low](webgpu-low.json) | 16.67 | 17.30 | 3.66 | 174 |
| [webgl2-low](webgl2-low.json) | 16.67 | 17.10 | 2.82 | 174 |
| [touch](touch.json) | 33.35 | 34.30 | 5.29 | 279 |

Cold starts with `STARTUP_DIST=dist STARTUP_DIR=qa-output/ENV_26/startup node tools/startup-budget.mjs` passed on desktop and compact WebGPU and WebGL 2. Worst conservative transfer to first control was 14,908,558 bytes against a 30,000,000 byte limit.
