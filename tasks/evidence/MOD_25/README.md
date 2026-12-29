# MOD_25 · How much of Arequipa can we reuse?

**We can already plan a new city. We cannot yet give it the same playable experience by selecting a different map.** The browser knows how to select a city, but Arequipa's startup code also chooses the game, player, streets and campaign.

**Start with one explicit instance** that connects SectorLocal to Arequipa and preserves today's links and saves. Then give each city its own district list. Keep making missions and houses while doing this. Leave the two private libraries in place.

[Module inventory](modules.csv) · [Dependency list](imports.csv) · [Counts and cycles](counts.json) · [Reproduce](audit.mjs) · [Architecture and roadmap](../../../WORLD_CITIES_ENGINE.md)

## What we have

| Responsibility today | Files | Source lines | Files contributing browser JS | What this means |
| --- | ---: | ---: | ---: | --- |
| Shared libraries | 26 | 2,304 | 18 | gen-core handles records, identities, checks and progress primitives. world-builder uses it to plan space, roads, lots and houses. Neither imports the application. |
| Potential shared code | 67 | 7,982 | 61 | Renderer, geometry, motion, jobs, navigation and host interfaces. Some still reach local code. |
| City | 105 | 15,601 | 104 | Arequipa's places, terrain, landmarks, interiors, street plans, viewpoints and placement. |
| Game | 3 | 681 | 2 | The clearest standalone gameplay responsibilities are the air rifle, plaza encounter and pursuit rules. These still use local details. |
| Instance | 4 | 657 | 4 | The browser entry, Arequipa registration, startup and opening choose what runs together. |
| Mixed | 59 | 11,654 | 48 | Movement, presentation, preferences, streets, campaign services and tools combine responsibilities. Much of the game lives here. |
| Development fixture | 2 | 132 | 0 | Harbor and the city switcher. |
| **Total** | **266** | **39,011** | **237** | One primary label per file. A label describes its job, not permission to move the whole file. |

**How much can move unchanged?** Budget around the two existing libraries first. Their 2,304 lines are 5.9% of this source inventory. Both pass the package checks. They can be used together without Arequipa. This says nothing about how many buildings or missions transfer.

Of the 67 candidates, 54 reach only other candidates or libraries through runtime code. Including types and rejecting any local asset dependency leaves **41 candidates with 3,975 lines**. Together with the libraries that is **6,279 lines, or 16.1%**, worth testing first. It is a screening result. It includes declarations and browser or Three.js code and cannot predict time saved. Only running a second city and a second game will show how much works unchanged.

Filter [modules.csv](modules.csv) for `closedWithTypesAndNoAssets=1` and owner Candidate or Library for the full shortlist. The spatial grid, nearest search, lane navigation, job queue, scene lifetime manager and clip reader are strong examples. The renderer also passes but needs the browser and Three.js. The shapes adapter passes and contributes no JS to the current page. Do not count it as the live house renderer.

## What actually starts

Solid arrows show selected static links. Dotted arrows show asynchronous loading or data. The diagram omits type links and intermediate calls. The CSV files retain them.

```mermaid
flowchart TD
  H["Instance · main.ts"] --> R["Host · renderer, settings, language, loading, orientation"]
  H --> V["Host · prepareCity"]
  H -. default .-> A["Instance · Arequipa start"]
  H -. development only .-> F["Harbor pier or switcher"]
  A --> M["City · browserCity and registration"]
  M -. data .-> C["Arequipa manifest"]
  A --> P["City · plaza"]
  A --> W["Mixed · walk and traversal"]
  W --> D["Mixed · dataStreets layout"]
  D -. eager data .-> S["All street folders"]
  D --> B["world-builder"]
  D --> G["gen-core"]
  B --> G
  P -. build .-> L["Street drawing and house kit"]
  A -. campaign query .-> O["Instance · opening"]
  O -. data .-> Q["Scenario and campaign profiles"]
  O --> Z["Game · M01 and M02 preview"]
  O --> T["Campaign bridge and checkpoints"]
  T --> G
```

1. [main.ts](../../../src/main.ts) imports six local runtime modules directly plus style.css. Settings brings in quality. Including main, eight source modules are reachable before following a dynamic edge. The registry defaults to Arequipa. Harbor and the switcher require development mode.
2. [prepareCity](../../../src/generative/city/start.ts) calls a registered loader, checks the city ID and locates spawn against ground before the renderer starts. Its renderer and manifest imports are types. The loader has already evaluated city modules by this point. The [manifest](../../../content/cities/arequipa/manifest.json) names one start anchor at (0, 35) in the plaza frame. It contains no street inventory. [Registration](../../../src/cities/arequipa/registration.ts) supplies host permissions, including INTERACT and sunrise. Content does not choose executable code.
3. [Arequipa startup](../../../src/cities/arequipa/start.ts) imports plaza, traversal and walk directly. It sets up walking at line 155 and loads the opening on request at lines 251–255. [Plaza](../../../src/plaza.ts) awaits several dynamic imports while building streets. A separate bundle does not guarantee a later visit or a smaller first scene.
4. [Opening](../../../src/cities/arequipa/opening.ts) binds the scenario and profiles, reads progress and mounts M01 or a preview. The production build contains cleanPlaza but excludes pursuit. **M02 is still a preview here.** Keep SL_20 and its prerequisites on the gameplay track.
5. [Harbor](../../../content/fixtures/cities/harbor.ts) already exercises another catalog, ground sampler, renderer and spawn. Its fixed camera and simple pier prove selection. It has no shared walk, districts or mission reload. Neither Harbor nor the switcher contributes JS to production.

