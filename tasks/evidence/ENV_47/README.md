# Santa Catalina exterior • ENV_47

[Plan and reference catalogue](../../SANTA_CATALINA.md) · [Previous stop](views/before-gl-0-seam.jpg) · [Open passage](views/final-gl-0-seam.jpg) · [Moral](views/final-gpu-0-moral.jpg) · [Ugarte](views/final-gpu-0-ugarte.jpg) · [Visitor entrance](views/final-gpu-0-gate.jpg) · [Zela](views/final-gpu-0-zela.jpg)

From the west end of the passage, walk north 374 m from the old barrier to the new northern limit. Walk east along the passage to get back to San Francisco. In development the backtick menu offers **Lugares → Calle Santa Catalina** and **Monasterio de Santa Catalina**.

## Review

- At Z −119 the rail and perpendicular house are gone. A row of small broadleaf trees leaves the cobbled centre open. The salmon façades at Moral and the ochre building at Ugarte help distinguish the junctions. The shared façade kit still repeats more window shapes than the photographs and lacks the chamfer on the La Reyna corner.
- The arched visitor door, secondary church door, campanario and dome interrupt the long capped west wall. The dome reads most clearly coming back from Zela. The wall is cleaner and warmer than the mottled stone in the church and coping references. The visitor arch uses a simplified niche and closed timber leaves. No interior access, statues or cloister reconstruction.
- [Walking camera](views/walk-catalina.jpg) · [Gate](views/walk-monasterio.jpg) · [Rain](views/walk-rain.jpg) · [Night](views/final-gl-4-gate.jpg). Both shortcuts put the player on the right grade. Rain streaks and darker cobbles are subtle under the overcast preset. Night pools light the walking route while the upper wall stays dark. Side arms end behind barricades. There are no new pedestrian or vehicle routes.
- The street follows the grade of the existing cobble mesh including the west offset. It levels out beyond east Zela. The geometry is provisional. Tests walk the centre in both directions, sprint and jump at closure ends, check rain clearance, flood reachable space and compare ray hits against the shoe height at both edges of every sidewalk ramp.

## Cost and reproduction

Production build with 31 files before and after. Bytes rise from 27,246,549 to 27,254,005 (+7,456), including +3,190 compressed JavaScript bytes using gzip level 6 per file. No new runtime textures or models. The lighting mask grows from 208 × 784 to 360 × 820 bytes.

Run `node tasks/evidence/ENV_47/views.mjs final-gl . gl` and repeat with `final-gpu . gpu`. Use tag `walk` for the playable views. Use `before-gl` and a checkout of 85a95b4 for the matching baseline. Use a new tag to retain old captures. [Baseline](views/before-gl.json), [WebGL 2](views/final-gl.json) and [WebGPU](views/final-gpu.json) use local headless Chrome at 960 × 600, low textures, seed 33, morning and night. Each measures 1.5 seconds after settling.

The WebGL passage view increased from 90 to 117 median draws. The six expanded views range from 31 to 187 draws, with a 16.7 ms median interval and 16.8 ms worst p95 on both backends. Refresh rate limits this comparison. No physical phone or sustained walking performance measurement. The stills measure the finished geometry. After those captures the warmup start moved to walking mode because fast tour jumps could use pending WebGPU pipelines. The walking views and full replay checks cover that change.
