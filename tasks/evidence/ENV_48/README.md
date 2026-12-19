# ENV_48 • Three streets across the district

From Santa Catalina walk east along Moral, Ugarte or Zela. The last link opens onto the park approach. Only Moral carries a vehicle, travelling west through both junctions. The six former internal stops are gone. The outer limits remain closed.

The links interpolate the actual gaps on each street. The 60 cm difference between approaches is taken up over 34 m. Both paving and walking height use the same profile, with lowered sidewalk ends and a separate transition along the park. These dimensions, lot boundaries and elevations are estimates.

## Visual review

Matched WebGL 2 views from the Santa Catalina side, using 329398f as the baseline.

| View | Before | Connected | Morning median draws |
| --- | --- | --- | --- |
| Moral | [Before](views/before-0-moral.jpg) | [After](views/final-gl-0-moral.jpg) | 64 → 85 |
| Ugarte | [Before](views/before-0-ugarte.jpg) | [After](views/final-gl-0-ugarte.jpg) | 39 → 63 |
| Zela | [Before](views/before-0-zela.jpg) | [After](views/final-gl-0-zela.jpg) | 52 → 90 |
| Visitor gate | [Before](views/before-0-gate.jpg) | [After](views/final-gl-0-gate.jpg) | 31 → 40 |

Against the [Santa Catalina references](../../../references/santa-catalina/README.md), the [Moral corner](views/final-gl-0-corner.jpg) now turns the upper gallery across the angled entry as in moral.jpg. The fanlight, projecting timber and dark ironwork separate the two storeys. The [visitor arch](views/final-gl-0-visitor.jpg) has a layered stone surround and a red recess visible through the grille. The opening in entrance.jpg shows more courtyard depth. Access here ends at the grille.

The [reverse view](views/final-gl-0-return.jpg) shows the changing roofline and sidewalk grade. Recesses and grilles give the houses deeper shadows, though bay spacing still repeats and plaster looks cleaner than facades.jpg. The [night view](views/final-gpu-4-zela.jpg) shows separate pools of light. The [rain capture](views/final-gpu-wet.jpg) checks the gate five seconds after enabling rain. No new pedestrian routes or interiors were added.

## Cost and reproduction

[Capture script](views.mjs) uses headless Chrome, 960 × 600, low quality and seed 33. Cameras and fields of view are recorded in each report. Phase 0 is morning and 4 is night. Each sample covers 1.5 seconds after a 1.8 second settle. Run `node tasks/evidence/ENV_48/views.mjs repeat . gl` from the repository root, using a fresh tag and gpu for WebGPU. A tag starting with final adds a wet view.

[Baseline](views/before.json) · [WebGL 2](views/final-gl.json) · [WebGPU](views/final-gpu.json)

Morning median frame intervals held at 16.7 ms on both backends with 16.8 ms worst morning p95. Morning median CPU callback times ranged from 1.7 to 3.8 ms on WebGL 2 and 2.5 to 3.9 ms on WebGPU. Longer views cost more draws, reaching 119 in the [gallery view](views/final-gl-0-gallery.jpg). Display pacing limits these comparisons. No physical phone was measured.

Production output stayed at 31 files, growing from 27,254,005 to 27,261,831 bytes. JavaScript compressed individually with gzip level 6 grew from 417,023 to 420,403 bytes. No new texture downloads.

The full suite passed 454/454 on its own. A run alongside browser captures timed out waiting for the walking test canvas. No timeout or assertion was relaxed. The crossing tests run both directions, compare sampled mesh and walking heights within 3 mm, and probe both walls and the diagonal doorway.
