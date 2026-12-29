# SectorLocal: Arequipa — Modularization roadmap

> **Accepted by Rodrigo on 24 December 2026.** The board decides status and dependencies: cards MOD_01–20. Publication always needs Rodrigo's explicit yes.
>
> **Clean core.** MOD_19 lists dead code and finished experiments and MOD_20 removes them, before the libraries are extracted. Each extraction also removes its old copy and its temporary exports when the last user has moved.

**Completed on 25 December 2026 • MOD_01–MOD_22 • Repository baseline `1f8f230`**

[Companion roadmap — Engine improvements](ENGINE_IMPROVEMENTS.md)

**The interfaces and the common format are decided in [MOD_02](evidence/MOD_02/README.md).** Where this page and that one differ, that one counts.

## Decision and first milestone

Extract two reusable libraries in the existing repository. Keep both private initially. Start with **Generative Core** because its identity and resolution code already has repeatable tests. Make **Procedural World Builder** the first visual demonstration by generating a small fictional street from a portable definition.

The first milestone ends with a dependency map and an agreed public API sketch. No application moves, new dependencies or package publication are needed to reach it. Keep game development moving alongside the extraction.

**Adopted.** Since 26 December 2026 `world-builder` is the way to make new streets and houses in the game (GEN_57–60). The older street modules are [legacy](../AGENTS.md#streets-and-houses). Both libraries stay private.

## What exists today

| Starting point | What to preserve | What to separate |
|---|---|---|
| Root `package.json` | One private TypeScript, Vite and Three.js application | Explicit workspace boundaries, public entry points and package tests |
| `src/generative/identity.ts`, `resolve.ts`, `validate.ts` | Stable streams, layered defaults, diagnostics and validation | The schema currently imported from the application's content tree |
| `src/generative/resources.ts`, `session.ts` | Resource ownership and cleanup | Concrete loaders, scene objects and application lifecycle |
| `src/generative/architecture/block.ts`, `src/streetFacade.ts` | Opening plans, materials, proportions and batching | Mercaderes route imports, local block JSON and Three.js geometry emission |
| `tools/geo/`, `src/northPilot/`, `src/sectors.ts` | Calibrated coordinates, graded geometry, playable pilot and buffer residency | Arequipa measurements, source files, evidence paths and renderer state |

Use GEN_04, GEN_05, GEN_13 and the GEO studies as regression references. GEO_07 studied 14 lots offline. GEO_08 made 11 playable with revised frontage placement. Compare against the appropriate revision for each test. The authored district remains the default.

## Package boundaries

| Package | Owns | Does not own |
|---|---|---|
| `packages/gen-core` | Identity, seeded streams, schema validation, resolution, resource lifetimes, reusable graph transitions and events | Three.js, DOM APIs, network policy, Arequipa content or campaign rules |
| `packages/world-builder` | Coordinate frames, terrain, street sections, lots, entrances, style inputs, mesh buffers, bounds and collision descriptions | Scene mounting, game settings, real city datasets, specific buildings or renderer state |

World Builder may depend on Core. Core must run without World Builder. The game consumes both. Keep Three.js rendering, simulation, Blender automation and the editor private. Extract further packages only when a second consumer proves the need.

```text
Author definitions + approved inputs
              |
       Generative Core  ────────────► Game rules and missions
              |
       World Builder
              |
       Plain records + typed arrays
              |
       Private Three.js and simulation adapters
```

**Example contract to test during MOD_02.** A street generator accepts a versioned definition, local coordinate frame, seed and style catalog. It returns stable feature IDs, indexed mesh buffers, material keys, collision polygons and diagnostics. The caller chooses when and where to run it. The renderer owns GPU resources. The worker protocol in ENG_02 defines who owns transferred buffers. Keep implementation details out of the public API.

## Phase 1 — Define the boundaries

| ID | Depends on | Deliverable and acceptance |
|---|---|---|
| MOD_01 | — | Map imports, runtime globals, content reads, generated assets, test fixtures, licenses and active reservations. Identify cycles and one low-risk extraction. Record baseline build bytes, startup and representative scene costs. |
| MOD_02 | 01 | Draft API examples, dependency rules, units, coordinate axes, ownership, error paths and compatibility policy. Prove the design fits one existing pack and one fictional street. Record unresolved decisions before moving files. |
| MOD_03 | 02 | Introduce private npm workspaces with explicit exports and boundary checks. Keep the root game runnable with existing commands. Verify a clean install, typecheck, tests and production build. Coordinate root manifest and lockfile ownership. |

Dependencies in each table use the MOD prefix unless another prefix is shown.

## Phase 2 — Generative Core

| ID | Depends on | Deliverable and acceptance |
|---|---|---|
| MOD_04 | 03 | Extract stable identities and seeded streams. Pass the existing GEN_04 vectors, including cross-language checks. Reordering records must not change outputs. Keep old import paths working through temporary re-exports. |
| MOD_05 | 04 | Extract schema loading, validation, defaults and overrides. Preserve errors and field paths, reject invalid seeds and resource kinds, and verify callers' inputs remain unchanged. Keep the game schema injectable. |
| MOD_06 | 05 | Extract resource registry and session lifecycle with injected loaders. Test duplicate loads, failed mounts, cancellation, repeated teardown and shared ownership. Release each owned resource once. |
| MOD_07 | 05, 06 | Extract only reusable graph transitions, conditions and sequencing. Prove branching, interruption, save and resume with a fictional encounter. Campaign progression, dialogue content and camera controls stay in the game. |
| MOD_08 | 04–07 | Install the locally packed library into a clean standalone example. Validate, resolve, play and dispose an encounter without Three.js, browser globals, game files or repository aliases. Document the API and compatibility guarantees. |

## Phase 3 — Procedural World Builder

| ID | Depends on | Deliverable and acceptance |
|---|---|---|
| MOD_09 | 02, 04 | Define metres, origin, axes, elevation datum, tolerances, winding and stable IDs. Test coordinate round trips and adjacent sector seams. Include a descending street and a bridge deck above another surface. |
| MOD_10 | 09 | Separate map readers from terrain sampling. Accept local normalized inputs with provenance, uncertainty and missing-height handling. Reproduce a synthetic slope and compare with GEO_02–04 control samples. |
| MOD_11 | 10 | Generate roads, curbs, ramps, stairs and connected sidewalks. Check cross-street joins in both directions, usable widths, stair alternatives and surface identity where elevations overlap. |
| MOD_12 | 11 | Extract block formation and lot subdivision. Preserve exclusions, protected landmarks, access strips, manual overrides and unresolved conflicts. Reject invalid or overlapping parcels with source diagnostics. |
| MOD_13 | 05, 12 | Generate style-driven opening plans and graded frontages. Test explicit door, landmark and mission overrides. Verify level thresholds, closed collision rings and usable approach paths. Run with a synthetic style and without Blender. |
| MOD_14 | 13 | Return typed geometry, bounds, collision and material keys. Connect the existing private Three.js adapter. Compare matched images, triangle counts, bytes, draw calls and disposal. Coordinate with ENG_07 and ENG_08 before changing any shared buffer format. |
| MOD_15 | 08, 14 | Package a standalone fictional street with a slope, intersection, two building families and one protected lot. Regenerate it from a seed in a clean project. Show a second seed, one override and an unchanged neighboring lot. |

The future Av. La Marina, Río Chili and Puente Grau expansion informs the geometry tests. Do not treat a single elevation per horizontal point as sufficient for a bridge and riverbank. Keep actual expansion work on the geography roadmap.

## Phase 4 — Publication readiness

| ID | Depends on | Deliverable and acceptance |
|---|---|---|
| MOD_16 | 08, 15 | Inspect every packed file, transitive dependency, generated output and fixture. Record source, rights, redistribution conditions and attribution. Exclude unapproved maps, photos, character assets, proprietary game content and secrets. Track provenance from MOD_01 onward. |
| MOD_17 | 16 | Establish package-specific CI, semantic versioning, changelogs and compatibility examples. Test clean consumer installs from local tarballs and a dry-run release. Verify the file allowlist and dependency graph. |
| MOD_18 | 17 | Present separate release recommendations for Core and World Builder. Include licensing options, repository strategy, maintenance responsibility, support policy and unresolved risks. Obtain explicit owner approval before changing visibility, licensing or publishing. |
| MOD_22 | 07, 21 | Remove `?pilot`, `&night` and the eighteen switches that close streets, while no other card changes `src`. |

## Integration and rollback

1. Extract one tested module at a time. Establish the original behavior first. Avoid running two production implementations indefinitely.
2. Maintain temporary compatibility exports while migrating consumers. Remove them only after import scans and tests show no remaining users.
3. Preserve generator versions, serialized IDs, saves and authored content. Document intentional output changes separately with a migration path.
4. Test the package alone, then run the root build and relevant game checks. Follow the repository's full test requirement for runtime changes. Match visual comparisons on WebGPU and WebGL 2, and distinguish headless results from physical landscape phones.
5. Record the tested revision, comparison fixture, results, limitations and reversal steps under the claimed evidence directory. Revert a failed integration to the last verified import path and rerun the control.

## Coordinator handoff

- **Start with MOD_01 and ENG_01 in parallel** if separate owners are available. Share the baseline revision, fixtures and measurement protocol. Keep write reservations separate.
- **Next, complete MOD_02** before changing package boundaries. Agree on buffer ownership with the engine track. Keep the existing game structure until the migration has a measured benefit.
- **First implementation proof:** MOD_03–04, followed by a clean consumer test for the seeded stream. Stop widening scope if the game changes behavior.
- **First visual proof:** MOD_15. Publish neither package automatically.

These IDs are proposals. Before dispatch, check the current board for conflicts, create cards with explicit writes and evidence paths, and commit claims according to `AGENTS.md` and `tasks/PARALLEL.md`. No task is claimed by this document.
