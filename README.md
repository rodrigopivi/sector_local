# Sector Zone: Arequipa

[Product design](GAME_DESIGN_PLAN.md) · [Engine plan](tasks/SECTOR_ZONE.md) · [Brief](TASK.md) · [Board](tasks/README.md) · [Roadmap](tasks/ROADMAP.md) · [Agent instructions](AGENTS.md) · [Parallel work](tasks/PARALLEL.md) · [Ideas](tasks/IDEAS.md)

## Explore in third person

Phones and tablets require landscape orientation. Rotate to enter the game. Manual lighting and rain controls are hidden on mobile. Mission weather still applies automatically. Turning upright pauses play until you rotate back, preserving any open pause menu. Desktop windows can use either orientation. Press P or tap pause to change language, exploration hint duration, camera sensitivity, volume and resolution.

**Places** — `?play` includes Calle Jerusalén with the east end of Moral, the café in the lane behind the Cathedral, the textile shop La Vicuña on Mercaderes, the generated houses in the north, and Puente Grau over the Río Chili with Avenida La Marina below, the road round Parque Héroes Navales, Calle Villalba, and the loop back to Santa Catalina by Calle Zela, Calle Simón Bolívar, Calle Ugarte and Calle Moral, with Casa del Moral on its corner, and back to the square by Calle San Agustín, past its church. South of San Agustín, Calle Cruz Verde and Calle Sucre lead to Calle Puente Bolognesi, which returns to the square and General Morán. Avenida La Marina goes on south under Puente Bolognesi. Ugarte, Moral and San Agustín climb from it to Villalba, and Calle Puente Bolognesi goes down to its bridge. To compare, turn one off with `jerusalen=off`, `chili=off` (the bridge and the river), `villalba=off`, `bolivar=off`, `ugarteoeste=off`, `moraloeste=off`, `agustin=off`, `cruzverde=off`, `bolognesi=off`, `marinasur=off`, `interiors=off` (café and shop), `shop=off` or `north=off`. `?play&north=study` starts among the northern houses, and **N** swaps them with the houses they replaced.

**Camera study** — Open `?play&camera=lab` without a pilot or campaign. Press **V** or tap the current view to cycle **3PP → OTS → FPS**. In OTS, press **X** or tap **Hombro** to swap shoulders. From third person, hold the right mouse button over the scene for temporary shoulder aim. Drag or swipe to look, move independently with WASD or the pad, and use the wheel or the touch **2×** button to zoom while aiming. The sensitivity setting also scales aim. Reduced motion switches immediately. This study changes the camera only and grants no items, attacks or progression.

**Operation Clean Plaza** — Open `?campaign=opening` on desktop or in landscape on mobile. On the south path, press **E** or tap **Aceptar**. Clear the four pigeon groups in any order. Use **V** or tap **3PP** for the over-the-shoulder camera. In OTS, press **G** or tap **Apuntar** to look through the rifle sight. Press **G** again or tap **Bajar** to lower it. You can also hold the right mouse button in OTS for a temporary sight view. You can shoot from either view. Drag to line up the paving under the birds within 21 m. Use **Z**, the locked primary mouse button or **Dispersar**. Reposition if your view or line of fire is blocked. If the birds take off early, back away and let them land. Keep the silencer on (**B** to toggle) and wait for **✓ Despejado** to avoid panic and patrol detection. **Q** or **Salir** abandons the attempt and restores exploration.

The campaign records the air rifle and cash once, with extra cash for a clean run. **Continuar** loads the M02 preview north of the fountain after a local save. Add `&replay=M01` to revisit the completed job. Session-only progress ends on reload. The full FPS toggle unlocks after M13. Pilot links take precedence.

Append `?play` to the local URL or choose **Caminar** in the tour. One visible protagonist starts on the south path facing the fountain. Drag to orbit independently or click the scene to capture the mouse where supported. Press **Esc** to release it. Scroll to zoom and press **C** to restore the default view behind the character. Use **WASD** to walk relative to the camera. Keep moving for two seconds to run automatically. Hold **Shift** to sprint immediately and press **Space** to jump. Press **E** to explore your surroundings and **H** for a hint. Press **P** or select **Ⅱ** to pause. Resume with **P**, **Esc** or **Continuar**. On touch screens, push the left pad partway to keep walking, hold at its edge for two seconds to run or pull beyond it to sprint. Drag the scene with another finger and tap **Saltar** or **Explorar**. All three paces accelerate progressively. Releasing movement at full sprint takes 0.25 seconds and 1 m to stop on clear ground. Pause, blur and resizing stop horizontal motion immediately. With the mouse free, **Esc** or **Volver al recorrido** restores the selected guided viewpoint and slider position. Re-entering starts a fresh walk.

