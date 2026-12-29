# SL_23 • Air rifle sight

Open `?campaign=opening` in a new profile or append `&replay=M01` after first completion. Accept the job. V switches between third person and OTS. From OTS, use G or Apuntar to toggle the sight, or hold the right mouse button temporarily. Z or Dispersar still works in both views. Swap shoulders with X before raising the sight.

## Visual review

Compare the [prior controls](before/desktop-shoulder.jpg), [shoulder](desktop-shoulder.jpg), [eye view](desktop-sight.jpg), [successful shot](desktop-shot.jpg) and [lowered rifle](desktop-return.jpg). The shoulder silhouette remains useful for quick shots. The sight narrows the vertical field from 49° to 30° at default zoom, moves to eye height and keeps the paving under the centre dot. The first housing cut into the bottom of the aperture. Lowering its mount keeps the ground visible below the crosshair. The view uses a close-up 3D eyepiece with baked highlights and a single world render. Magnification applies to the whole frame, including the periphery. This does not unlock unrestricted FPS.

The [landscape controls](phone-shoulder.jpg) switch to [Bajar](phone-sight.jpg) with a centred red dot. Recoil and transitions are suppressed for reduced motion. The mission brief covers the bottom of the housing on short displays. Both [desktop](desktop-left.jpg) and [touch](phone-left.jpg) keep the lens centred after a shoulder swap. The existing camera and player visibility checks still gate shots. The alignment assumes a level plaza around the player and uses distant focus for the horizon.

## Reproduction

Build with npm run build. Create qa-output/SL_23 and run `node tasks/evidence/SL_23/live.mjs` from the repo root. Set BASE to the built c59e0e4 dist path for shoulder comparisons. Preserve the baseline before running the changed build. The probe uses the south spawn, Bright Day, low quality, keyboard and mouse on WebGPU at 960×600, then touch emulation and reduced motion on WebGL 2 at 844×390. It verifies one successful dispersal through the sight, lowering and swapping, temporary hold on desktop, cycling back out of aim and cancelling without a checkpoint. The 37 focused checks include both shoulder directions at three pitches through each transition. No physical device measurement.

Build size rises from 27,511,566 to 27,515,735 bytes across the same 42 files. The frame samples below cover about 1.1 seconds each at rest. They reflect headless frame caps and changing visibility.

| View | Median frame ms | Median CPU ms | Median draws |
|---|---:|---:|---:|
| Desktop before | 16.7 | 4.2 | 186 |
| Desktop OTS | 16.7 | 4.1 | 186 |
| Desktop sight | 16.7 | 3.8 | 137 |
| Landscape before | 33.3 | 5.9 | 207 |
| Landscape OTS | 33.3 | 6.0 | 207 |
| Landscape sight | 33.3 | 5.3 | 139 |

[Baseline measurements](before/run.txt) · [Changed measurements](run.txt)
