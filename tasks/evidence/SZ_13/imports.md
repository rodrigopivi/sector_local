# GEN_12 static import inventory

Paths relative to src/generative, then src or the repository. Counts exclude the root.

| Module | Direct value imports | Direct type imports | Reachable files | City markers |
|---|---|---|---:|---:|
| `adapters/bicycle` | `vehicles/bicycleModel`, `vehicles/parking`, `mercaderes/route`, `resolve`, `validate`, `adapters/frontage` | — | 13 | 7 |
| `adapters/frontage` | `mercaderes/frontages`, `mercaderes/route`, `resolve`, `validate` | `mercaderes/build` | 10 | 6 |
| `adapters/resident` | `residentLooks`, `validate` | `identity`, `contracts`, `resolve` | 4 | 1 |
| `camera/pilot` | `follow` | `traversal`, `resolve` | 3 | 2 |
| `contracts` | — | — | 0 | 0 |
| `dialogue/pilot` | — | `contracts`, `mission/pilot` | 0 | 0 |
| `identity` | — | — | 0 | 0 |
| `mission/pilot` | — | `contracts` | 0 | 0 |
| `pilot` | `residents/pilot`, `mercaderes/route`, `session`, `validate`, `resolve`, `pilotCity`, `adapters/frontage`, `adapters/resident`, `adapters/bicycle`, `mission/pilot`, `camera/pilot`, `dialogue/pilot`, `content/pilot/keeper.json` | `walk`, `pedestrians` | 61 | 22 |
| `pilotCity` | — | `validate`, `resolve` | 0 | 0 |
| `resolve` | `validate`, `identity` | `contracts` | 3 | 0 |
| `resources` | — | `contracts` | 0 | 0 |
| `session` | — | `resources` | 0 | 0 |
| `validate` | `content/schema/pack.v1.schema.json` | `contracts` | 1 | 0 |

## Shortest value paths to selected city modules

- `camera/pilot` → `follow` → `elevations`
- `camera/pilot` → `follow` → `passageLayout`
- `adapters/bicycle` → `vehicles/parking`
- `adapters/bicycle` → `mercaderes/route`
- `adapters/bicycle` → `mercaderes/route` → `mercaderes/layout`
- `adapters/bicycle` → `adapters/frontage` → `mercaderes/frontages`
- `adapters/bicycle` → `mercaderes/route` → `mercaderes/layout` → `passageLayout`
- `adapters/bicycle` → `adapters/frontage` → `mercaderes/frontages` → `mercaderes/displays`
- `adapters/bicycle` → `mercaderes/route` → `mercaderes/layout` → `passageLayout` → `elevations`
- `adapters/frontage` → `mercaderes/frontages`
- `adapters/frontage` → `mercaderes/route`
- `adapters/frontage` → `mercaderes/frontages` → `mercaderes/displays`
- `adapters/frontage` → `mercaderes/route` → `mercaderes/layout`
- `adapters/frontage` → `mercaderes/route` → `mercaderes/layout` → `passageLayout`
- `adapters/frontage` → `mercaderes/route` → `mercaderes/layout` → `passageLayout` → `elevations`
- `pilot` → `mercaderes/route`
- `pilot` → `content/pilot/keeper.json`
- `pilot` → `mercaderes/route` → `mercaderes/layout`
- `pilot` → `adapters/frontage` → `mercaderes/frontages`
- `pilot` → `adapters/resident` → `residentLooks`
- `pilot` → `adapters/bicycle` → `vehicles/parking`
- `pilot` → `residents/pilot` → `pedestrians` → `mercaderes/life`
- `pilot` → `residents/pilot` → `pedestrians` → `santaCatalina/walkers`
- `pilot` → `residents/pilot` → `pedestrians` → `elevations`
- `pilot` → `residents/pilot` → `pedestrians` → `passageLayout`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal`
- `pilot` → `residents/pilot` → `pedestrians` → `sanFrancisco/walkers`
- `pilot` → `adapters/frontage` → `mercaderes/frontages` → `mercaderes/displays`
- `pilot` → `residents/pilot` → `pedestrians` → `santaCatalina/walkers` → `crossStreets/layout`
- `pilot` → `residents/pilot` → `pedestrians` → `santaCatalina/walkers` → `santaCatalina/layout`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal` → `sanFrancisco/route`
- `pilot` → `residents/pilot` → `pedestrians` → `sanFrancisco/walkers` → `sanFrancisco/contracts`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal` → `sanFrancisco/route` → `sanFrancisco/frontages`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal` → `sanFrancisco/route` → `sanFrancisco/church`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal` → `sanFrancisco/route` → `sanFrancisco/furniture`
- `pilot` → `residents/pilot` → `pedestrians` → `traversal` → `sanFrancisco/route` → `sanFrancisco/park`
- `pilot` → `residents/pilot` → `pedestrians` → `sanFrancisco/walkers` → `sanFrancisco/contracts` → `sanFrancisco/layout`
