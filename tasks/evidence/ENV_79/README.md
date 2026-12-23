# ENV_79 evidence • The park and the far sides of the Chili

**Every view from the bridge, La Marina and the way down now ends in ground, houses or trees, and the volcanoes stay visible up the river.** The slope, walls and stacked houses resemble the open photographs in layout and colour. All houses and trees are invented. ENV_77 joins the modules in the game.

![From the bridge to the south-east, up the river, down the river, the oval, halfway down, La Marina past the rail, from the air, the upper balustrade](views.jpg)

These pictures come from a test page. They also show the work of DCC_18 (bridge), ENV_77 (streets) and ENV_78 (river), with a plain sun and fog in place of the game's lighting.

![Left WebGPU, right WebGL 2. Last row: night, WebGPU](renderers.jpg)

## What it is

- `park(stone)` in [park.ts](../../../src/chili/park.ts): the park north of the upper street, the lawn and stacked houses south of it, the low white walls along La Marina and the balustrades of the upper street from X −310 to −256.
- `far(stone)` in [far.ts](../../../src/chili/far.ts): the west bank and the oval, La Marina past the rail, the fields up the river, the two roads east of the way down and the city behind the hillside.

## Compared with photographs

| Photograph | Agrees | Differs |
|---|---|---|
| `park-and-river.jpg` | Lawn below the white balustrade, small white obelisks, conifers, white wall beside a climbing road, stacked houses in brick, cream, blue and ochre | Real houses are more varied and have wires, signs and laundry. The real lawn is drier |
| `downstream.jpg` | Two to four storeys on the east side, trees on the west side, hills behind | The next bridge is only a simple slab at Z −340, where the drawn river ends. The real one is nearer |
| `deck.jpg` | Tall conifers beside the street, white balusters | Real conifers droop more and are browner |

## Size

| | |
|---|---|
| Triangles | 146,432 |
| Draws in one pass, everything in view | 17. Four of them cast shadows and are drawn again in the shadow pass |
| Vertex and index data | 8.6 MB in WebGPU, 7.9 MB in WebGL 2 |

The limits were 150,000 triangles, about 20 draws and 14 MB. The leaf texture is drawn in code, 256 × 128.

## Checks

`node --test tests/env_79.test.mjs`: the same result on each run, finite numbers, nothing lower than 2.6 m over the open ground, ground at the planned level along the edges, no step where La Marina passes the rail, and the size limits. Views were also drawn over a magenta sky to find holes in the ground.

## Estimated or invented

- Invented: every house, tree, terrace, bench, obelisk position, field and the exact course of the climbing road.
- Estimated: all heights, from `layout.ts`. Beside the bridge the lawn climbs more slowly than `land()`, so that the bridge walls stay visible. South of Z −402 the valley repeats its last mapped section.
- The ground rises at both ends of the river to close the view. The real valley goes on.

## Not measured

Frame time on any device, phones, and the final look with the game's own light and weather.