Walk around the chained fountain garden, cross the road and pass through the central gate to climb the Cathedral steps. Turn left at the central crossing for the organ. The camera moves closer when a wall or column is behind you, then pulls back as you clear it. The base URL still opens the guided tour. See the [third-person traversal review](tasks/evidence/CORE_07/README.md). This traversal preview has no story objectives yet.

Face **San Agustín**, **Flores** or **Municipalidad** from the plaza. Enter the arch just right of center and look for the green **ESCALERA** sign. Climb to the landing and turn right. The middle passage marked **GALERÍA** leads to the second-floor balcony. The far flight marked **AZOTEA** leads up to the roof. Use **BAJADA** to return. These are provisional game routes. [Portal staircase review](tasks/evidence/ENV_22/README.md).

While walking, the canvas emits `plaza-action` events with `detail: { action, pressed }` for the first press and final release of a logical button. See [the action map](src/input.ts). The first mouse click captures the pointer. Subsequent mouse buttons and the reserved R and F keys only report intent. Story and encounter modules must validate context before responding. The current exploration feedback uses in-game distances and grants no progression.

### Character motion

Walking, jogging and sprinting blend automatically from actual travel. The slowed gait also responds to partial thumbstick movement. Arm timing uses short samples from the [Carnegie Mellon Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) (02_01 and 02_03, funded by NSF EIA-0196217). Foot placement uses the local rig and a distance-based contact solver. See [motion sources, comparisons and limitations](tasks/evidence/ANIM_02/README.md).

