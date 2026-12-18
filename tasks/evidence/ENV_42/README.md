# Raised Cathedral and San Francisco flights

[Card](../../in-progress/ENV_42_RAISE_CHURCH_STEPS.md) · [Elevations](../../../src/elevations.ts) · [Contracts](../../../src/sanFrancisco/contracts.ts) · [Paving](../../../src/terraces.ts)

The user reported that both flights should be taller and that the San Francisco steps should run all around, with no ramp (18 December 2026, first and second reports, kept outside the repository). The heights are estimates from photographs, not survey measurements.

## What changed

**Cathedral, Plaza de Armas:**
- Six 17 cm risers, up from six of 12 cm. The platform stands at 1.02 m instead of 0.72 m.
- The estimate comes from the Commons view of the long flight with people seated on it ([references/12.jpg](../../../references/12.jpg)).
- The model, nave floor (1.45 m), pews, tour camera and end-arch footings all follow `cathedralLift`.
- The graded east landing scales with the rise, so it still buries the same three lower treads.

**San Francisco atrium:**
- Seven 15 cm courses (1.05 m, up from five of 12 cm) on every open side.
- **Zela side:** the flight now sits inside the old fence line. The fence and rails stand at its top (`atriumEdge`, Z −438.1), and the Zela sidewalk stays clear at its foot, as in the user's photographs.
- **Garden side:** the courses run the whole side to the church. The garden ramp is removed, and the garden is level up to the foot of the flight.
- **Rail:** it runs the top of the garden flight to the church. It leaves the park link open at the Zela corner.
- **East end:** Zela's rising walk still buries the lowest courses.
- **East wall:** the church's east return wall still reaches Zela's building line beside the flight.

**Residents:**
- The step-free park-to-atrium route (`sf-apron`) is gone. The park stroller stays in the park, and the street stroller stays on the cobbles.
- The park link climbs the garden flight, and the Zela route climbs the seven courses to the fence.

**Unrelated fix:**
- A reduced-motion test exposed two ART_18 glances that ignored the setting: the curb glance and the look at the closed doors. Both now limit the head turn as the window glance does.

## Views

| View | Before | After |
|---|---|---|
| Cathedral front | [Before](views/before-cathedralFront.jpg) | [After](views/after-cathedralFront.jpg) |
| Cathedral west flight | [Before](views/before-cathedralWest.jpg) | [After](views/after-cathedralWest.jpg) |
| Cathedral east landing and footing | [Before](views/before-cathedralEast.jpg) | [After](views/after-cathedralEast.jpg) |
| Zela flight from the crossing | [Before](views/before-zelaFlight.jpg) | [After](views/after-zelaFlight.jpg) |
| Zela corner, sidewalk at the foot | [Before](views/before-zelaCorner.jpg) | [After](views/after-zelaCorner.jpg) |
| Garden flight from the park | [Before](views/before-gardenFlight.jpg) | [After](views/after-gardenFlight.jpg) |
| Along the garden side | [Before](views/before-gardenAlong.jpg) | [After](views/after-gardenAlong.jpg) |
| Atrium from above | [Before](views/before-atriumTop.jpg) | [After](views/after-atriumTop.jpg) |

WebGL 2 copies use the `before-gl-` and `after-gl-` prefixes. Captures are headless, 960 × 600, seed 33, clear morning preset, low texture mode ([views.mjs](views.mjs)). "Before" is an archived `main` at 4ddae6f with its own Vite cache.

**Critique against the photographs:**
- The garden side now reads as the long lateral flight of the photographs, with the rail on top.
- The Zela courses and the sidewalk at their foot match the corner view.
- The courses are a single stone tone, whereas the photographs show darker basalt treads.
- There is no handrail down the middle.
- The Cathedral flight is visibly taller from the plaza.

## Checks

These tests moved with the new heights, deriving them from `cathedralLift` and `atrium` rather than fixed numbers:
- **Cathedral:** the elevation, foot-placement, traversal and pedestrian tests.
- **Spawns:** the progression spawn table, now checked against `tasks/evidence/ENV_42/fixtures.json`, a copy of ENV_40's fixture with the nave (1.45) and atrium (1.13) spawns.
- **San Francisco:** the church, route and walker tests, which use the new fence line.

New assertions:
- Seven courses on the Zela flight. The full garden side carries all seven courses at every half metre from Z −440 to the church.
- The atrium is exactly 1.05 m above the garden, and seven 15 cm risers separate the park from the atrium.
- No `sf-apron` route.
- A grounded round trip up the garden flight, across the atrium, down to Zela and back. Each frame changes height by at most one riser.

Results:
- **Perimeter flood:** clean again after the east return fix.
- **`npm test`:** passes 398/398 file by file ([serial log](npm-test-serial.txt)). The default parallel run passed 397/398 ([parallel log](npm-test-parallel.txt)). The failure is the intermittent "Caminar" browser check (blank location label), which ENV_38 recorded; it passed twice in isolation and in the serial run.
- **Combined with ART_19:** after merging `main` with ART_19 (806eeab), the full suite passes 404/404 file by file ([combined log](npm-test-combined.txt)).
- **Board and scope checks:** pass, with the scope extended on `main` (4ddae6f) for the resident glances, the spawn table and the route test.

## Cost

- **Entry bundle:** grows from 1,135,973 to 1,135,886 bytes (−87, −22 gzipped). The ramp code is gone.
- **Assets:** none added.
- **Draws:** not measured. The courses merge into the existing park paving mesh.

## Limits

- Step heights are estimates from photographs.
- On the San Francisco crossing at the foot of the Zela flight, the floor's existing 4 mm blend toward the garden level stays unpaved cobbles (ENV_38 behaviour).
- No physical device was tested.
