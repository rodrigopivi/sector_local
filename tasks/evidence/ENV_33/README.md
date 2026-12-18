# ENV_33 · First playable San Francisco route

[Layout and field assumptions](../ENV_32/README.md) · [Reference views](../../SAN_FRANCISCO.md) · [Keyboard run](play.json)

From Flores, follow Calle San Francisco past the open passage gate. Cross Moral, Ugarte and Zela, then enter through the gap in the railing. The church door is closed. Turn left behind the rail to walk past the memorial and into the park. Both sidewalks, the middle of the street and the passage back to Santa Catalina are available. Press E for local names.

![Sprinting toward Zela in the browser](play-409.jpg)

## Geometry and movement

- The old east stop at Z −127 is open. The west stop remains. Each of the six cross-street stubs ends at a rendered rail with the same solid footprint. The north backdrop omits the two modules across the route. The separate return at X 3 in the original street test still exists and is tested.
- The world-space height lookup runs before any Cathedral-local transform. Paving samples follow the moving curb and the same corner ramps as traversal. The last 80 cm of the Zela sidewalk blend into the tiled forecourt. The garden and forecourt are temporarily level. No measured elevation or door clearance is implied.
- [Route tests](../../../tests/sanFranciscoRoute.test.mjs) cover six return trips, ground contact, the portal ray, names, weather, perimeter jumps and 16 camera headings at each walk sample with the 5.5 m boom. The existing follow camera retracted without intersecting the solids. The expanded 10 cm flood and the 30/120 Hz rail tests cover containment. The original QA_19 plans now visit Z −135 and return on the east side. The west side still checks both rail ends.
- Run `node tasks/evidence/ENV_33/play.mjs` from the project root with local Chrome. This development smoke test uses one placement at (68.5, −120.75), then actual Shift+W and Shift+S input, including the narrow gate. It reached Z −451 and returned to −124. The [outbound](play-409.jpg) and [return](play-300.jpg) frames are gameplay checks. Full production round-trip coverage remains with QA_20.

## Builder contract

Use [contracts.ts](../../../src/sanFrancisco/contracts.ts) and supply a named export of type DistrictBuilder. Use plaza metres, Y up, −Z toward the church. Keep all geometry in world space under an identity group. A Solid uses full X and Z dimensions before yaw about +Y, with top expressed as absolute Y. Supply additional camera blockers only where the visual silhouette exceeds the movement solids. Height callbacks return undefined off their own surfaces. Reuse the supplied stone textures and clone the material before modifying it.

| Card | Export | Join |
| --- | --- | --- |
| ENV_34 | buildFrontages | Six frontage lines, both stub returns and the seam at Z −127. Keep the portal ray clear. |
| ENV_35 | buildFurniture | Sample districtFloor for contacts. Return solids, lights and optional seats. Keep the path samples free. |
| ENV_36 | buildChurch | Own the fence, landing, steps, closed door and bell tower. Leave the west connection open behind the gate. |
| ENV_37 | buildPark | Own the garden, paths and memorial west of precinct.divide. Preserve access from Zela and the forecourt. |
| ENV_38 | integration | Replace routePreview and its study solids together. Share the same surfaces with collision and weather. Add night pools. Retain containment on all four edges of the precinct. |

## Visual comparison

Use `node tasks/evidence/ENV_33/views.mjs LABEL ROOT [gl]` with a fresh label. The baseline used label before and the checkout at ce689c5. The initial after set is retained from the first massing pass. The final and fallback sets include the revised tiled apron, portal and a higher aim at the church. Compare like-named plaza and gate frames. Each JSON records camera position and target, renderer, frame intervals, draw calls and CPU submission times. Headless Chrome, 960 × 540, DPR 1, vertical FOV 56°, seed 33, reduced motion, quality query low. The game offers Tarde as its daytime preset, with no separate noon control. Phase 1 is Tarde, 2 Ocaso and 4 Noche with rain. These are sampled views, not synchronized animation comparisons.

