# ENV_24 • Walking behind the Cathedral

16 December 2026 · [Route and dimensions](../REF_05/README.md) · [Reference photographs](../../../references/pasaje/README.md)

Facing the Cathedral, follow Santa Catalina on the left. Turn right onto the lighter paving before the red and white rail. Pass the wooden rear door, turn right down San Francisco and return to the plaza. The same route works in reverse. E or Explorar identifies the passage.

## Geometry and visual review

The game straightens the two outer walls and uses an 8.5 m lane with 60 cm transitions to the cobbled streets. Each northern rail now spans the street at Z −127. The other six closures stayed put. The rear wall, gate axis and heights are provisional. The gate is closed for ENV_24.

[West approach](webgpu-west.jpg) · [East approach](webgpu-east.jpg) · [Facing east](webgpu-lane.jpg) · [Facing west](webgpu-reverse.jpg) · [Rear door](webgpu-gate.jpg) · [Plaza side](webgpu-front.jpg)

The light paving and break in the building line mark the turn before each barricade. Both approaches still look like dead ends from farther away. Photos 1 and 4 show the tall pale stone wall opposite smaller, more varied buildings. The height contrast, grilles and recessed wood are visible here. The long run of identical high windows feels repetitive. Compared with photos 3 and 7 the walkway looks too empty and wide. ENV_25 will connect the gate and nave. ENV_26 should give the lane its dining scale and make the entrances more visible with shade, planting and lanterns. Recheck rain coverage and dry shelter then.

## Reproduce

Run `node tasks/evidence/ENV_24/review.mjs` from the repo root. Files go to `qa-output/ENV_24/review/`. Use `MODES=webgpu` to select one configuration or `SHOTS=1` for stills only. The two High sets use identical dry Amanecer settings at 1280 × 720 with the normal third-person camera (3.5 m boom, about 1.74 m above the ground before collision correction). See the script for player positions and yaw. The original barricades prevented player shots at these positions. The front shot checks the existing central approach.

The browser places the player once per run at Z −66, jumps, then sprints three legs with keyboard input from the west or emulated touch from the east. No placements between turns. It checks the location message at the first junction and the final coordinates. The touch test uses WebGL 2 at 844 × 390 with reduced motion. Unit tests separately cover both directions, camera rays, walking, automatic running, jumping on each leg, and sprinting at 30 and 120 Hz. The perimeter flood works at 10 cm resolution out to ±140 m.

## Cost

The production entry grew from 1,002,290 to 1,005,850 bytes (+3,560). The street buffers total 3,995,308 bytes within the existing 4,248,988 byte limit. One additional masonry batch and one paving strip reuse local materials.

Headless Chrome, 240-frame window at the end of the traverse. These are paced development frames, not a physical phone benchmark. Draws are a single nonzero renderer snapshot and can include extra passes. They do not measure the incremental cost of the lane.

| Mode | Mean ms | P95 ms | CPU mean ms | Snapshot draws |
| --- | ---: | ---: | ---: | ---: |
| [webgpu](webgpu.json) | 16.67 | 19.90 | 3.26 | 152 |
| [webgl2](webgl2.json) | 16.67 | 17.60 | 3.20 | 152 |
| [webgpu-low](webgpu-low.json) | 16.66 | 18.90 | 3.43 | 152 |
| [webgl2-low](webgl2-low.json) | 16.67 | 18.90 | 3.04 | 152 |
| [touch](touch.json) | 33.34 | 34.80 | 4.86 | 257 |
