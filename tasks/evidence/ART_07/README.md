# ART_07 • Protagonist and camera • 15 December 2026

[Spawn](back.png) · [Close rear](detail.png) · [Close front](portrait.png) · [Sprint](run.png) · [Nave](idle-organ.png) · [Touch](touch-walk.png)

Compare [previous spawn](../CORE_07/back.png) and [previous sprint](../CORE_07/run.png) at sunrise, WebGPU High, 1280 × 720. The same camera sees narrower shoulders, more space around the forearms, a longer hair silhouette and bare calves. The dragon winding down the right calf is readable in profile and from behind, especially at the nearest zoom. The blue separates from the dark nave. The revised desktop controls clear the lower legs. Hair still reads as grouped locks and the face, fingers and rigid knees are visibly stylized at close range. There is no photographic character reference or scan. A future realism pass should use a skinned mesh with continuous knees, individually textured skin, hair and cloth, and test deformation in the same poses.

Run npm run build followed by node tasks/evidence/ART_07/route.mjs. The route captures the production view, orbits in quarters, zooms, captures the pointer, releases it with Escape, recenters with C and follows the CORE_07 path to the organ. The script checks that the walk survives unlock and ends inside the nave. Run WALK_DIR=qa-output/ART_07/screens node --test tests/traversal.test.mjs tests/follow.test.mjs for desktop, emulated touch, reduced motion, re-entry, framing and collision. Zoom and capture are desktop controls. Drag remains available when capture is denied.

## Cost

The entry JS grew from 948.41 to 955.03 kB, or 282.53 to 285.27 kB gzip. The first walk builds an original 1024² RGBA texture locally, 4 MiB before mipmaps, and reuses it on re-entry. No character downloads. The frame sample excludes construction. Run FRAME_DIR=qa-output/ART_07/timing node tasks/evidence/CORE_03/measure.mjs for 30 intervals after warmup. Compare against [CORE_07](../CORE_07/README.md). Headless callback times include browser noise and do not measure physical phone or GPU frame cost.

| Moving | Median callback before → after | Median draws before → after |
| --- | --- | --- |
| [WebGPU High](WebGPU.json) | 6.3 → 6.4 ms | 398 → 398 |
| [WebGL 2 High](WebGL2.json) | 5.5 → 5.7 ms | 398 → 398 |
| [Touch Low](Touch.json) | 6.3 → 5.5 ms | 345 → 345 |
