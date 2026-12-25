# MOD_01 — First list of dead code, for MOD_19

Baseline `d86bbd2c`. Nothing was changed. MOD_19 completes this list and MOD_20 removes what is approved.

How each entry was checked: `tools/modules/map.mjs`, a text search in `src`, `tools`, `tests`, `content` and the scripts of `tasks/evidence`, and the reading of each place. For all entries under "Remove" the edits were also tried together in memory: **the type check passes without them, with 0 errors**. No test was run against that trial and no picture was compared.

Sizes: "source" is text in the repository. "Minified" is each file made small on its own, before and after, so it is an estimate and not a second build.

## Remove

| Entry | Lines | Source bytes | Minified bytes |
|---|---|---|---|
| 1. Old outside of the Cathedral | 468 | 20,895 | 12,284 |
| 2. Old Santa Catalina convent | 157 | 7,445 | 4,801 |
| 3. Older drawing of the generated houses | 224 | 12,014 | 7,704 |
| 4. Houses replaced by the generated ones, key N | 30 | 1,485 | 864 |
| 5. Exports nothing uses | 41 | 2,507 | 0, the build already drops most |
| **Together** | **920** | **44,346** | **about 25,700** |

Entry 3 also leaves three parts of `src/northPilot/doorway.json` without a user: `fluted`, `capA` and `capB`, about 12,900 bytes in the build. With them the build loses about 38,500 bytes of 33.7 MB. The gain is a simpler core, not a smaller download.

**1. Old outside of the Cathedral, `?cathedral=old`, DCC_27.** `src/cathedral.ts` (453 lines), two lines and a choice in `src/plaza.ts`, and `towerPools` in `src/fixtureLight.ts`. The only import is the one behind the switch, at `src/plaza.ts:315`. It has its own piece in the build, 11,378 bytes, 5,193 with gzip. `src/nave.ts` stays: the new Cathedral uses it. Three tests still measure the old one: `architecture`, `facades` and `streetJoins`. They must be pointed at `src/cathedralModel/basilica.ts` first, or they stop checking the building in the game. Lines 40–43 of `dcc_27` go.

**2. Old convent, `?convent=old`, DCC_19.** `src/santaCatalina/mode.ts` and the parts of `src/santaCatalina/build.ts` that ask for `oldConvent`, with the function `arch`, which only they call. No test and no tool uses the switch. Two old evidence scripts do.

**3. Older drawing of the generated houses, `?kit=off`, `?balcony=old`, `?doors=old`, DCC_26, DCC_14, DCC_15.** With the kit on, `drawHouse` returns at line 270 of `src/northPilot/houses.ts` and never reaches the 166 lines after it. Go: that block, `pilaster`, `parapet`, `gallery`, `doors`, `fit` and the three switches. Stay: the modelled balcony and the leaves of the doors, which the kit uses. Tests `dcc_14`, `dcc_15` and `dcc_26` compare old with new and need new expectations. **Waits for CORE_43**, which has reserved `src/houseKit` and `tests/dcc_26.test.mjs`.

**4. Houses replaced by the generated ones, `?north=control`, `?north=study`, key N, GEO_08, GEO_11, CORE_33.** `src/northPilot/build.ts` builds both versions in every ordinary game and hides one. Removing the hidden one also saves work and memory at the start. How much was not measured. `?north=off` is another matter, see the questions. Four review tools ask for the comparison and stop working: `tools/geo/pilot/cost.mjs`, `live.mjs`, `route.mjs` and `views.mjs`, 193 lines, 14,561 bytes. Remove them in the same step. `tests/geo_08.test.mjs` needs changes at lines 52–54 and 109–111.

**5. Exports nothing uses.** The name appears in no other code file as this thing:

| File | Name |
|---|---|
| `src/bolivar/layout.ts` | `onBridge` |
| `src/chili/layout.ts` | `pillars` |
| `src/casaMoral/site.ts` | `fronts`, and the type `Front` that only it uses |
| `src/sanAgustin/place.ts` | `outline`, `fronts`, `doors`. Keep the comment with the OpenStreetMap source |
| `src/sanFrancisco/contracts.ts` | `gardenRail`, `props`, and `marker` and `groves` that only `props` uses |
| `src/residents/model.ts` | `FACE_COUNT` |
| `src/generative/adapters/resident.ts` | type `Casting` |
| `src/northPilot/build.ts`, `src/rideControl.ts`, `src/riding.ts` | types `Lot`, `RideControl`, `Rider` |
| `src/houseKit/index.ts` | passes on `HousePart` and `Slot`. Waits for CORE_43 |
| `src/interiors/cafe.ts`, `src/debug/index.ts`, `src/pedestrians.ts` | pass on `openCafe`, `memoryStorage`, `seeded` and `Look`. Users take them from their own files |

