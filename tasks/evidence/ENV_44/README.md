# Plaza San Francisco brought to the main plaza's finish

[Card](../../done/ENV_44_FINISH_PLAZA_SAN_FRANCISCO.md) · [Park](../../../src/sanFrancisco/park.ts) · [Garden kit](../../../src/gardens.ts)

The user and reviewers found the park far less photorealistic than the main plaza (18 December 2026).
- **Before:** the park was built from flat-coloured boxes: green box beds with sphere "shrubs", slat-box benches, simple lamps, a plain cylinder basin with a cone, and a primitive statue.
- **Main plaza:** textured turf, leaf-textured hedges and roses, bark-textured trees, palms and detailed iron furniture.

## What changed

The main plaza's prop builders in `gardens.ts` (bench, lamp, palm, hedge, roses) are now functions. The plaza calls them unchanged, in the same order. `gardens()` also returns them as a kit with the turf, leaf and bark materials. `plaza.ts` passes the kit to the San Francisco builders.

Using that kit, the park now has:
- **Beds:** six 6 × 8 m beds with grey dressed-stone kerbs (sillar texture, world-scaled UVs). Each holds a textured turf lawn, clipped hedges along both long sides, roses at the ends and a low iron hoop fence on the kerb, as in the user's photographs.
- **Trees:** larger and more varied mature broadleaf trees (size 1.15–1.75, up from 1.06–1.30), and a young palm in three beds.
- **Benches and lamps:** the main plaza's iron bench and three-lantern lamp. The seat anchor rises from 0.46 to 0.51 m to match the bench, and resident sitters follow it through `districtNavigation().seats`. The light anchors sit at the lanterns.
- **Basin:** an octagonal grey-stone basin with a moulded rim and still water, and a central bowl on a baluster, replacing the cylinder and cone.
- **Statue:** San Francisco as a bronze robed friar with a folded habit, cowl, knotted cord and arms raised in a V with wide sleeves. He stands on a sillar pedestal with moulded courses and a bronze plaque.

Without the kit (geometry-only tools and tests), plain stand-ins keep the same footprints, seats and lights. Colliders, the stroller circuit, paths and resident routes are unchanged.

## Views

| View | Before | After | WebGL 2 after |
|---|---|---|---|
| Garden from the Zela entry, morning | [Before](views/before-0-garden.jpg) | [After](views/after-0-garden.jpg) | [GL](views/after-gl-0-garden.jpg) |
| Bed, bench and lamp | [Before](views/before-0-bed.jpg) | [After](views/after-0-bed.jpg) | [GL](views/after-gl-0-bed.jpg) |
| Central aisle | [Before](views/before-0-aisle.jpg) | [After](views/after-0-aisle.jpg) | [GL](views/after-gl-0-aisle.jpg) |
| Basin | [Before](views/before-0-basin.jpg) | [After](views/after-0-basin.jpg) | [GL](views/after-gl-0-basin.jpg) |
| Statue | [Before](views/before-0-statue.jpg) | [After](views/after-0-statue.jpg) | [GL](views/after-gl-0-statue.jpg) |
| Garden at night | [Before](views/before-4-garden.jpg) | [After](views/after-4-garden.jpg) | [GL](views/after-gl-4-garden.jpg) |
| Main plaza garden (reference, unchanged) | [Before](views/before-0-plazaGarden.jpg) | [After](views/after-0-plazaGarden.jpg) | [GL](views/after-gl-0-plazaGarden.jpg) |

Night copies of every view use the `-4-` prefix. Captures are headless at 960 × 600, seed 33, low texture mode ([views.mjs](views.mjs)). "Before" is an archived `main` at 4d1ac3c with its own Vite cache.

**Critique:**
- The beds, furniture and lamps now share the main plaza's materials and models, and the night view is lit by the same lanterns.
- The garden reads like the user's photographs: hedged lawns behind low hoops, mature trees and benches facing the aisle.

**Limits:**
- The statue is a procedural approximation with no sculpted face. Close up from below, its open sleeve ends read as cones.
- The basin has no running jet.
- The planting is the main plaza's, not species-matched to the San Francisco photographs.

## Measurements

Median draws per frame, before → after, on both renderers:

| View | Draws |
|---|---|
| Garden | 51 → 62 |
| Bed | 131 → 141 |
| Aisle | 48 → 59 |
| Basin | 39 → 50 |
| Statue | 38 → 44 |
| Main plaza | 155 → 155 (unchanged) |

- **Frame interval:** median and 95th percentile stayed at 16.7–16.8 ms, the display limit, in every view, on WebGPU and WebGL 2, by day and by night.
- **Main-thread time:** median 2.5–3.9 ms per frame, within noise of before.
- **Entry bundle:** grows from 1,143,875 to 1,147,242 bytes (+3,367). No new assets: the kit reuses the bark, grass and leaf textures already loaded.

Full numbers are in [before](views/before.json), [after](views/after.json), [before GL](views/before-gl.json) and [after GL](views/after-gl.json). Headless only, with no physical device.

## Checks

**Updated tests:**
- `tests/sanFranciscoPark.test.mjs` and `tests/sanFranciscoIntegration.test.mjs`: seats at `SEAT` (0.51 m).
- `tests/sharedPlaza.test.mjs`: trunks on the turf inside the kerb (+0.24).

**`npm test`:** after the updates, the file-by-file run passes 428/429 ([log](npm-test-serial.txt)).
- The one failure is the WebGL 2 "plaza viewpoints" startup check: a 30 s timeout waiting for the canvas. It passed twice in isolation.
- The earlier run's intermittent "Caminar" check also passed twice in isolation.
- Both match the cold-start WebGL stalls recorded in ENV_38, now tracked by CORE_10.
- The park builds somewhat more garden geometry at startup, so CORE_10 should include it in its first-view profiling.

After merging `main` with CORE_10's first-view fixes, the file-by-file suite passes 433/433, including both WebGL 2 startup checks ([combined log](npm-test-combined.txt)).
