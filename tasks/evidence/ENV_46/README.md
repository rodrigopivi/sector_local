# Cathedral corner pedestals, resident pauses and debug place jumps

[Card](../../done/ENV_46_CORNERS_RESIDENTS_AND_PLACES.md) · [Cathedral](../../../src/cathedral.ts) · [Walkers](../../../src/sanFrancisco/walkers.ts) · [Debug menu](../../../src/debug/index.ts)

On 18 December 2026 the user reported three problems, with screenshots. The screenshots stay outside the repository.

## 1. Cathedral corner pedestals

**Cause.**
- Each end arch stands on a stone footing at the two front corners of the Cathedral platform. ENV_41 carried that footing down to the plaza.
- Its front and outer faces end just past the top step, so the lower five treads ran in front of it.
- From the plaza it therefore looked like a heavy block resting on the second step, as in the user's screenshots.

**Fix.**
- `cornerPedestal()` in `elevations.ts` defines a pedestal at each front corner. It runs from the footing's inner and back faces to the outer edge of the lowest side tread, and forward to the third-lowest front tread.
- `cathedral.ts` builds it down to the plaza with a base course, a die and a moulded cap. The upper flights end against its faces.
- The two lowest front treads wrap around its base. They carry the corner walk from the side street onto the forecourt, which `passage.test.mjs` checks at both corners.
- The traversal collider uses the same footprint, so the player and camera stop at the pedestal and cannot stand inside it.

| View | Before | After | WebGL 2 after |
|---|---|---|---|
| West corner from the plaza (the user's view) | [Before](views/before-0-westCorner.jpg) | [After](views/after-0-westCorner.jpg) | [GL](views/after-gl-0-westCorner.jpg) |
| West corner along the front | [Before](views/before-0-westFront.jpg) | [After](views/after-0-westFront.jpg) | [GL](views/after-gl-0-westFront.jpg) |
| West corner face on | [Before](views/before-0-westSouth.jpg) | [After](views/after-0-westSouth.jpg) | [GL](views/after-gl-0-westSouth.jpg) |
| East corner | [Before](views/before-0-eastCorner.jpg) | [After](views/after-0-eastCorner.jpg) | [GL](views/after-gl-0-eastCorner.jpg) |

Night views use the prefix `-4-` in place of `-0-`.

## 2. Residents facing closed doors and walls

**Cause.** On the Calle San Francisco sidewalks, a walker could stop anywhere outside the corners and turn to face the building, "looking at shop windows". Most of those frontages are closed doors, barred windows or plain wall.

**Fix.**
- `frontages.ts` records every open, unshuttered, glazed shop front at street level as a display, with its position, outward normal and width. 31 are recorded; most face the street.
- `buildDistrict` passes these displays to `districtNavigation()`.
- A sidewalk pause now happens only when the walker is level with the glass of a display on its own side, and it faces that window. Anywhere else the walker keeps walking.
- The church-landing and park pauses are unchanged.

## 3. Debug place jumps

- **Menu:** the Depuración menu has a new **Lugares** group under **Parte**, with **Pasaje de la Catedral**, **Calle San Francisco** and **Plaza San Francisco**.
- **API:** the same jumps are available as `window.__aqpDebug.go('pasaje' | 'calle' | 'plaza')`.
- **Checks:** each jump uses the Part jumps' live placement check, at the floor height traversal computes, and leaves progression unchanged. `src/debug/README.md` documents it.

| Place | Target (x, z), facing | View |
|---|---|---|
| Pasaje de la Catedral | (0, −120.75), east along the lane | [View](views/after-place-pasaje.jpg) |
| Calle San Francisco | (67.7, −200), on the cobbles towards the church | [View](views/after-place-calle.jpg) |
| Plaza San Francisco | (44, −440), garden aisle towards the portal | [View](views/after-place-plaza.jpg) |

All three were placed on both renderers.

## Measurements

- **Draws:** median draws per frame are unchanged at every corner view, day and night, on both renderers: west corner 84, along the front 53, face on 82, east corner 63.
- **Frame intervals:** the median is 16.7 ms, the display limit, throughout.
- **Settings:** 960 × 600, seed 33, low texture mode, headless Chrome, with its own Vite cache. Script: `node tasks/evidence/ENV_46/views.mjs <tag> <root> <gpu|gl>`.

## Checks

- `npx tsc --noEmit` passes.
- `npm run build`, then the file-by-file suite (`node --test --test-concurrency=1 tests/*.test.mjs`): 440 of 441 pass ([log](npm-test-serial.txt)).
  - The one failure is "Caminar accepts keyboard and touch…", a 30 s browser startup timeout in `traversal.test.mjs`.
  - Run alone, the file failed once and passed once. On `main` before this change (aeedb86), the same test also failed in the full run and passed alone.
  - It is the existing intermittent startup timeout tracked since CORE_10, not a result of this change.
- The entry bundle is 1,152,720 bytes, with no new files.

New tests:
- `elevations.test.mjs`: each pedestal meets the lowest side tread and the wrapped front treads, and the collider covers it.
- `sanFranciscoWalkers.test.mjs`: every sidewalk pause is abreast of an open shop window and faces it, and most sidewalk positions have no pause.
- `debug.test.mjs`: the three place buttons and `go()` put the player at each target, on the floor, with progression unchanged. This runs on both renderers.

## Limits

- The pedestal's shape is an estimate. There are no on-site measurements of the corner bases.
- Shop windows are as the frontage plan draws them. Streets with few open shops now have few pauses.
- All results are headless. They have not been checked on a device.