**6. Imports and names never read, 25.** Found by `npx tsc --noEmit --noUnusedLocals`. Hardly any bytes, but they are false ties on the map. In `src`: `bolivar/build` climbing · `bolivar/layout` toBridge · `chili/build` openedBolognesi, clip · `crossStreets/build` Mesh · `houseKit/fronts` plinth, walnut · `legSkin` Vector3 · `marina/climbs` blue · `northPilot/houses` Writer · `plaza` links · `portales` Mesh · `progression/storage` ProgressState · `puenteBolognesi/bridge` range, roadway · `sanFrancisco/church` MeshStandardMaterial · `sanFrancisco/forecourt` portal · `sanFrancisco/frontages` stone · `sanFrancisco/layout` A · `sanFrancisco/park` stone · `sanFrancisco/route` east · `santaCatalina/build` Float32BufferAttribute · `sunrise` Color · `terraces` Float32BufferAttribute, approaches. Entries 1 to 4 leave five more: `positionLocal` in `fixtureLight`, `terracotta` and `step` in `northPilot/houses`, `x` and `enc` in `santaCatalina/build`. Afterwards the option can stay on in `tsconfig.json`, so that they do not come back.

[OPTIMIZATION.md](../../OPTIMIZATION.md) still offers `?cathedral=old` and `?kit=off` for comparisons. Change that page in the same step.

## Ask the owner

| Question | What would go | Notes |
|---|---|---|
| **A. The shop study `?pilot` and `&night`** (GEN_12, QA_28) | 13 code files and one data file, 1,484 lines, 67,618 bytes. In the build 31,561 bytes, and six packs in `public/pilot`, 10,084 bytes, copied into every build | QA_28 approved its contracts, and MOD_05–07 want to extract them. `src/generative/resolve.ts` has no other user in the running game. Advice: keep until MOD_07 is done, then ask again |
| **B. The 18 switches that close a place**, such as `?jerusalen=off` (ENV_69–87, CORE_33) | The older, smaller map in every street file. About 400 lines in 42 files name these switches. The saving was not calculated | Depends on A: `?pilot` closes all of them. Five tests (GEN_02, 06, 07, 13, 32) measure the older map. Advice: remove after A, because it makes the street files much simpler for the world builder |
| **C. The Blender portal of San Francisco** `?portal=study` and `control`, key O, `?portalAudit`, and the older church `?sanfrancisco=old` (DCC_08, DCC_20) | `portalStudy.ts` and `oldChurch.ts`, 393 lines, 17,973 bytes. In the build the model of 1,055,800 bytes and most of a piece of 46,823 bytes | QA_32 put the portal on hold, not rejected: the photographs show plain brick. The study needs the older church, so both go together. `tests/gen_02` is fixed to the older church. Advice: remove. It is the largest saving in the build |
| **D. The five-part story** `src/progression` (CORE_04) | 6 code files and a page, 739 lines, 37,376 bytes, and `tests/progression.test.mjs`, 443 lines. Nothing in the build | Replaced by the campaign of the master design. Only the development tools still use it, for places and saves. `src/debug` must change too. The roadmap keeps the old story "for history and possible reuse" |
| **E. The dawn study** `?sunrise`, the link "Estudio →" in the plaza, `&measure`, and `?calibration` (ENV_02, CORE_02) | `sunrise.ts` 326 lines and `calibration.ts` 52 lines, 16,518 bytes. In the build 9,218 bytes and a little more | Players can see the link. Two tests and `tools/capture.mjs` use them |
| **F. The camera study** `?camera=lab` (SZ_21) | A few lines in `walk.ts`. The cameras themselves stay, the campaign uses them | Open: make the shoulder and first-person views normal, or drop the switch |
| **G. The switch between two cities**, `?citySwitch`, `?cityFrame`, and the invented city Harbor (SZ_01) | 151 lines, 6,043 bytes. Nothing in the build | Useful as proof that the engine is not tied to Arequipa. Advice: keep until MOD_15 has its own example |
| **H. Tools of finished studies** | Fountain and WebGL drift (QA_12–17): 6 tools, 3,016 lines, 172,339 bytes, and 6 tests, 906 lines. Heads, bodies and motion research (GEN_25, 26, 38, 40): 8,155 lines with their data, 415,982 bytes | Nothing in the build. They let someone repeat old evidence. GEN_45 and GEN_46 are open and may need the second group. Several tools build on each other and `check-leaf-texture.mjs` belongs to another subject |
| **I. Pushing the bicycle on foot**, `pushHold` in `src/riding.ts` (ANIM_09) | 10 lines and its test | Works, but the game never does it. Wanted later? |
| **J. `?reflections=low`** (ART_06) | One condition in `start.ts` and one name in the city switcher | In the README as an option for WebGPU. No test or tool uses it, and the quality setting may cover it |