| View | Original | New WebGPU | WebGL 2 |
| --- | --- | --- | --- |
| Plaza, day | [Before](before-1-plaza.jpg) | [After](final-1-plaza.jpg) | [Fallback](fallback-1-plaza.jpg) |
| Plaza, sunset | [Before](before-2-plaza.jpg) | [After](final-2-plaza.jpg) | [Fallback](fallback-2-plaza.jpg) |
| Gate, day | [Before](before-1-gate.jpg) | [After](final-1-gate.jpg) | [Fallback](fallback-1-gate.jpg) |
| Gate, sunset | [Before](before-2-gate.jpg) | [After](final-2-gate.jpg) | [Fallback](fallback-2-gate.jpg) |

The camera far plane stays at 42 km. The Ocaso fog ends at 290 m and Erupción at 228 m in the plaza. The extension blends toward 640 m as the eye moves up the east approach. The 185 m shadow cascades remain local to preserve nearby resolution. Distant geometry relies on ambient and directional lighting. At night the street needs the lamps planned for ENV_35 and ENV_38.

### Observations and budget

- Views 13, 16 and 18 show a long, narrowing corridor. The previous barrier and backdrop filled the view. The [new approach](final-1-approach.jpg) shows the tower against the mountains. The portal is visible at the gate but faint and only a few pixels high. A 0.11 m geometric margin to the tower top does not guarantee that the bell itself is visible from X 61. Recheck cornice heights and foliage from this exact eye.
- The plaza fountain, Cathedral, lamp pools and skyline retain their framing in both lighting pairs. Moving pigeons differ between shots. Compare [Moral](final-1-moral.jpg), [Ugarte](final-1-ugarte.jpg) and [the reverse view](final-1-reverse.jpg) with 07–12. The road opens continuously. The regular window spacing, bare sidewalks and absence of planters make these blocks look emptier than the reference.
- [Arrival](final-1-church.jpg) and [WebGL arrival](fallback-1-church.jpg) match the left tower, pair of windows and central portal of 02–06 in broad outline. The tower cap is shallow, the portal lacks detailed masonry and the forecourt is level. The [garden](final-1-park.jpg) has a clear circuit with simple tree masses. It needs organic shade, seating, the basin, stairs and monument detail. These are study forms for ENV_34–37. There is no church interior or vehicle traffic.
- [Wet night on WebGPU](final-4-rain.jpg) and [WebGL 2](fallback-4-rain.jpg) show rain on the approach. The street remains dark away from the plaza. No extra permanent local lights were added to this pass.

| Headless sample | Median draws | Median CPU submission | Median interval |
| --- | ---: | ---: | ---: |
| Day plaza, original → new WebGPU | 144 → 152 | 2.5 → 3.0 ms | 16.7 ms |
| Day gate, original → new WebGPU | 43 → 50 | 3.1 → 2.5 ms | 16.7 ms |
| Day church, WebGPU / WebGL 2 | 24 / 24 | 1.6 / 1.0 ms | 16.7 ms |
| Day reverse, WebGPU / WebGL 2 | 166 / 166 | 3.2 / 2.5 ms | 16.7 ms |
| Wet night, WebGPU / WebGL 2 | 37 / 26 | 3.3 / 3.1 ms | 16.7 ms |

[Baseline](before.json) · [WebGPU](final.json) · [WebGL 2](fallback.json). The production entry rose from 1,065,556 to 1,084,192 bytes, or 327,144 to 335,108 bytes with gzip level 6. No new image or model downloads. No cold-network or physical phone measurements. Frame intervals were display-limited. CPU submission excludes GPU completion and is noisy over these 1.5 s samples.

Route data © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), via [REF_06](../REF_06/README.md). See the [card](../../done/ENV_33_OPEN_SAN_FRANCISCO.md) for the tested revision and suite results.
