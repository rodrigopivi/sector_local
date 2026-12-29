# World Cities Engine

**Architecture and migration roadmap** · Baseline `a2f242dc` · 26 December 2026

Build a city once, use it in several games, and bring an existing game to a new city without rebuilding its systems. **Arequipa is the city. SectorLocal is the game. SectorLocal: Arequipa is the first instance.** The engine provides the libraries, tools and runtime that make those combinations possible.

Today we can generate streets independently and play in Arequipa. We still need to prove that a second city can use the same play systems and that two games can share Arequipa safely. Those two demonstrations are the milestones for this architecture.

This document describes current code and a **proposed** destination. The [game design](GAME_DESIGN_PLAN.md) owns the campaign, [engine delivery](tasks/SECTORLOCAL.md) owns its integration rules, and the [board](tasks/README.md) owns assignments and dependencies. The proposals below do not change those commitments or authorize package publication.

[Ownership](#1-four-owners) · [Current code](#2-what-runs-today) · [City creation](#3-building-a-city) · [Instance contract](#4-how-an-instance-should-work) · [Roadmap](#5-migration-roadmap) · [Decisions](#6-decisions-for-the-owner)

## 1. Four owners

| Owner | Question it answers | Owns | Example |
|---|---|---|---|
| **Core libraries and engine** | How does it work across projects? | Data validation, repeatable generation, geometry rules, runtime services, tooling and renderer integrations | Turn a street line into connected sidewalks, place doors and find walkable ground |
| **City** | What exists here? | Geography, local styles, buildings, interiors, climate options, population definitions, names, source records and named places | The Cathedral, its entrances and shelter, the fountain and the Portales |
| **Game** | What can the player do, and what counts as success? | Controls and progression rules for the experience, mechanics, objectives, failure conditions and reward types | SectorLocal defines pursuit, losing a target, recovery and stamina upgrades |
| **Instance** | How does this game use this city? | Selected versions, campaign, local dialogue, casting, routes, starting conditions, approved overrides and save identity | Tourist Takedown begins at the Arequipa fountain, follows a local route and grants a specific reward |

An **instance** is a versioned configuration that can be released. A **session** is one running playthrough of that configuration. Each session owns its active actors, temporary changes and resources. A player can start many sessions from the same instance.

```text
 Open maps, terrain, photos, Blender        Mechanics, objectives, progression
                  │                                         │
     Authoring tools + core libraries                       │
                  ▼                                         ▼
          CITY · Arequipa                          GAME · SectorLocal
                  └───────────────────┬─────────────────────┘
                                       ▼
                       INSTANCE · SectorLocal: Arequipa
                       campaign + bindings + versions
                                       │
                        Host validates and starts
                                       ▼
                   SESSION · controls, world, save, renderer
```

The engine supplies the machinery throughout. A city can expose a named doorway without knowing about a siege. A game can require an entrance without knowing its coordinates. The instance connects the two. If a rule needs both a mission ID and a local place, start by putting it in the instance.

### Where a change belongs

| Change | Shared mechanism | Local decision |
|---|---|---|
| Improve a lawn | Generate turf, respond to wind and rain, limit detail | City sets the footprint, plant palette and placement. The instance chooses the initial weather |
| Replace a generated house with a Blender model | Load a model with a local transform, bounds and interaction points | City owns the asset, lot and door IDs. Existing missions keep using those IDs |
| Run M27 or M29 | Engine handles collisions, cameras, shelter and temporary scene changes. Game handles breach and siege rules | Arequipa supplies the physical doors and nave. The instance binds the encounters and restores ordinary visits on exit |
| Add a sightseeing experience | Reuse walking, accessibility, camera and location queries | A tour game selects stops and narration through its own Arequipa instance. Campaign rewards remain untouched |

## 2. What runs today

There are **two independent private packages**. The rest of the engine lives inside the application. A shared responsibility does not automatically need its own package.

| Area | Implemented today | Remaining work |
|---|---|---|
| [gen-core](packages/gen-core/src/index.ts) | Stable identities, seeded choices, records, schemas, references, resource ownership, scene sessions and stage sequences | Keep generative rules portable and preserve previously generated identities when formats evolve |
| [world-builder](packages/world-builder/src/index.ts) | Map readers, coordinate frames, terrain, sectors, streets, blocks, lots, house designs, openings and renderer-independent shape buffers | Pass all authored openings through to the game. Make the selection of districts city-specific |
| [Runtime](src/engine) and [Three.js renderer](src/renderer.ts) | Jobs, spatial queries, navigation helpers, scene mounting, shape conversion and rendering | Separate reusable startup, traversal and lifecycle code from plaza-specific setup as a second consumer needs it |
| [City startup](src/main.ts) | A registry loads Arequipa in production. The development-only [Harbor fixture](content/fixtures/cities/harbor.ts) displays a pier using its own frame and spawn | Harbor proves loading and rendering. It has no playable street or campaign. Only Arequipa has a full production entry |
| [Arequipa content](content/cities/arequipa/manifest.json) | A small catalog declares the plaza frame, starting anchor and limited capabilities. Districts, landmark assets, scene builders and profiles live in several other locations | Give the city an explicit inventory of districts, named places, assets and service providers. Keep existing paths during migration |
| [Game and campaign](src/cities/arequipa/opening.ts) | The opening compiles the [scenario](content/scenarios/arequipa.json), binds profiles and stages M01. M02 has [pursuit logic](src/cities/arequipa/pursuit.ts) and a preview | Separate reusable game rules from local staging. Complete the live M02 encounter under SL_20. A mission record alone does not make a mission playable |
| Instance selection and saves | Arequipa startup chooses tour, walk or campaign through URL options. [Checkpoints](src/generative/mission/checkpoints.ts) use a SectorLocal key scoped to city and check version and seed | Make the game, city and campaign combination explicit. Isolate saves for multiple instances sharing the same city |
| Production tools | [Geography pipeline](tasks/GEOGRAPHY.md), [Blender workflow](tasks/BLENDER.md), [placement editing](tasks/done/ENG_12_EDIT_PLACEMENTS_WITH_UNDO.md) and comparison tools | Connect validation, source inspection, editing, preview and export through the same data model |

### Two paths worth following in the code

[Palacio Viejo](content/streets/palacio-viejo) contains a pack header, streets, houses and game records. [The layout reader](src/dataStreets/layout.ts) eagerly collects every district folder, calls `readPack` and `buildWorld`, then joins the result to existing ground and street ends. [The drawing adapter](src/dataStreets/build.ts) maps a design to a local house style, selects a nearby door bay and lets the older drawing system choose windows. This explains why editing a single opening can change the plan without changing the picture. It also explains why adding another city's district to the same folder tree today would mix its streets into Arequipa.

[City preparation](src/generative/city/start.ts) checks the registered city and resolves its spawn against ground. [Arequipa startup](src/cities/arequipa/start.ts) mounts the opening when requested. The [mission graph](src/generative/mission/graph.ts) and [campaign bridge](src/generative/mission/bridge.ts) manage progress. [Operation Clean Plaza](src/cities/arequipa/cleanPlaza.ts) connects those rules to actors, input and UI. Extract the shared behavior only after identifying the local dependencies in that chain.

## 3. Building a city

Use the same workflow for an invented block and a real district. Preserve the source of each choice so future editors can correct it without regenerating the rest of the city.

1. **Collect and license sources.** Record origin, license, attribution and the evidence behind each field. A mapped centerline can have estimated widths and heights. Keep measured, mapped, photo-based and guessed values distinct. Keep private photos and drawings out of published content and generated derivatives.
2. **Calibrate the map.** Choose a local origin and height datum. Use [metres, +X east, +Y up and −Z north](packages/world-builder/src/units.ts). Street [line points](packages/world-builder/src/line.ts) are `[x, z, height]`, while 3D vertices are `[x, y, z]`. Convert explicitly at the boundary. Verify known intersections and elevations before generating lots.
3. **Connect streets and terrain.** Build the road, walks, kerbs, crossings, steps and ramps. Shared intersections must agree in position and height. Keep grade-separated routes distinct. Test foot and bicycle routes, corners, rain exclusion in sheltered areas and district seams.
4. **Build the blocks.** Use seeded rows for ordinary buildings. Pin individual lots and house features where evidence exists. Use the [shared kit](src/houseKit) for repeating parts and [Blender recipes](assets-source/blender/architecture) for unique structures. A single building can use all three methods.
5. **Make places usable.** Give entrances, rooms, paths and interaction points stable IDs. Check that visual doors, collision openings, ground heights, camera clearance, navigation and indoor shelter agree. Keep the exterior and interior in the same coordinate frame.
6. **Populate and review.** Place plants, furniture, residents and traffic using local profiles. Inspect the same places at walking height, in rain and from a distance. Review evidence and costs before expanding to another sector.

For Arequipa, follow the [street authoring guide](content/streets/README.md). New streets and houses are data. Extend a missing shared capability once. Leave older street generators in maintenance mode, retain their shared drawing helpers, and migrate individual streets only when justified. The [Cathedral interior](tasks/evidence/DCC_29/README.md) shows how to maintain an editable model recipe and verify its runtime export.

## 4. How an instance should work

**Proposed contract.** Start with one small definition beside the current application. The example below illustrates the intended relationships. Its IDs and revisions are examples. The current loader does not read this format.

```json
{
  "schemaVersion": 1,
  "instanceId": "sectorlocal-arequipa",
  "revision": 1,
  "city": { "id": "arequipa", "revision": 1 },
  "game": { "id": "sectorlocal", "revision": 1 },
  "campaign": "arequipa-story",
  "spawn": "start",
  "bindings": {
    "theftOrigin": "plaza.fountain",
    "pursuitRoute": "portales.chase",
    "siegeRoom": "cathedral.nave"
  }
}
```

The city catalog resolves place IDs. The game declares the types of places and actions it needs. The instance supplies the matching IDs and the local story. In the example, the route must point to a connected path and the siege room must identify an interior. An editor should flag a missing or wrong kind of reference before play.

### Where to put the first definitions

These are proposed locations. Start with references to existing files so the first change does not require relocating assets or rewriting imports.

| Location | First responsibility |
|---|---|
| `packages/`, `src/engine/`, `tools/` | Keep the current package boundaries, runtime adapters and offline tools |
| `content/cities/arequipa/` | Add a district and landmark index alongside the existing manifest. Reference the current street packs and Blender exports |
| `content/games/sectorlocal/` | Describe required actions, available mechanics and objective types. Register their implementations in trusted host code |
| `content/instances/sectorlocal-arequipa/` | Select city and game revisions, reference the existing campaign and profiles, and map game roles to city IDs |

For example, moving a fountain should change its city placement and prompt a check of dependent routes. Changing a chase reward should touch the instance campaign. Changing how all chases detect a lost target belongs to SectorLocal. Fixing a pathfinding error shared by walking and pursuits belongs to the engine.

### Startup, play and exit

1. **Resolve the selection.** Map the existing default URL, `?play` and `?campaign=opening` to their current behavior. Resolve an explicit instance only through a registry of approved modules. Content can name an approved behavior. It cannot load arbitrary code or grant itself capabilities.
2. **Validate before starting.** Check compatible versions, city frame, district membership, assets, anchor types, ground, translations and the game's required actions against host policy. Report the exact file, record and field on failure. A failed optional encounter must leave exploration usable.
3. **Load the minimum.** Prepare the spawn district, movement and first interaction. Load adjacent regions and high detail as needed. A change of district must preserve the player, mission state and a continuous collision surface.
4. **Run temporary changes in the session.** The city declares available climates. The game determines when weather may change. The instance selects a mission preset. On cancellation or completion, restore the previous camera, input, lighting, door state and actors. Rain remains outside the Cathedral.
5. **Save and retire safely.** Use a stable instance ID and player slot for future checkpoints. Store compatibility metadata alongside progress. Import existing Arequipa saves only into the matching SectorLocal instance, validate before writing and keep the original until a successful reload. Reject incompatible saves without overwriting them. Release scene resources and ignore late work from retired sessions.

### Dependency rules

- Keep the [two core packages](packages/README.md) private and independent of browser APIs, Three.js, city names and campaign content. `world-builder` can depend on `gen-core`. Neither imports the application.
- Keep rendering, input, file access, networking and Blender execution in adapters or tools. A planner should be testable without a GPU. The runtime decides which approved assets to load and how to draw them.
- A city may use shared kits and approved local builders. A game expresses required roles such as a pursuit route. Neither needs to import the other. The host composes them from the instance definition.
- Keep schema version, content revision, generator version and seed distinct. Preserve stable IDs and seeded results for unchanged inputs. Follow [package compatibility rules](packages/README.md#version-numbers) when generation changes.
- Prefer a shared module with tests before creating a new package. Architecture, vegetation, characters, animation, vehicles, simulation, climate and gameplay are candidates for reuse. Extract a library when two consumers need the same behavior and its inputs and outputs are understood.

## 5. Migration roadmap

**First move.** Make the current Arequipa composition explicit without changing what players see. Then use one house and one mission to test the proposed boundaries. Keep building the campaign during migration.

The order below is a proposal. Card references identify related work and keep their existing prerequisites. New work needs its own scoped assignment.

| Step | Work | Evidence required to move on |
|---|---|---|
| 1. Describe the working instance | **New.** List production startup imports and their owners. Register the existing Arequipa city, SectorLocal rules and opening campaign behind a compatibility adapter. Keep the current defaults | Tour, walk and M01 launch through old URLs. Existing saves reload. Invalid combinations fail before creating a partial scene |
| 2. Select city content explicitly | **New**, with GEN_23 and GEN_35. Pass a city-specific district set to the existing street reader. Index local assets and named places. Keep current pack IDs, revisions and seeds | Arequipa produces the same streets. A foreign district cannot appear or contribute collisions. A broken reference reports its source |
| 3. Finish one building and one mission | GEN_54 carries one authored façade through rendering. GEN_61 covers stepped walks. In parallel, SL_20 stages the live M02 chase, followed by SL_03 and QA_05 | An edited opening moves only the intended feature. The chase works through actual crowds and the Portales. Retry, cancellation and reload never duplicate rewards |
| 4. Prove a second playable city | **New.** Extend Harbor or create a fictional district with two streets, an intersection, roughly ten houses, a park and one landmark. Reuse movement and one short objective | Walk the district, interact, save, reload and exit. No Arequipa assets, hard-coded coordinates or game-specific changes to the core libraries |
| 5. Prove a second use of Arequipa | **New**, coordinated with GEN_21. Make a standalone sightseeing definition using the same city and a small tour rule set. Reuse current tour cameras where practical | Both instances resolve the same Cathedral and streets. A tour visit cannot alter campaign progress or activate combat. Switching back restores the correct checkpoint |
| 6. Scale production | GEN_22 and GEN_24 after their dependencies. Stream two connected regions and extend the placement tools into a visual editor. Evaluate further library extraction from the two proofs | An author can import, inspect, change, preview, undo and export one lot. Reload reproduces the edit. Crossing, reversing and cancelling a region load leave no gaps or duplicate objects |

Steps 4 and 5 answer different questions. A second city tests portability of the engine and gameplay. A second game in Arequipa tests independence of city assets and player progress. Neither requires producing a second full campaign.

### How to ship each change

- **Preserve working content.** Change one responsibility at a time. Compare stable IDs, placements, collisions, route access and checkpoints. Keep the old path selectable during the comparison and remove it once the replacement is accepted. Avoid maintaining two editable sources for the same place.
- **Keep costs visible.** Compare the same camera, light, weather, resolution and quality settings. Record startup transfer, geometry bytes, triangles, draw calls, frame times and the worst scene. The [garden update](tasks/evidence/ENV_92/README.md) is an example of trading redundant geometry for visible detail.
- **Use the existing [delivery targets](tasks/ROADMAP.md).** Keep cold transfer below 30 MB through first control. Target sustained 60 fps on a mid-range integrated-graphics laptop and 30 fps on a recent mid-range phone on Low. Verify WebGPU and WebGL 2, reduced motion, desktop controls and landscape touch. Headless samples do not establish physical-device performance.
- **Test the boundaries.** Start with [package isolation](tests/mod_03.test.mjs), [city startup](tests/sl_01.test.mjs), [data streets](tests/gen_59.test.mjs), [landmark geometry](tests/dcc_29.test.mjs) and [M01](tests/sl_19.test.mjs). Add a failing example for a missing binding, a mismatched version and a save belonging to another instance. Follow the [repository test schedule](AGENTS.md#tests).

## 6. Decisions for the owner

These choices affect the pilots and distribution. The first three migration steps can proceed with the current private repository.

1. Should the second playable district extend Harbor or represent a small part of a real city? I recommend Harbor first to avoid a second mapping and art effort.
2. Should sightseeing ship as a separate experience or remain an internal demonstration? I recommend proving save and gameplay isolation internally before choosing distribution.
3. Should any libraries eventually be public? I recommend keeping both private until the two proofs pass. Then revisit [the publication study](tasks/evidence/MOD_18/README.md) and decide licensing separately from city assets.
