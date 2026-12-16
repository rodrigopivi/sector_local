# INPUT_01 • Controls and interaction

[Desktop](back.png) · [Pause](desktop-paused.png) · [Fountain](fountain.png) · [Nave](idle-organ.png) · [Touch](touch-walk.png) · [Moving and exploring](touch-explore.png) · [Landscape](touch-landscape.png)

Compare [ART_07 desktop](../ART_07/back.png) and [ART_08 touch](../ART_08/touch-walk.png) at the same sunrise spawn. Desktop keeps the avatar clear with the guide on the lower left and pause opposite lighting. Touch places Explorar above Saltar within right thumb reach. In portrait, the notice occupies a strip of skyline. The temporary location message can cover background detail, particularly the upper fountain, and expires after four seconds of play. The dialog freezes play and explains the controls. There is no vendor interaction or story progress yet.

## Verification

Run npm run build and node tasks/evidence/INPUT_01/route.mjs. The ART_07 route asserts different exploration results near the fountain and inside the Cathedral. Run WALK_DIR=qa-output/INPUT_01/screens node --test tests/input.test.mjs tests/traversal.test.mjs tests/follow.test.mjs. This covers physical key codes, locked mouse buttons, shared action release, pause, held inputs across focus loss and resize, simultaneous touch sprint, orbit and interaction, jump and restoration of the guided camera. The touch run uses Chrome emulation, WebGL 2, 390 × 844 followed by 844 × 390. Desktop uses WebGPU at 1280 × 720.

The canvas emits plaza-action with an action name and a pressed boolean. Use the first press for one-shot interactions. Future story code must validate proximity and Part before forwarding a domain event to progression. The analog pad drives movement continuously. Camera orbit, zoom, pause and tour mode remain local controls.

## Cost

Entry JS grew from 963.40 to 966.77 kB (287.94 to 289.33 kB gzip). CSS grew from 4.29 to 6.00 kB (1.45 to 1.87 kB gzip). No new assets. Run FRAME_DIR=qa-output/INPUT_01/timing node tasks/evidence/CORE_03/measure.mjs. The same headless harness measured 30 moving intervals after warmup against [ART_09](../ART_09/README.md). These are CPU callback measurements with normal browser noise. Physical device performance remains unmeasured.

| Mode | Moving median before → after | Draws unchanged |
| --- | --- | --- |
| [WebGPU](WebGPU.json) | 6.6 → 6.4 ms | 404 |
| [WebGL 2](WebGL2.json) | 5.5 → 5.7 ms | 404 |
| [Emulated touch](Touch.json) | 6.2 → 6.6 ms | 351 |
