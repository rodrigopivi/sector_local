# MOD_01 — The modules and their ties

Baseline `d86bbd2c`, 24 December 2026. Made with `node tools/modules/map.mjs`. It reads the code, changes nothing and takes about 2 seconds. Add `--out FILE` for the whole map as JSON, about 0.9 MB. The map is not stored here because it can be made again at any time. The first list for the clean-up is in [dead-code.md](dead-code.md).

The mapping opened no browser. The coordinator added the start-up and scene figures below.

## In short

- No file needs itself in a circle at load time. That holds for normal imports and for imports on demand. There are 4 circles that close only through types, and types vanish in the build.
- First extraction: `src/generative/identity.ts`. It imports nothing.
- `validate.ts`, `session.ts` and `resources.ts` come next. They are almost free of the game.
- The house and street builders are the opposite. They are tied to Three.js, to the map of Arequipa and to each other.
- Two ties surprise. The game loads code from `tools/` and map data from `tasks/evidence/`.

## Circles

Groups of files that reach each other only when types are counted:

| Files | Short example |
|---|---|
| 9 | `bolivar/walkers.ts` and `pedestrians.ts`. All the street walkers take the type `Route` from the crowd |
| 5 | `traversal.ts` and `vehicles/parking.ts`, with `bicycleModel.ts`, `sanFrancisco/park.ts` and `route.ts` |
| 2 | `cities/arequipa/cleanPlaza.ts` and `opening.ts` |
| 2 | `passage.ts` and `streets.ts` |

They do no harm today. The second one matters for the world builder: collision, parked bicycles and the park could not move one by one. Moving the shared types to a small file of their own opens it.

## What the page does not reach

Seven files of `src` are outside the page: `cities/arequipa/nodeManifest.mjs` with its type file, `cities/arequipa/pilotCity.ts`, `cities/arequipa/pursuit.ts`, `generative/pilotCity.ts`, `generative/camera/pilot.ts` and `generative/motion/actions/clip.d.ts`. None is simply dead: tools, tests, the compiler or a coming mission need them. Fourteen more exist only on the development server: `src/debug`, `src/progression` and the city switcher.

## `src/generative`

"Nothing" in the fifth column means that the file uses only its own folder or nothing at all.

