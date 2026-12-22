# SZ_22 • Mission waypoints and visible air rifle

## Reproduce

Build with `npm run build` and create `qa-output/SZ_22`. Run `node tasks/evidence/SZ_22/live.mjs` in a clean browser profile for both mission routes. For the matched views use `BASE=/path/to/b0a4a51/dist` and then `QUICK=1` on this build. Preserve each pass before rerunning. Desktop uses 960×600 with keyboard and mouse. Emulated landscape uses 844×390 with touch and reduced motion. Both use low quality and the same campaign entry and Bright Day mission. The scripted walks use actual input so positions vary slightly by frame. Camera and feet audit data drive the drag gestures. No mission events or saves are injected.

## Review

- [Before](before/desktop-offer.jpg) and [after](desktop-offer.jpg) at the south path. The ring and the entry check share a two-metre radius. The ring sits just above the paving. The first version tucked the badge under the briefing at 960 px. The narrower panel keeps the check visible. The circle is partly cropped under the brief on small landscape screens.
- [Walking past](desktop-away.jpg) shows a return bearing and distance. [Approaching](desktop-approach.jpg) shows the destination in amber. The bearing is camera-relative and points directly to the anchor. It does not route around garden beds or fences. These two anchors are on flat plaza paving.
- [Earlier carry](before/desktop-mission.jpg) and [new carry](desktop-mission.jpg). The first carry angle hid the barrel behind the legs. The diagonal grip now shows it beyond the silhouette. The weapon belongs to the attempt and comes off the player at exit. There is no new asset download.
- [Earlier shoulder](before/desktop-aim1.jpg), [right](desktop-aim1.jpg), [left](desktop-left.jpg) and [shot](desktop-shot.jpg). The torso leans and turns, both arms use the existing two-bone solver, and the scope and muzzle sit off the reticle. The barrel is foreshortened from behind. Hands use the existing character mesh without individually animated fingers. The shoulder swap changes grips immediately. The visual barrel converges on the camera ray within joint limits. The existing player and camera sightline checks still decide whether a group can scatter.
- [Landscape aim](phone-aim1.jpg) and [feedback](phone-shot.jpg). Removing the silencer removes the barrel tip. Successful actions add a brief gold mark at the crosshair. Reduced motion skips lift interpolation and recoil. No camera shake. The [M02 preview](phone-m02.jpg) uses its own anchor.

An initial extended run that stopped for extra views encountered a persistent witness at the west group. The separate journey and framing passes keep the inputs repeatable. Live witnesses can still change an attempt.

## Cost and checks

Production grows by 5,589 raw bytes, from 27,505,977 to 27,511,566 across 42 files. The ring adds one draw while guiding. The rifle adds one merged body and an optional silencer. Short headless samples include other moving residents and birds. Neither the frame cap nor touch emulation measures physical device GPU performance.

| View | Median frame ms before → after | Median CPU ms | Median draws |
|---|---:|---:|---:|
| WebGPU carry | 16.7 → 16.7 | 4.1 → 4.5 | 219 → 221 |
| WebGPU shoulder | 16.7 → 16.7 | 3.9 → 4.3 | 185 → 187 |
| WebGL 2 carry | 33.3 → 33.3 | 5.2 → 5.8 | 221 → 223 |
| WebGL 2 shoulder | 33.3 → 33.3 | 5.3 → 5.6 | 207 → 208 |

[Baseline](before/run.txt) · [Framing](framing.txt) · [Full routes](route.txt)

Type checking and 34 focused tests passed. The full desktop route earned a clean checkpoint at zero pressure. The unsilenced landscape run finished at 48 pressure. Both preserved the save on Continue. The abort check re-established the waypoint. The active marker is hidden during play.
