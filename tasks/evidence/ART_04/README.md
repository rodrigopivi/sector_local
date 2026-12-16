# ART_04 • Animate pigeons

Owner iris • Branch `agent/art_04-iris` • Base df5a8bb • Code ac3a2cf • 2026-12-16

## Delivered

`src/pigeons.ts` adds four seeded flocks of rock pigeons, 30 birds in total. They sit on open plaza paving, each flock in a 2.2 m disk:

| Home (x, z) | Birds | Where |
| --- | --- | --- |
| (0, 18) | 9 | On the southern footway ahead of the spawn |
| (−15, 0) | 7 | West of the fountain |
| (18, −15) | 8 | North-east |
| (0, −24) | 6 | Toward the Cathedral |

Every point of each disk is at pavement height (0.055 m), at least 0.4 m from every traversal collider, and more than 30 m out from the Cathedral front.

- **On the ground:** birds idle, peck by dipping the body, and wander slowly (0.28 m/s) to new spots inside their home. Folded wings are part of the body silhouette.
- **Scatter:**
  - A walking player within 3 m of any bird, or a runner or sprinter (3 m/s or faster) within 5.5 m, flushes that whole flock. Other flocks stay down.
  - The birds leave along the bearing away from the threat, with a little spread. They climb to 9–14 m, beat tapered, swept wings, and circle the home at 7–12 m radius.
- **Landing:** after 6–12 s the flock lands, but only once the player is beyond the home radius plus the current alarm range plus 1 m. A landing therefore never triggers a new scatter. Birds glide down to fresh spots inside the home.
- **Tremor:** a `tremor` event dispatched on the renderer canvas scatters every grounded or landing bird. `detail: {x, z}` sets the origin they flee from. Airborne birds are not counted again. This is the hook for STORY_01 ("one bird reaction") and FX_02.
- **Reduced motion:** escapes stay under 2.2 m high and within 5 m of the home, and the wingbeat is slower and shallower. Birds return sooner.
- **Rendering:** three instanced draw calls (bodies, wings, soft blob shadows), with per-bird plumage from six greys and browns. Birds never cast into the shadow maps, which stay static between camera moves. Their ground contact comes from the blob shadow, which shrinks and fades with height.
- **Determinism:** the simulation uses its own seeded random generator and the paced frame `dt`, never `Math.random` or wall time. Two runs with the same inputs are identical, so the capture and drift tooling stays repeatable.
- **Integration:**
  - **`src/main.ts`:** feeds `walk.feet` and its measured speed each frame. The guided-tour camera never alarms the birds. `window.__pigeons` exists in development builds only.
  - **`src/walk.ts`:** gains a read-only `feet` getter. The birds stay out of the nave and do not change the dry path.

## Acceptance

**Birds scatter on approach, on a sprint and on a scripted tremor, then resettle on walkable paving.** `tests/pigeons.test.mjs` runs 9 tests, [log](focused-test.txt):

- **Homes:** all disk sample points are paving and clear of colliders, away from the nave.
- **Determinism:** seeded, repeatable runs.
- **Ground behaviour:** an hour of grounded behaviour stays inside each home, with pecking and wandering.
- **Approach:** a walking approach flushes the flock within 3 m and a running approach within 5.5 m. The whole flock leaves and the others stay.
- **Landing:**
  - A player standing in the home keeps the flock circling.
  - Once the player has walked away, every bird lands inside its home within 25 s.
  - A calm player 6.5 m away lets the flock land more than 3.9 m from them, while a runner at the same spot keeps it in the air.
- **Tremor:** all 30 birds take off and a repeat scatters none. Flight stays between 8 and 15 m, within 12.5 m of home, never over the Cathedral, and all birds resettle. A tremor origin sends them the other way.
- **Reduced motion:** escapes stay below 2.2 m and within 5 m.
- **Rendering:**
  - exactly 3 instanced meshes (30, 60 and 30 instances), none casting shadows;
  - wings are hidden on the ground and visible in flight;
  - `dispose()` releases 3 geometries and 3 materials.
- **Wiring:** a source check of the `main.ts` and `walk.ts` integration.

Production stills, 1280×720, High, spawn path, with matching `webgpu-` and `webgl2-` versions in [stills/](stills):

- `spawn`;
- `flock`, taken 5 m away with the player stepped left of the flock;
- `tremor-300ms` and `tremor-800ms`, with birds climbing against the sky;
- `resettled`, 22 s later with the player still standing 6.5 m away.

**Record bytes, draw calls and frame cost on Low and High with both renderers. Check reduced motion and the closed debug tools.** From [measure.json](measure.json), produced by [measure.mjs](measure.mjs): the base df5a8bb and the branch production builds, headless Chrome 159 with SwiftShader allowed, real draw calls counted per rendered frame.

| Renderer, quality | Draws standing, base → branch | Draws walking, base → branch | CPU median standing / walking, base → branch (ms) | Frame median |
| --- | --- | --- | --- | --- |
| WebGPU Low | 127 → 130 | 412 → 415 | 2.3 → 2.5 / 6.3 → 6.5 | 16.7 ms both |
| WebGPU High | 127 → 130 | 412 → 415 | 2.5 → 2.4 / 6.5 → 6.7 | 16.7 ms both |
| WebGL 2 Low | 127 → 130 | 412 → 415 | 2.4 → 1.9 / 5.5 → 5.7 | 16.7 ms both |
| WebGL 2 High | 127 → 130 | 412 → 415 | 2.0 → 2.0 / 6.1 → 5.6 | 16.7 ms both |

- **Draw calls:** exactly 3 more per frame.
- **CPU time:** differences are within run-to-run noise, in both directions.
- **Bytes:** the main JS goes from 979,622 to 986,431 B (+6.8 KB). The total build grows by 6.8 KB. There are no new asset files.
- **Errors:** zero page or console errors in all runs.
- **Limits of these numbers:** they are headless measurements, not physical hardware.

Reduced motion is covered by the unit test above. The QA_04 debug tools are development-only. With them closed, behaviour is the same and `npm test` still runs the debug suite (including the production exclusion check) green.

## Checks

| Command | Result |
| --- | --- |
| `node --test tests/pigeons.test.mjs` | 9/9 pass |
| `npm test` (typecheck, build, all tests) | 241/241 pass |
| `python3 tasks/check.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope ART_04`, before and after each commit | in scope |

## Limits

- **Close-ups:** birds are low-poly procedural shapes. They read as pigeons at play distance, from about 3 m out, but not in close-ups. There is no iridescent neck sheen.
- **Flight paths:** birds may fly through palm crowns while circling. They have no flight collision.
- **Tour mode:** the guided tour never scares the birds, by design.
- **Tremor wiring:** nothing in the game dispatches `tremor` yet. STORY_01 and FX_02 will.
- **Sound:** wing sounds belong to ART_12.
- **Headless only:** all frame timings are headless on one machine.