## Where separation breaks

| Evidence in this checkout | Consequence and proposed owner |
| --- | --- |
| [Street layout](../../../src/dataStreets/layout.ts) lines 28–60 eagerly gather eight JSON files from Palacio Viejo and Santa Marta. The default read runs at module evaluation. Fifteen modules depend on layout directly. | Another folder can enter validation, geometry and collisions before the selected city starts. Give the city an explicit file list and local rails. Pass it to the existing reader before deriving walls, heights and walkers. Filtering after import still bundles foreign data. |
| [Street drawing](../../../src/dataStreets/build.ts) lines 1–23 rounds a door to a drawn bay and omits individual window choices. [Block compiler](../../../src/generative/architecture/block.ts) imports a Mercaderes block and route. | Keep lot and façade decisions in world-builder. The drawing adapter should accept openings and a local style kit. Keep the Mercaderes defaults in the city. Test GEN_54 on one façade and GEN_61 on one stepped walk. |
| [Walk](../../../src/walk.ts) imports local routes, Cathedral checks, plaza estimates and labels. [Traversal](../../../src/traversal.ts) has 17 direct importers and combines the movement solver with streets, walls and ground. Elevations has 27 importers and passageLayout has 26. | Let the city answer ground, obstacle, doorway, shelter and place-name queries. Keep movement and camera response together. Preserve a single source of heights and thresholds for walking, NPCs and drawing. Replace one caller at a time. |
| [Ground worker](../../../src/bolivar/ground.worker.ts) dispatches Chili avenue and local ground jobs. [Bicycle](../../../src/vehicles/bicycle.ts) imports the walker radius and local surface defaults. Riding reaches parking through bicycleModel. [Surface](../../../src/vehicles/surface.ts) selects a particular plaza polygon. | Share the queue and vehicle physics. Supply job handlers, parking, material sampling and rider clearance from outside them. A configurable function can still import a whole city. |
| [Rain visibility](../../../src/rainVisibility.ts) embeds Cathedral door sizes even though it imports only a type from traversal. Lighting reaches plaza fixtures and local vegetation. | Keep Cathedral geometry, rain exclusion, mirror visibility, thresholds and door animation in agreement. Expose a visibility query before sharing the weather effect. Check every door from both sides. An import scan alone misses the dimensions. |
| [Capabilities](../../../src/generative/capabilities/index.ts) names airRifle, sprintTackle and plazaSurvival. [Mission graph](../../../src/generative/mission/graph.ts) defines campaign stages above gen-core. [Pursuit](../../../src/cities/arequipa/pursuit.ts) also reads Portales geometry. | SectorLocal owns encounter rules, rewards, access, retry and combat. The city owns route geometry and named sites. The instance binds the two. Keep one authority for permissions. Preserve M27 and M29 encounter limits and restore peaceful exploration on exit. |
| [Checkpoints](../../../src/generative/mission/checkpoints.ts) keys progress by SectorLocal and city. Settings uses apu.walk.v1 and quality uses sectorlocal.quality. [Language](../../../src/language.ts) registers document-lifetime listeners. | Two campaigns in one city can address the same key. Bind a save namespace to the instance and retain the current default key and validation. Decide separately which preferences are shared. Use a fresh document or dispose subscriptions before switching. |
| [Identity](../../../src/generative/identity.ts) pins aqp-stream/1. [Coordinate conversion](../../../tools/geo/coordinates/frame.mjs) pins a fountain origin, orientation and range. [Line points](../../../packages/world-builder/src/line.ts) use x, z, height. | Preserve Arequipa seeds and frame. Each new city needs an explicit survey frame and tested conversion to scene x, y, z. A new name or reordered axis can redraw buildings or put a road in the air. |

**Data hiding outside city folders.** Eight runtime sources reference tasks/evidence/REF_01/plan.json and San Francisco layout imports REF_06/layout.json. The visitor reads a binary clip from content/fixtures/gen41. Conversely, three motion modules use [clip.mjs](../../../tools/generative/clips/clip.mjs) from tools in browser code. Keep these files available during packaging. Index sources, licences and stable IDs before relocating them. Audit CSS, DOM selectors, storage, worker URLs and callbacks separately during extraction.

