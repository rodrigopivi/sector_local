# The San Francisco nave grounded on the garden side

[Card](../../done/ENV_45_EXTEND_SAN_FRANCISCO_NAVE.md) · [Church](../../../src/sanFrancisco/church.ts) · [Contracts](../../../src/sanFrancisco/contracts.ts) · [Paving](../../../src/terraces.ts)

On 18 December 2026 the user and clients reported a floating building beside the church on the garden side. They supplied screenshots and Street View photographs; the images stay outside the repository.

**Cause.**
- An 8 m "return" wall stood on the garden edge (X 55.2). It was built at platform height, so its foot hung above the garden, and plain painted windows and a gate faced the park.
- The flight and rail stopped at the tower.
- The mapped nave wall (X 62.6–62.9) had no building at all.

**In the photographs:**
- The church fills the whole east side of the garden.
- The fenced platform and its flight continue along it to the north end.
- The nave's west wall shows stepped buttresses, small deep windows set high, and the side chapel's carved portal with a niche and its own short stair.

## What changed

- **Garden edge:** the false wall and its painted bays are gone, from rendering, collision and the contracts.
- **Nave:** a 12.4 m nave mass on the mapped line, `naveX` = 62.7, from the tower block to the north wall. Its west face has:
  - a plinth, string course and cornice;
  - two two-stage buttresses with weathered caps;
  - two small barred windows set high in the wall;
  - the side chapel frontispiece. It has paired pilasters, an arched timber door with iron straps, an entablature, a niche with a figure, a coped gable and one window above.
- **Chapel stair:** three 15 cm steps (0.32 m going) between low parapets. They are in the walkable height map and close at the door.
- **Tower base:** its garden face gains a plinth, a cornice and one deep barred window, as in the photographs.
- **Platform and flight:** the seven-course flight and the platform now run the whole side, from the tower to the north wall. The floor contract already had this grade; only the paving was missing. `routeBase` now treats the platform as part of the precinct up to the nave, not the garden edge.
- **Rail:** the iron rail runs the full side as two runs (`gardenRails`), with gate posts and an opening before the chapel. `gardenRail` remains the southern run.

Unchanged:
- the main front, tower, Zela flight and fence;
- the park layout, seats, lamps and paths;
- resident routes.

## Views

The same views were captured on the parent commit ("before") and this change ("after"). Settings: 960 × 600, seed 33, low texture mode, headless Chrome, its own Vite cache. Script: `node tasks/evidence/ENV_45/views.mjs <tag> <root> <gpu|gl>`.

| View | Before | After | WebGL 2 after |
|---|---|---|---|
| Park aisle towards the side and the front (Street View) | [Before](views/before-0-aisle.jpg) | [After](views/after-0-aisle.jpg) | [GL](views/after-gl-0-aisle.jpg) |
| Facing the nave and side chapel | [Before](views/before-0-chapel.jpg) | [After](views/after-0-chapel.jpg) | [GL](views/after-gl-0-chapel.jpg) |
| Foot of the flight beside the tower (the user's screenshot) | [Before](views/before-0-flight.jpg) | [After](views/after-0-flight.jpg) | [GL](views/after-gl-0-flight.jpg) |
| North end back towards the tower | [Before](views/before-0-north.jpg) | [After](views/after-0-north.jpg) | [GL](views/after-gl-0-north.jpg) |
| Overview | [Before](views/before-0-overview.jpg) | [After](views/after-0-overview.jpg) | [GL](views/after-gl-0-overview.jpg) |

Night views use the prefix `-4-` in place of `-0-`. Draws and frame intervals are in `views/<tag>.json`.

Median draws per frame match before and after at every view, day and night, on both renderers: aisle 49, chapel 41, flight 39, north 219, overview 59. The new stone and iron merge into the church's existing batches. Median frame intervals are 16.7 ms, the display limit, throughout. The entry bundle grows from 1,147,242 to 1,150,570 bytes, with no new files.

## Checks

- `npx tsc --noEmit` passes.
- `tests/sanFranciscoChurch.test.mjs` adds two tests:
  - The platform is open and level to the nave. The flight meets the garden, the nave blocks, its face meets the platform, the rail runs the side and the gate stands before the chapel.
  - The chapel stair rises to its closed door.

- `npm run build`, then the file-by-file suite (`node --test --test-concurrency=1 tests/*.test.mjs`): 438/438 pass ([log](npm-test-serial.txt)).
- All of these results are headless. They have not been checked on a device.

## Limits

- The nave's height, buttress spacing, window positions and chapel dimensions are estimates from the photographs. The plan position is mapped.
- No on-site measurements were used.
- The chapel figure is a simple stand-in.
- Rain still treats the old garden edge as the shelter line, so rain stops at the platform's west edge. `src/rain.ts` is reserved by CORE_11, which can move the line to `naveX`.