## Keep

| What | Why |
|---|---|
| `src/cities/arequipa/pursuit.ts`, 176 lines | Only a test uses it today. SZ_20, mission M02, needs it |
| `src/cities/arequipa/nodeManifest.mjs` and `.d.mts`, `pilotCity.ts`, `src/generative/pilotCity.ts`, `src/generative/camera/pilot.ts` | Used by the pack compiler, by review tools and by tests. The last two go with question A |
| `src/generative/motion/actions/clip.d.ts` | Types of `clip.mjs`. The compiler needs it although nothing imports it |
| `public/terrain.txt` | No code names it. It is the notice the height data requires |
| Nine pictures in `assets/textures`: grass, palm bark, cobbles, 20,844,264 bytes | Not in the build. They are the sources of the small ones, with their CC0 record, and `tools/materials.py` names them |
| `?parts=baked` (CORE_40) | Finished comparison, only a few lines. But `tools/ground/coplanar.mjs` (ENV_90) opens the game with it to look for overlaps, and `tests/core_40` uses it. Remove once that tool can read shared parts |
| Exports only tests use | 184 in `src`. 152 are used inside their file too, so only the word `export` is for the test. The rest are mostly names passed on by `src/progression/index.ts` (question D). Used by no game code, small test helpers: `copyAt`, `approach`, `bounds` in `mercaderes/displays`, `gradients`, `names` in `houseKit`, `pull`, `districtPaths`, `routePreview` |
| 255 exports used only inside their file | Removing the word saves nothing. Worth doing file by file when a file moves into a library |
| 56 tools no code calls | Run by hand and named in the README, in cards or in evidence. The two without any mention by full path are `tools/residents/lineup.html` and `tools/generative/kimodo/generate.py`, which its own README names |

## Every address switch

"Used by" counts tests / tools / evidence scripts whose text contains the switch after `?` or `&`. Cards are in `tasks/done` unless noted.

**Current options**

| Switch | What it does | Card | Used by | Verdict |
|---|---|---|---|---|
| `play` | Starts walking | CORE_03 | 23 / 10 / 165 | keep |
| `campaign=opening` | First missions | SZ_18, SZ_19 | 3 / 1 / 6 | keep |
| `replay=M01` | Plays a finished mission again | SZ_18 | 0 / 0 / 1 | keep |
| `quality=auto, low, medium, high` | Graphics level | ART_03 | 1 / 13 / 178 | keep |
| `city=arequipa` | Chooses the city. The build has one | SZ_01 | 0 / 0 / 2 | keep |
| `reflections=low` | Simpler reflections on WebGPU | ART_06 | 0 / 0 / 0 | ask J |
| `sunrise` | Dawn study | ENV_02 | 1 / 1 / 0 | ask E |

**For tests and tools**