| File | Lines | Three.js | Browser globals | Takes from outside its own folder | Used by: game / tools / tests |
|---|---|---|---|---|---|
| `adapters/bicycle.ts` | 113 | yes | none | `vehicles/bicycleModel.ts`, `vehicles/parking.ts` | 2 / 1 / 2 |
| `adapters/frontage.ts` | 79 | no | none | `mercaderes/build.ts` (type), `mercaderes/frontages.ts`, `mercaderes/route.ts` | 1 / 1 / 3 |
| `adapters/resident.ts` | 185 | no | none | `residentLooks.ts` | 2 / 1 / 3 |
| `architecture/block.ts` | 61 | no | none | `content/districts/mercaderes/block-01.json`, `mercaderes/route.ts` | 4 / 0 / 1 |
| `camera/pilot.ts` | 11 | types | none | `traversal.ts` (type) | 0 / 1 / 3 |
| `capabilities/climate.ts` | 15 | no | none | nothing | 0 / 0 / 0 |
| `capabilities/index.ts` | 186 | no | none | nothing | 5 / 0 / 4 |
| `city/clearance.ts` | 27 | no | none | `traversal.ts` (type) | 4 / 1 / 1 |
| `city/document.ts` | 41 | no | none | nothing | 2 / 2 / 0 |
| `city/encounter.ts` | 177 | yes | document, localStorage, window | `pedestrians.ts` (type), `residents/pilot.ts` (type), `traversal.ts` (type), `walk.ts` (type) | 1 / 0 / 1 |
| `city/manifest.ts` | 115 | no | none | nothing | 2 / 0 / 1 |
| `city/session.ts` | 47 | no | none | nothing | 2 / 0 / 1 |
| `city/shot.ts` | 110 | yes | none | `traversal.ts` (type) | 0 / 0 / 0 |
| `city/start.ts` | 29 | no | none | `renderer.ts` (type) | 3 / 0 / 1 |
| `city/switcher.ts` | 98 | no | document, window | nothing | 1 / 0 / 0 |
| `contracts.ts` | 179 | no | none | nothing | 1 / 0 / 0 |
| `dialogue/pilot.ts` | 168 | no | none | nothing | 0 / 1 / 2 |
| `identity.ts` | 139 | no | none | nothing | 2 / 2 / 1 |
| `keeperLight.ts` | 18 | types | none | nothing | 1 / 0 / 2 |
| `launchRecovery.ts` | 159 | no | none | nothing | 1 / 0 / 1 |
| `mission/bridge.ts` | 119 | no | none | nothing | 3 / 0 / 6 |
| `mission/checkpoints.ts` | 54 | no | none | nothing | 0 / 0 / 0 |
| `mission/graph.ts` | 106 | no | none | nothing | 1 / 0 / 4 |
| `mission/pilot.ts` | 126 | no | none | nothing | 1 / 1 / 3 |
| `motion/actions/clip.d.ts` | 25 | no | none | nothing | 0 / 0 / 0 |
| `motion/actions/library.ts` | 60 | no | crypto | `tools/generative/clips/clip.mjs` | 1 / 0 / 1 |
| `motion/actions/resident.ts` | 242 | yes | none | `tools/generative/clips/clip.mjs` | 2 / 0 / 1 |
| `motion/actions/resolve.ts` | 155 | no | none | nothing | 0 / 0 / 1 |
| `motion/contact/resident.ts` | 288 | yes | none | `footPlant.ts` (type) | 2 / 0 / 0 |
| `motion/seating/body.ts` | 146 | yes | none | nothing | 0 / 0 / 0 |
| `motion/seating/resident.ts` | 187 | yes | none | `residents/pilot.ts` (type), `tools/generative/clips/clip.mjs` | 2 / 0 / 0 |
| `motion/seating/seat.ts` | 112 | no | none | `footPlant.ts` (type) | 3 / 0 / 0 |
| `pilot.ts` | 4 | no | none | `cities/arequipa/market.ts` | 1 / 1 / 4 |
| `pilotCity.ts` | 2 | no | none | `cities/arequipa/pilotCity.ts` | 0 / 1 / 1 |
| `resolve.ts` | 302 | no | none | nothing | 3 / 1 / 7 |
| `resources.ts` | 94 | no | none | nothing | 0 / 1 / 3 |
| `session.ts` | 159 | no | none | nothing | 1 / 1 / 3 |
| `validate.ts` | 310 | no | none | `content/schema/pack.v1.schema.json` | 2 / 3 / 10 |

What this says:

- **Free of the game:** `identity.ts`, `contracts.ts`, `resolve.ts`, `resources.ts`, `session.ts`, `mission/graph.ts`, `mission/checkpoints.ts`, `mission/bridge.ts`, `capabilities/`, `city/document.ts`, `city/manifest.ts`, `city/session.ts`, `motion/actions/resolve.ts`, `launchRecovery.ts`. Some still know the game by name. `mission/bridge.ts` is written for the campaign, and `launchRecovery.ts` builds the Spanish and English note on the page.
- **One tie:** `validate.ts` imports `content/schema/pack.v1.schema.json`. The file must be handed in from outside (MOD_05).
- **Tied:** the three adapters, `architecture/block.ts`, `city/encounter.ts` and the resident motion. They are the game's side and should stay there.
- **Used only by the shop study `?pilot`:** `resolve.ts`, the adapters, `dialogue/pilot.ts`, `mission/pilot.ts`, `city/encounter.ts`, `city/session.ts`, `city/shot.ts`, `keeperLight.ts`. If the study goes, `resolve.ts` loses its last user in the running game, just before MOD_05 extracts it. See the questions in the other file.

## `src/northPilot`

| File | Lines | Three.js | Browser globals | Takes from outside its own folder | Used by: game / tools / tests |
|---|---|---|---|---|---|
| `balcony.json` | 1 | no | none | nothing | 0 / 0 / 1 |
| `build.ts` | 181 | yes | document, window | `crossStreets/layout.ts`, `generative/identity.ts`, `houseParts.ts`, `santaCatalina/layout.ts`, `santaCatalina/shops.ts`, `streetFacade.ts` | 5 / 0 / 4 |
| `doorway.json` | 1 | no | none | nothing | 0 / 0 / 1 |
| `houses.ts` | 438 | no | location | `houseKit/fronts.ts`, `houseParts.ts`, `sanFrancisco/frontages.ts`, `santaCatalina/shops.ts` (type), `streetFacade.ts` (type) | 0 / 0 / 5 |
| `lots.json` | 99 | no | none | nothing | 0 / 1 / 1 |
| `mode.ts` | 19 | no | location | `places.ts` | 2 / 0 / 1 |

