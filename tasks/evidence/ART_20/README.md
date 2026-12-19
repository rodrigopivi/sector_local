# ART_20 Parked bicycles: evidence

## What changed

- `src/vehicles/bicycleModel.ts`: a procedural Arequipa city bicycle. It has:
  - a diamond or step-through frame and a fork with a 70° head angle;
  - a quill stem with swept-back bars, grips, brake levers and a bell;
  - a sprung leather saddle, a rear rack and mudguards (in the frame colour on step-throughs, chrome on diamonds);
  - a chain over the ring and sprocket, a chain guard, a front lamp and a rear reflector;
  - 32-spoke wheels on hubs, cranks and pedals, and a kickstand;
  - a wicker or black wire basket on some bikes.

  Every part carries its colour and a metalness/roughness pair, so one material draws the whole bike or a whole plaza of them. `bicycleModel(style)` keeps the moving parts separate (steering assembly, wheels, cranks, level pedals, kickstand) for ANIM_09, posed straight from VEH_01's state.
- `src/vehicles/parking.ts`: 13 parked bicycles as plain data.
  - **Main plaza (8):** a pair in line with the north kerbside bench at X −30; bikes leaning on the lamps at (16.4, −38.9), (−40.65, 15.3) and (−16.4, 38.9); single bikes by the benches on the east, west and south rows.
  - **Plaza San Francisco (5):** by the west aisle bench at Z −449; leaning on the aisle lamp at Z −459.2; by the east aisle bench at Z −462; a pair on the north edge, west of the Zela entry walk.

  There are five paints, two frame styles, three baskets, kickstand or lamp-post stands, with varied bar turns and crank and wheel angles.
- `src/plaza.ts` and `src/sanFrancisco/park.ts` add one merged mesh per plaza.
- `src/traversal.ts` adds each bicycle's footprint (VEH_01's size) to `collisionLayout().blocks` and returns `bicycles`, a map from id to block, so CORE_13 can take one away while riding it.

## Checks

The script is `node tasks/evidence/ART_20/views.mjs <tag> <root> <gpu|gl>`. It captures headless Chrome on SwiftShader at 960 × 600, seed 33, low texture mode, in clear morning (phase 0) and night (phase 4). Base is an archive of main at the ART_20 claim, so the comparison is like for like.

Median draws per frame, the same on both renderers and both phases:

| View | Base | Bicycles | Added |
| --- | --- | --- | --- |
| mainNorth | 97 | 98 | +1 |
| mainLamp | 105 | 106 | +1 |
| mainWest | 92 | 93 | +1 |
| sfAisle | 48 | 49 | +1 |
| sfNorth | 233 | 235 | +2 (mesh and its shadow) |
| sfWide | 72 | 73 | +1 |

Each plaza adds at most 2 draws (the budget was 4). Screenshots: `views/<tag>-<phase>-<view>.jpg` for base-gpu, bikes-gpu, base-gl and bikes-gl. Frame stats: `views/<tag>.json`. Frame pacing is 16.7 ms in every view, which is the SwiftShader vsync and says nothing about device cost. A merged plaza mesh holds about 17.5k vertices (non-indexed, about 5.9k triangles) per bicycle.

`tests/bicycleModel.test.mjs` (9 tests) covers:
- counts: 6–8 and 4–6 bikes, with variety;
- placement:
  - level paving under both tyres, not grass;
  - clear of every other collider (lamp-leaning bikes touch only their post) and of each other;
  - beside a bench or lamp or at the terrace edge;
  - clear of the San Francisco walking circuit;
  - each main plaza bike leaves a 1.5 m walk;
- colliders: a riding bike stops against a parked one;
- mount points: each spot gives a free mount point, on the side away from the post;
- the model:
  - wheels touch the ground at the axles, and the rig points sit on the parts;
  - the basket sits above the guard;
  - the kickstand foot meets the paving at the parked lean, and a leaning saddle meets its post;
  - one mesh, one material, a vertex budget, and the rideable part names.

Other tests:
- `tests/traversal.test.mjs`: the player is blocked by a parked bicycle and walks round it.
- Existing route tests caught two of my first spots, and both were moved:
  - The walker route `sf-zela-park` crossed the first spot for the Zela pair, on the entry walk. The pair moved west of it.
  - The QA_20 keyboard walk loop (`sanFranciscoLoop.test.mjs`) uses the perimeter walk at Z ±40, behind the benches. The row bicycles now stand in line with the benches at Z ±39.
- `tests/bicycle.test.mjs`: the renderer-free check now exempts `*Model.ts`.

npm test (serial): see `npm-test-serial.txt`.

## Handoff

- **ANIM_09:** `bicycleModel(style)` and `pose(state)`; `RIG` holds the saddle, grips, pedal spindles (crank 0.17 m, pedals at ±0.16 m), steering axis and basket.
- **CORE_13:** remove `collisionLayout().bicycles.get(id)` from `blocks` while that bicycle is ridden, and hide it with `showParked(plazaMesh, id, false)` (its vertex range collapses; `true` restores it exactly). Wherever it is left, it needs a new block and a rideable model.
- These are headless captures. No device was used.