The carving on the front of La Compañía is a relief derived from the photograph [Arequipa Iglesia de la Compania de Jesus](https://commons.wikimedia.org/wiki/File:Arequipa_Iglesia_de_la_Compania_de_Jesus.jpg) by Unukorno, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0). Its light was flattened, its columns masked and a bird removed. See [how it was made](tasks/evidence/DCC_17/README.md).

The shared clip library being prepared for residents includes a walk and a sitting motion generated offline with [NVIDIA Kimodo SOMA-RP v1.2](https://github.com/nv-tlabs/kimodo), whose text encoder is built with Meta Llama 3. The models are development tools and are not part of the game. See [how the clips were made](tasks/evidence/GEN_49/README.md).

## Guided tour

The default scene is a scale study of Plaza de Armas with the [Cathedral exterior](tasks/evidence/ENV_03/README.md). Inspect the [three portales](tasks/evidence/ENV_04/README.md) from Calle Flores, Galería municipal, Bandera and Bóvedas. Select a view, drag the scene to look around and move the slider to approach the fountain on five guided routes. Choose **Ingreso** and move the slider right to enter the [Cathedral](tasks/evidence/ENV_08/README.md) and turn toward the organ. Slide left to retrace the path. The 29 fixed views include Nave, Altar and Órgano. In the guided tour the camera follows surveyed paths without player physics. Inspect the [animated fountain](tasks/evidence/ENV_05/README.md) from Pileta, Cascadas, Tuturutu and Trompeta. Choose Jardines, Paseo or Alameda to inspect the [gardens](tasks/evidence/ENV_06/README.md). Bay counts, heights, planting positions and the trumpet bearing are provisional. Choose Chachani, Misti or Pichu Pichu for [elevated skyline views](tasks/evidence/ENV_07/README.md).

Append `?calibration` for the CORE_02 material test. Both scenes prefer WebGPU with WebGL 2 fallback. One unit is one metre. The layout uses [OpenStreetMap contributor data under ODbL](https://www.openstreetmap.org/copyright). See the [survey](tasks/evidence/REF_01/README.md).

## Local development

Use Node.js 22.19 and npm 11 as tested. Run from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Ctrl+C to stop it.

## Offline asset authoring

Blender is optional. The [Blender workflow and roadmap](tasks/BLENDER.md) starts with an offline toolchain and a San Francisco Church portal comparison. Export scripts and game integration are planned. Use the existing npm commands for development and deployment. Keep authoring files out of the static build.

For a landmark study, begin with the current procedural builder and a matched reference view. Preserve gameplay anchors and collision. Record source rights and export settings alongside the candidate. Follow the [asset review matrix](tasks/BLENDER.md#san-francisco-portal-review) before proposing a replacement.

## Verification and deployment

- `npm run typecheck` runs strict TypeScript checks.
- `npm run build` checks types and generates the production files in `dist/`.
- `npm run preview` serves the existing build locally.
- `npm test` builds and tests the nested production URL in headless Google Chrome. Install Chrome locally first. The test exercises desktop resizing, the mobile rotation prompt, landscape play and missing WebGL 2. Set `CAPTURE_DIR=tasks/evidence/CORE_02` before the command for desktop backend comparisons. Use `PLAZA_DIR=/tmp/plaza npm test` for the guided views.
- `python3 tasks/check.py` validates task dependencies, active owners and write reservations. Run `python3 tests/test_dispatch.py` for isolated workflow tests.

Copy the contents of `dist/` to a static HTTP host at the root or a subdirectory such as `/games/aqp/`. Keep the assets folder beside index.html and use a trailing slash on the directory URL. Runtime assets are local.

## Startup budget

Run `node tools/startup-budget.mjs` separately from the browser test suite. The command builds a production preview and checks four cold loads against the 30,000,000-byte limit through first control. It writes `qa-output/QA_10/report/startup-budget.json`. Set `STARTUP_DIST=dist` to measure an existing build. [Integrated measurements](tasks/evidence/QA_10/integration.md) · [Method and options](tasks/evidence/QA_10/README.md)

## Street texture preview

Choose Graphics in the pause menu. A valid `?quality=auto`, `low`, `medium` or `high` overrides the saved choice on launch. Low and Medium keep preview paving and cap pixel density at 1× and 1.5×. High allows 2× and streams detailed paving after launch. Resolution scales the capped density. At 1× Low and Medium look the same. Auto starts Low on coarse pointers and High elsewhere. After three consecutive two-second windows below 50 fps during active play with detail and residents ready, Auto drops from High to Medium for the session. Manual choices stay fixed.

The opening bar tracks preparation stages. Retry reloads the current link after a failed startup, missing environment or missing residents, so unsaved movement resets. If only detailed paving fails, retry keeps you in place. See [loading and recovery checks](tasks/evidence/CORE_05/README.md).

Open the [comparison gallery](tasks/evidence/ART_03/index.html) locally or see the [measurements and visual review](tasks/evidence/ART_03/README.md).

## Animation timing

The plaza targets 60 animation frames per second or 30 when the primary pointer is coarse. Run `npm run build` followed by `node tools/frame-route.mjs` for a local timing sample under `qa-output/CORE_06/replay`. [Compare the matched views](tasks/evidence/CORE_06/index.html) and [read the headless measurement limits](tasks/evidence/CORE_06/README.md).

## Photo review

[Inspect rainy Cathedral doorways](tasks/evidence/FX_05/index.html) and [review the GPU results](tasks/evidence/FX_05/README.md). WebGPU skips the plaza mirror when the Cathedral walls hide the wet paving.

Open the [A2P comparison gallery](tasks/evidence/QA_08/index.html) locally to inspect the reference photography alongside the ART_02 baseline. Choose a location or use the arrow keys. The gallery is separate from the game build. Run `node tools/check-gallery.mjs` to verify images, links and navigation in Chrome.

[Compare the stone and paving pass](tasks/evidence/ART_05/index.html) using the divider, lighting and renderer controls. See the [material route](tasks/evidence/ART_05/README.md) for cost measurements and reproduction steps.

Inspect the [Cathedral and arcades](tasks/evidence/ENV_10/index.html) against the photo library. In the plaza, choose **Torre**, **Arco oeste**, **Puerta oeste**, **Puerta este** or **Soportales** for the new architectural views. Run `node tools/check-material-viewer.mjs` to check the comparison pages.

[Compare the gardens and street furniture](tasks/evidence/ENV_11/index.html) before and after ENV_11. Select Jardines, Alameda, Galería or Misti to step through camera pans. The [garden report](tasks/evidence/ENV_11/README.md) includes measurements on both renderers.

[Compare Tuturutu and the fountain](tasks/evidence/ENV_12/index.html) at dawn and dusk. Choose Pileta or Tuturutu and play the water sequence. The [fountain report](tasks/evidence/ENV_12/README.md) covers landing tests and rendering costs.

[Compare the gardens and fountain walk](tasks/evidence/ENV_20/index.html) at eye level. Choose the night walk to switch between dry and rainy paving at four positions.

[Inspect the revised bronze and cascades](tasks/evidence/ENV_19/index.html) at dawn and night. Choose Falling water to play the matched sequence, or open `/?fountainAudit` in the game for Bronce and Caída.

[Compare the buildings behind the arcades](tasks/evidence/ENV_17/index.html) at all six street corners, above the roofs and beside a recessed door. Open the preview with `/?arcadeDepth` to access the extra views. [See the estimated dimensions and tests](tasks/evidence/ENV_17/README.md).

[Inspect the arcade finishes](tasks/evidence/ENV_16/index.html) at dawn, in afternoon shade and under the lantern. [See the single-bay study and costs](tasks/evidence/ENV_16/README.md).

[Compare the streets beyond the plaza](tasks/evidence/ENV_14/index.html) at dawn and night. Follow the San Agustín walk or inspect the skyline around Misti. [Review the measurements and provisional geometry](tasks/evidence/ENV_14/README.md).

[Review the latest nave lighting](tasks/evidence/ENV_15/index.html) from the center aisle, both sides and an oblique sanctuary view. [See the lighting notes and costs](tasks/evidence/ENV_15/README.md).

[Compare the Cathedral interior](tasks/evidence/ENV_13/index.html) with the nine reference photos. Choose Piso for floor reflections or Ingreso for the route to the organ. See the [interior report](tasks/evidence/ENV_13/README.md) for unsurveyed details.

## Plaza lighting

Select **Amanecer**, **Tarde**, **Ocaso**, **Erupción** or **Noche** above the view controls to [compare lighting](tasks/evidence/ART_06/index.html). The camera stays in place as the light changes. With reduced motion enabled, the new state appears immediately. Choose **Torre y pileta** for a closer view of the dry night lighting. WebGL 2 uses the cheaper environment reflection path. Append `?reflections=low` to select it on WebGPU. See the [lighting report](tasks/evidence/ART_06/README.md). The eruption sequence remains separate.

Toggle **Lluvia** in **Tarde**, **Ocaso**, **Erupción** or **Noche**. Rain loads on demand and stays on between these presets. **Amanecer** restores dry weather. Choose **Catedral** for reflections or open the preview with `/?weatherAudit` to inspect the barriers at the four street corners. [Compare the night lighting, weather and barriers](tasks/evidence/ENV_18/index.html) or review the [cost and shelter checks](tasks/evidence/FX_04/README.md). Story triggers and audio remain pending.

## Sunrise study

Select **Estudio →** in the plaza or append `?sunrise` to the local URL. Choose Portal, Piedra, Galería, Conjunto or Fachada to inspect the isolated architectural sample. The study loads about 21.8 MB of textures and HDR lighting on demand. Use **← Plaza** to return.

Run `SUN_DIR=tasks/evidence/ENV_02 npm test` to refresh the five screenshots and print the headless GPU measurements. The `?sunrise&measure` route requests renderer timestamps when supported. Empty timings indicate that the browser did not supply them.

## Reproducible visual review

Run `QA_DIR=/tmp/aqp-review npm run qa` with Google Chrome installed. Omit QA_DIR to write to the ignored qa-output folder. Historical evidence stays unchanged. Two fresh pages per viewport (desktop 1280 × 720 and compact 800 × 450, DPR 1) exercise 35 dawn views, 32 additional lighting comparisons and five study poses against the production build. These are capture sizes, independent of future game quality settings.

The harness freezes the date, animation timestamps, performance clock and random seed. It hides the HUD and requests reduced motion. After the initial render sequence, two consecutive identical screenshots settle the pose. Any disagreement raises the requirement to three consecutive identical screenshots. The default limit is eight captures. Each page settles independently. An unstable pose or a single differing settled PNG hash across pages fails the run.

Inspect the run JSON and transient PNGs even on a passing run. Browser timings include scheduling overhead. Compare builds on the same renderer and machine. [QA_09 documents the measurements and limitations](tasks/evidence/QA_09/README.md).

For diagnostics, QA_POSES selects comma-separated pose names in route order. QA_RUNS sets fresh pages per viewport (at least two). QA_SAMPLES sets a minimum capture count and raises the limit when above eight. Leave these and LIGHT_REVIEW unset for the full acceptance matrix. Use separate QA_DIR folders for each invocation.

To prove the error guard, run `QA_INJECT=1 QA_DIR=/tmp/aqp-error npm run qa`. Expect a nonzero exit mentioning QA sentinel. Remove the inline QA_INJECT setting to resume normal checks. Injection is confined to the test page.