| Switch | What it does | Card | Used by | Verdict |
|---|---|---|---|---|
| `walkAudit` | Writes the walker's state on the page | CORE_03 | 4 / 4 / 75 | keep |
| `rainAudit` | Draws on request, places the camera at a front | FX_04 | 0 / 8 / 1 | keep |
| `gardenAudit` | Counts the plants | before the first commit | 0 / 1 / 0 | keep with `material-route.mjs` |
| `arcadeDepth` | More views of the arcades | ENV_17 | 0 / 2 / 0 | keep, in the README |
| `weatherAudit` | More views of the street corners | ENV_18 | 0 / 1 / 0 | keep, in the README |
| `sceneryAudit` | More views of paving and arches | ART_03 | 0 / 1 / 0 | keep |
| `fountainAudit` | Two close views of the fountain | ENV_19 | 0 / 1 / 0 | keep, in the README |
| `naveAudit` | Five views in the nave | ENV_15 | 0 / 1 / 0 | keep |
| `measure` | Times the graphics card in the dawn study | ENV_02 | 1 / 0 / 0 | ask E |
| `calibration` | Material test scene | CORE_02 | 1 / 0 / 1 | ask E |
| `portalAudit` | Opens the portal study to scripts | DCC_08 | 0 / 0 / 3 | ask C |
| `citySwitch`, `cityFrame` | Two cities, development only | SZ_01 | 0 / 0 / 1 | ask G |

The five sets of extra views are about 60 lines of `tour.ts`. They could later become one switch.

**Finished comparisons**

| Switch | What it does | Card | Used by | Verdict |
|---|---|---|---|---|
| `cathedral=old` | Cathedral built by code | DCC_27 | 1 / 0 / 1 | remove |
| `convent=old` | Convent of boxes | DCC_19 | 0 / 0 / 2 | remove |
| `kit=off` | Houses without the Blender kit | DCC_26 | 2 / 0 / 0 | remove after CORE_43 |
| `balcony=old` | Plain balcony | DCC_14 | 1 / 0 / 1 | remove after CORE_43 |
| `doors=old` | Plain doors | DCC_15 | 1 / 0 / 0 | remove after CORE_43 |
| `north=study, control` | Generated and replaced houses, key N | GEO_08 | 1 / 4 / 0 | remove |
| `sanfrancisco=old` | Church before the Blender model | DCC_20 | 3 / 0 / 1 | ask C |
| `parts=baked` | A copy of each part in every house | CORE_40 | 1 / 1 / 3 | keep for now |
| `jerusalen=off` | Closes Jerusalén | ENV_69 | with others | ask B |
| `ugarte=off`, `zela=off` | Jerusalén ends earlier | ENV_72, ENV_73 | with others | ask B |
| `moran=off` | Closes General Morán | ENV_74 | with others | ask B |
| `grau=off`, `graueste=off` | Closes the loop, or its east side | ENV_75, ENV_76 | with others | ask B |
| `chili=off`, `villalba=off` | Closes the river, or the park road | ENV_77, ENV_80 | with others | ask B |
| `bolivar=off`, `ugarteoeste=off`, `moraloeste=off` | Closes the west in steps | ENV_81, ENV_82, ENV_83 | with others | ask B |
| `agustin=off`, `cruzverde=off`, `bolognesi=off`, `marinasur=off` | Closes the south-west in steps | ENV_84–87 | with others | ask B |
| `interiors=off`, `shop=off` | Closes the café, or the shop | ENV_60, ENV_62 | with others | ask B |
| `north=off` | No generated houses | GEO_08, CORE_33 | with others | ask B |

**Open**

| Switch | What it does | Card | Used by | Verdict |
|---|---|---|---|---|
| `detail=full, simple, 12` | Distance of the full house parts | CORE_43, in progress | 1 / 0 / 0 | keep until CORE_43 and ENG_01 are done, then remove |
| `edges=off` | Edges without smoothing | CORE_43, in progress | 0 / 0 / 0 | the same |
| `sectors=60, off` | Memory for the streets | GEO_09, CORE_39 | 0 / 3 / 23 | keep. CORE_25 on phones needs it, and `coplanar.mjs` |
| `camera=lab` | Shoulder and first-person view | SZ_21 | 1 / 0 / 0 | ask F |
| `portal=study, control` | Blender portal, key O | DCC_08, QA_32 on hold | 1 / 0 / 3 | ask C |
| `pilot`, `night` | Shop study with a greeting | GEN_12, QA_28 | 5 / 2 / 8 | ask A |

`shop` without `off` no longer does anything, because `shopByDefault` in `src/places.ts` is fixed to true. That constant can go with question B, and `tests/env_62` names it.

## Left for MOD_19

Old worktrees and branches that were not merged. Functions that nobody calls in Python tools. Unused files in `references/` and `assets-source/`, which the script does not read. The size of the older map in question B. Tests that would go with each entry, run against the removal.
