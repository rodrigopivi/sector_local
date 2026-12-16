# ART_09 • Facial detail and fitted glasses

Compare the [previous portrait](../ART_08/portrait.png) with [the same camera](portrait.png) at sunrise, 1280 × 720, WebGPU High. The eye sockets and cheekbones now turn with the light. The eyes are visible through the rims and the nose projects forward in profile. The fitted temples disappear under the hair. The bridge and lenses were lowered after the first inspection to center the eyes, and the underside of the chin was closed. The broad hair locks and the transition to the neck still look stylized. The neutral eyes and mouth are textured and do not blink or speak. The transparent lenses have no optical refraction.

[Front](front.png) · [Three-quarter](oblique.png) · [Profile](profile.png) · [WebGL 2 front](webgl-front.png)

Run npm run build, then node tasks/evidence/ART_09/inspect.mjs and FACE_WEBGL=1 node tasks/evidence/ART_09/inspect.mjs. Both paths start at the south spawn and rotate and zoom using the game controls. The three head views are native 544 × 555 crops of a 2304 × 2592 browser viewport. Full-body motion was also checked with the ART_07 route using ART_09 scratch paths. The follow and traversal tests cover movement, fitting, re-entry and touch emulation.

## Source and cost

The project generated a new fictional adult face with OpenAI image generation for this character. The local 512 × 512 JPEG in src/face.jpg was encoded from that output. No third-party portrait, identity reference, external model or separate attribution requirement was used. The head surface, projected texture coordinates, clear lenses, bridge, rims and ear hooks are authored in src/face.ts. The image adds 93,655 bytes on first entry to Caminar. Entry JS grew from 961.09 to 963.40 kB, or 286.85 to 287.94 kB gzip.

Run FRAME_DIR=qa-output/ART_09/timing node tasks/evidence/CORE_03/measure.mjs after building. Headless moving medians over 30 intervals compared with [ART_08](../ART_08/README.md) include CPU and browser variation. They do not measure physical-device performance or texture decode on first entry.

| Mode | Callback before → after | Draws before → after |
| --- | --- | --- |
| [WebGPU](WebGPU.json) | 6.4 → 6.6 ms | 398 → 404 |
| [WebGL 2](WebGL2.json) | 5.6 → 5.5 ms | 398 → 404 |
| [Touch](Touch.json) | 6.4 → 6.2 ms | 345 → 351 |
