# Free traversal • 15 December 2026

The default tour remains available. Select Caminar to spawn at (0, 0.055, 35) metres, with eyes at 1.705 m facing north toward the fountain. The player moves at 3.6 m/s or sprints at 6.4 m/s. Jump launch speed is 4.6 m/s under 12 m/s² gravity. The movement loop limits a frame to 150 ms and divides it into intervals no longer than 1/120 s.

The 0.32 m radius capsule uses horizontal circle contact against oriented vertical prisms. The floor follows the survey polygons, gallery platforms, Cathedral steps and nave. These are conservative gameplay boundaries. The chained fountain lawn, closed shops, sanctuary platform, organ case and pew banks stay solid even during jumps. This avoids balancing on narrow props. Garden lawns outside the chains are walkable. The model does not resolve arbitrary overhead geometry or moving obstacles. The intact layout needs revalidation when the disaster sequence changes it.

## Checks

Run npm run build then WALK_DIR=qa-output/CORE_03/replay node --test tests/traversal.test.mjs. Use npm test for the combined build.

- Walk around the east side of the basin, cross the gate and central steps, turn to the organ and return to the spawn at 15, 30, 60 and 144 simulated fps. The return passes through the center aisle and back down the steps.
- Traverse each arcade, enter both side doors, hit the piers, bench, chains, pews and sanctuary, slide and reverse. Sprint and jump toward three positions on each of eight barriers. Exercise the four corner junctions.
- Flood the reachable space in 10 cm increments with eight-way connectivity. Shrink the capsule radius by the 7.1 cm grid sampling tolerance. No connection to the outside was found. This checks the layout independently of velocity and complements the movement tests.

## Browser review

[Desktop tour](desktop-tour.png) · [Desktop walk](desktop-walk.png) · [Touch tour](touch-tour.png) · [Touch walk](touch-walk.png)

The toggle sits outside the view selector. Walk mode removes the study title and guided route controls, leaving the fountain and Cathedral visible. The narrow portrait frame crops the tower edges. Compared with [photo 35](../../../references/35.jpg), the paving and arcade rhythm still look more regular. No scenery was retouched. The first touch capture caught an earlier presentation frame. The test now waits three animation callbacks before recording the walking view. Both layouts show the south path after switching from Ingreso. Keyboard movement, blur, jump, touch movement and release, landing and tour restoration passed. Full pointer lock, settings and action mapping remain with INPUT_01.

[First audit](startup.json) · [WebGL 2 desktop repeat](repeat.json). Run node tools/startup-budget.mjs and repeat with STARTUP_SCENARIOS='WebGL 2 desktop' STARTUP_DIST=dist. The development build used 14,877,443 bytes through guided control across all four loads. Desktop WebGL 2 took 22.16 s on the first run and 2.89 s on repeat. The cause is unresolved. The first measurement was between fountain runs on the shared machine. These logs are from the uncommitted CORE_03 build on 6e79e9e. The timing files identify the compiled entry by SHA-256.

Run node tasks/evidence/CORE_03/measure.mjs after building. Headless Chrome, sunrise, no rain, DPR 1. Each sample discards 12 drawn frames and times the next 30 intervals from the same spawn, standing then moving forward. Touch emulation uses keyboard movement for consistent timing. The input test separately uses touch events.

| Mode | Idle → moving median callback | Draws | Moving callbacks/s |
| --- | --- | --- | --- |
| [WebGPU High](WebGPU.json) | 2.6 → 5.9 ms | 111 → 346 | 60.0 |
| [WebGL 2 High](WebGL2.json) | 2.5 → 5.1 ms | 111 → 346 | 60.1 |
| [WebGL 2 touch Low](Touch.json) | 4.5 → 5.6 ms | 72 → 290 | 30.0 |

Moving refreshes cascaded shadows. The extra draws need monitoring on real devices. These are short callback samples, not sustained physical presentation rates.