`build.ts` needs only `stream` from the core. For the rest it needs the houses of San Francisco and Santa Catalina, `streetFacade.ts`, `houseParts.ts` and the sidewalk heights of two streets. `lots.json` is map data of Arequipa. `streetFacade.ts` itself has 27 users in `src`, takes Three.js and reaches the lamps, the stone and the shop signs. It should not be the first thing to move.

## `src/sectors.ts`

| File | Lines | Three.js | Browser globals | Takes from outside its own folder | Used by: game / tools / tests |
|---|---|---|---|---|---|
| `sectors.ts` | 189 | yes | none | `blocks.ts` | 1 / 0 / 4 |

It frees graphics memory by block. It knows Three.js inside out, and `blocks.ts` holds the block limits of Arequipa. It stays in the game.

## `tools/geo`

| File | Lines | Three.js | Browser globals | Takes from outside its own folder | Used by: game / tools / tests |
|---|---|---|---|---|---|
| `audit/inspect_dwg.py` | 99 | no | none | nothing | 0 / 0 / 0 |
| `blocks/build.py` | 112 | no | none | nothing | 0 / 0 / 0 |
| `blocks/check.py` | 47 | no | none | nothing | 0 / 0 / 0 |
| `blocks/derive.py` | 126 | no | none | nothing | 0 / 0 / 0 |
| `coordinates/check-plan.mjs` | 45 | no | process | nothing | 0 / 0 / 0 |
| `coordinates/frame.mjs` | 47 | no | none | nothing | 0 / 0 / 4 |
| `extract/build.mjs` | 120 | no | process | nothing | 0 / 0 / 0 |
| `extract/map.mjs` | 116 | no | none | nothing | 0 / 0 / 3 |
| `frontages/build.mjs` | 125 | yes | none | `generative/identity.ts`, `streetFacade.ts`, `tasks/evidence/GEO_06/blocks.json` | 0 / 0 / 1 |
| `frontages/preview.mjs` | 58 | no | none | nothing | 0 / 0 / 0 |
| `frontages/report.mjs` | 27 | no | none | nothing | 0 / 0 / 1 |
| `pilot/cost.mjs` | 48 | no | document, navigator, performance, process, requestAnimationFrame, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `pilot/live.mjs` | 34 | no | document, localStorage, process, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `pilot/lots.mjs` | 57 | no | none | `crossStreets/layout.ts`, `northPilot/lots.json`, `santaCatalina/layout.ts`, `tasks/evidence/GEO_06/blocks.json` | 0 / 0 / 1 |
| `pilot/route.mjs` | 64 | no | navigator, performance, process, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `pilot/usual.mjs` | 15 | yes | process | `crossStreets/build.ts`, `santaCatalina/build.ts` | 0 / 0 / 0 |
| `pilot/views.mjs` | 47 | no | OffscreenCanvas, createImageBitmap, fetch, navigator, process, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `stream/ride.mjs` | 64 | no | document, navigator, performance, process, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `stream/same.mjs` | 57 | no | OffscreenCanvas, createImageBitmap, document, fetch, navigator, process, window | `tasks/evidence/CORE_25/phone.mjs` | 0 / 0 / 0 |
| `streets/audit.mjs` | 47 | no | none | nothing | 0 / 0 / 1 |
| `streets/build.mjs` | 18 | no | none | nothing | 0 / 0 / 0 |
| `streets/control.mjs` | 15 | no | none | `crossStreets/layout.ts`, `sanFrancisco/contracts.ts`, `sanFrancisco/route.ts`, `santaCatalina/layout.ts`, `traversal.ts` | 0 / 0 / 0 |
| `streets/mesh.mjs` | 29 | no | none | nothing | 0 / 0 / 0 |
| `streets/network.mjs` | 139 | no | none | nothing | 0 / 0 / 2 |
| `streets/plan.mjs` | 30 | no | none | nothing | 0 / 0 / 0 |
| `terrain/build.mjs` | 6 | no | none | nothing | 0 / 0 / 0 |
| `terrain/profiles.mjs` | 37 | no | none | `crossStreets/layout.ts`, `sanFrancisco/contracts.ts`, `santaCatalina/layout.ts` | 0 / 0 / 1 |
| `terrain/surface.mjs` | 32 | no | none | nothing | 0 / 0 / 1 |