**Authoring and delivery.** Keep the reusable geometry and validation steps together in the private packages. Keep site-specific survey inputs, kit styles and landmark recipes with their city. For example, [the nave build](../../../tools/blender/nave/build.mjs) checks the Blender pin and selects a recipe or edited scene, then targets src/cathedralModel/nave.json. Share export, packing and comparison procedures. Register each result with its local geometry, collision and evidence. Keep shared drawing in jerusalen/street, northPilot/houses, bolivar/net, paving and houseKit. New streets go through content/streets. Leave legacy street plans in place until a specific change justifies migrating one.

## Recommended work in order

These are proposed scopes. Only MOD_25 is claimed here.

| Priority | Change | Proof before proceeding |
| --- | --- | --- |
| 1 · MOD_26 | Make the existing instance explicit. Start at main.ts, generative/city/start.ts and cities/arequipa/start.ts. Register the city, approved game, opening loader, profile and save identity together. Keep the current startup body behind that adapter. Coordinate ownership of opening.ts with SL_20. | Default tour, ?play and ?campaign=opening still work. An old checkpoint reloads without duplicate rewards. Reject unknown combinations before mounting. Failure of the optional opening leaves walking usable. No additional city download. |
| 2 · MOD_27 | Give Arequipa a district and asset index. Separate the reader from its eager default and retain one shared derived layout for current consumers. Use GEN_23 and GEN_35 for author checks and error locations. | Compare planned streets, heights, rails, doors and collisions with today's two districts. A deliberately invalid foreign district neither loads nor changes results. An invalid selected district names the source and field. |
| 3 · MOD_28 | Pass city ground, obstacles, labels and spawn to walking and camera code. Begin with the existing Arequipa implementations. Keep bicycle and rain integrations local until exercised. | Replay the same route through a doorway, steps and an old-to-data street junction. Compare camera clearance and indoor rain. A small flat test site needs no plaza import. |
| 4 · MOD_29 | Prove another city with the same game. Extend the development Harbor entry with a local manifest, frame, two streets meeting, about ten houses, a park, one landmark and an objective bound to local anchors. | Walk, interact, save, reload and leave. Inspect loaded modules and asset requests for Arequipa leaks. No new city branch in either library. |
| 5 · MOD_30 | Prove another game in Arequipa alongside GEN_21. Register sightseeing with its own rules, progress and approved controls. Reuse the same districts, Cathedral, lighting and tour cameras. | Visiting the Cathedral cannot enable weapons or change campaign progress. Returning restores the previous mission. Keep the same city asset IDs. |

Continue GEN_54, GEN_61 and the SL_20 mission track under their existing dependencies. Reserve shared paths before parallel edits. Delay further package splits, streaming and editor expansion until the two proofs identify what really needs to move. Follow [the game plan](../../../GAME_DESIGN_PLAN.md) for player behavior throughout.

## Verification and limits

Baseline d054e23f plus the MOD_25 claim 25f756b2. From the repository root with existing workspace dependencies and Node 22.19.0, run the following.

```sh
node tasks/evidence/MOD_25/audit.mjs
node tools/modules/boundaries.mjs
node --test tests/mod_03.test.mjs tests/gen_59.test.mjs tests/sl_19.test.mjs
```

The audit regenerates the two CSVs and counts.json. It reads tracked JS and TypeScript in src, private package sources, city fixtures and the browser clip reader. Other tools, tests, generated assets and content are outside the line count. Lines include comments, declarations and internal blank lines. The ownership groups in the script are review judgments. Revisit them as features change.

The existing MOD_01 syntax reader found 733 local static links, 27 dynamic, 3 development-only, 1 worker, 146 type-only, 188 external, 53 direct assets and 18 expanded glob matches. Counts are occurrences, including re-exports. Mixed type and value imports count as runtime. Type inference is syntactic. The graph excludes development-only edges from runtime paths. No static or combined runtime cycles appeared. Adding types yields four groups, including pedestrian routes and the opening/cleanPlaza pair. Move their shared contracts before splitting packages.

In modules.csv, mainPath describes source reachability. nearestNonCoreDependency gives one shortest runtime path to a file outside the candidate and library groups. A blank means no such downstream module was found. Globals are hints from the syntax reader. runtimeImporters counts distinct direct source callers across the inventory, including files outside the main path.

productionJS records positive rendered module length in an in-memory Vite production build of the page. A zero can mean declarations, removal by the bundler, development code, Node tooling or a separate worker build. It does not establish dead code. This measures inclusion across chunks, not network traffic, execution order or performance. No browser session, visual approval or second-city play test is claimed.

The package boundary check passed. All 20 targeted package, street and encounter tests passed. The audit changes no runtime code.