Four kinds:

- **Clean calculations:** `coordinates/frame.mjs`, `extract/map.mjs`, `terrain/surface.mjs`, `streets/mesh.mjs`, `streets/plan.mjs`, `streets/audit.mjs`, `blocks/derive.py`. No renderer. Good material for the world builder. `frame.mjs` has the position of the plaza written into it, which must become an input.
- **Read the game's streets through Vite:** `terrain/profiles.mjs`, `streets/control.mjs`, `frontages/build.mjs`, `pilot/lots.mjs`, `pilot/usual.mjs`.
- **Read saved results of old cards:** `streets/network.mjs` (GEO_03, GEO_04), `frontages/build.mjs` and `pilot/lots.mjs` (GEO_06), `coordinates/check-plan.mjs` and `extract/build.mjs`.
- **Browser reviews:** `pilot/cost`, `live`, `route`, `views`, `stream/ride`, `stream/same`, `frontages/preview`. They start `tasks/evidence/CORE_25/phone.mjs`. They are not library code.

The Python files need `shapely`, which is not in `package.json`.

## Ties that are easy to miss

- Nine files of `src` import `tasks/evidence/REF_01/plan.json`, and `src/sanFrancisco/layout.ts` imports `tasks/evidence/REF_06/layout.json`. Evidence of these two cards is part of the game.
- Four files of `src` import `tools/generative/clips/clip.mjs`. It ships in the build.
- Tests and tools load `src` by path, such as `/src/generative/identity.ts`. A moved file must leave a short file behind that passes the names on. A search for `import` alone does not find these users.
- `src` reads the browser's `location` in 19 files. Address switches are read while files load, so a library must not take over any of those files as they are.
- 107 of the 252 code files of `src` use Three.js at run time, 15 more only its types.

## The first extraction

**`src/generative/identity.ts`, 139 lines, 5,214 bytes (MOD_04).**

- It has no import, no Three.js, no page, no clock and no shared state.
- Five files of `src` use it, one of them only for a type. So do `tools/geo/frontages/build.mjs`, `tools/generative/pilotReview.mjs` and `tests/gen_04.test.mjs`.
- GEN_04 already has fixed results in `content/fixtures/gen04/vectors.json` and a second version in Python, `tasks/evidence/GEN_04/crosscheck.py`. A change of one bit is noticed.
- Going back means restoring one file.

Two things to settle in MOD_02. Every stream starts from the text `aqp-stream/1`. The name of the game is therefore part of the results. Changing it would redraw houses and shops, so keep it or let the caller give it. And `tests/gen_04.test.mjs` also reads the text of the file at its old place, so that test must look at the new place.

## Origin and licences of what would move

This is a list of facts, not legal advice. MOD_16 decides.

| What | Origin | Condition |
|---|---|---|
| Code in `src/generative`, `src/northPilot`, `tools/geo`, `src/sectors.ts`, `src/streetFacade.ts` | Git names one author, the owner. Many commits name an AI assistant as co-author | The repository has no licence file. The owner must choose one before anything is published |
| Number streams in `identity.ts` | Own code after the known methods FNV-1a, the last step of Murmur3, SplitMix32 and SFC32, named in the file | Check the original sources in MOD_16 |
| `content/schema`, `content/pilot`, `content/scenarios`, `content/districts`, fixtures GEN_01–04 | Written for the game | Game content. Do not publish. Libraries need invented examples |
| `content/fixtures/gen41` | Own clips, and walking and sitting made with NVIDIA Kimodo. Each clip has its rights in `rights-d9067a75d583.json` | Not part of the core library |
| `src/northPilot/lots.json`, `tasks/evidence/REF_01/plan.json`, `REF_06`, `GEO_03`, `GEO_06` | OpenStreetMap | ODbL 1.0, with attribution. Keep out of the libraries |
| `src/northPilot/balcony.json`, `doorway.json` | Modelled in Blender after photographs by Pitxiquin, CC BY-SA 4.0. The evidence says they were studied, not used as textures | Keep in the game, or have it checked |
| `content/assets/sanFrancisco/portal.glb` | Modelled for DCC_08 | Held by QA_32 |

Packages, as installed: `three` 0.180.0 MIT, `@types/three` 0.180.0 MIT, `typescript` 5.9.3 Apache-2.0, `vite` 7.3.8 MIT, `playwright-core` 1.66.0 Apache-2.0. `@webgpu/types` 0.1.74 BSD-3-Clause comes with the Three.js types. `identity.ts` needs none of them to run. No package in `package.json` is unused.

## Reserved on the board

- `CORE_43` (iris): `src/cities/arequipa/start.ts`, `src/lighting.ts`, `src/rain.ts`, `src/houseParts.ts`, `src/houseKit`, `src/cathedralModel/cathedral.ts`, `tests/core_43`, `dcc_26` and `core_40`, `tasks/evidence/CORE_43`.
- `MOD_01` (mapper): `tools/modules`, `tests/mod_01.test.mjs`, `tasks/evidence/MOD_01`.

`identity.ts` touches none of these. The clean-up of the house kit does and must wait for CORE_43.

## Size of the build

`npm run build`, Vite 7.3.8: 67 files, 33,677,478 bytes. Gzip was measured for each file at level 9, together 25,659,213 bytes. A recording step was added to the build through a second configuration file in `qa-output`. It does not change the output.

| Type | Files | Bytes | Gzip |
|---|---|---|---|
| png | 8 | 8,614,072 | 8,573,597 |
| js | 30 | 6,287,168 | 1,811,080 |
| hdr | 1 | 6,149,550 | 4,710,265 |
| bin | 2 | 4,045,600 | 3,203,714 |
| ktx2 | 3 | 3,842,433 | 3,842,914 |
| jpg | 7 | 1,687,407 | 1,660,462 |
| webp | 2 | 1,422,268 | 1,417,850 |
| glb | 1 | 1,055,800 | 180,207 |
| wasm | 1 | 527,333 | 244,553 |
| json | 7 | 16,734 | 5,006 |
| css | 2 | 16,621 | 4,845 |
| txt | 2 | 11,876 | 4,355 |
| html | 1 | 616 | 365 |

Largest pieces of code:

| Piece | Bytes | Gzip | Mostly |
|---|---|---|---|
| `start` | 2,859,587 | 819,735 | the city. The models of the Cathedral, San Francisco and Santa Catalina and the house parts are JSON inside it |
| `build-BdZ…` | 921,113 | 264,028 | `bolivar`, with Casa del Moral and San Agustín |
| `index-CRR…` | 836,732 | 232,002 | Three.js |
| `bridge-CVe…` | 480,659 | 113,777 | Puente Grau |
| `build-CJb…` | 442,346 | 116,107 | `moran`, with La Compañía |
| `bridge-4K8…` | 237,963 | 62,145 | Puente Bolognesi |
| `textureLoader` | 60,074 | 24,446 | KTX2 pictures |
| `opening` | 57,254 | 20,695 | the first mission |
| `visitor` | 52,770 | 22,202 | residents who greet |
| `portalStudy` | 46,823 | 14,326 | the held portal, mostly the GLB reader |

These bytes are what lies on the server, not what one visit downloads.

## Start-up and scene cost

Added by the coordinator on 24 December 2026. Laptop, M4 Max, on its charger. **First figures only: ENG_01 measures them properly.**

| What | Result | How |
|---|---|---|
| Start until the residents are ready | about 7.0 s of work on the main thread, 3.6 s of it building the plaza and streets | One run, development server, with the cost of the profiler |
| Walking in the plaza | about 10 ms of work per frame, 5.3 ms of it for the residents | One run of 12 s, the same |
| Long walk, WebGPU, phone settings | 3.02 M triangles, 217 draws (median), 227 MB of geometry at most | [CORE_43](../CORE_43/README.md), limited to 30 fps |
| Long walk, WebGL 2, phone settings | 3.02 M triangles, 217 draws (median), 219 MB of geometry at most | The same |

## Limits of the script

- It calls an export used when in doubt. A test that loads a file by path counts as a user of every export whose name appears in the test.
- Paths put together from several pieces are followed when one text ends in a folder, such as `'/src/'+name`. Data files read from a folder that a function builds, such as `read('GEO_03/report.json')` in `streets/network.mjs`, are not. Those ties above were found by reading.
- Python is searched by text. It has no list of unused functions.
- Code inside a file that nobody calls is found only when it is exported. The compiler found the rest: `npx tsc --noEmit --noUnusedLocals`.

## Checks

`node --test tests/mod_01.test.mjs`: 7 passed, 0 failed, 0.2 s. Type check and one build passed. The full suite ran on the same game code for CORE_43: 1,294 unit tests passed and 67 of 68 browser tests, with the known pause of CORE_42.
