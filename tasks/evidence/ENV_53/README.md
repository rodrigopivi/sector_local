# ENV_53 • Mercaderes layout

![First block, curb transition and cycle crossing](first-block.svg)

[Plan and source attribution](../../MERCADERES.md) · [Baseline](../REF_09/README.md) · [Implementation](../../../src/mercaderes/layout.ts) · [Tests](../../../tests/mercaderesLayout.test.mjs)

## ENV_54 handoff

- Use `mercaderes().stage('first', radius)` with the live traversal radius. Later switch to `'full'`. Only the selected stage supplies active closures, lots, return walls, poses and floor. The parent layout exposes the complete survey for construction. Its end is the Colón axis.
- The X 74 join is station 12.6002, Z −65.1287. The existing plaza owns X ≤ 74. The north sidewalk stays 95 mm above the cobbles at the rail and eases down over 3 m. Continue the curb profile through the transition. Sample the pavement densely enough to capture the 22 cm curb slope. The side strips mark clear space, not additional raised curbs.
- Preserve the 15.8 m opening through X 116.6, then narrow to 8 m by X 146.6. Reconcile the existing corner buildings with the wall guides. Check the X 150 paving boundary independently. The 2.2 m side strips leave 3.6 m down the middle. Block three needs adjusted building footprints where the map indicates less than 8 m.
- The road axes are survey controls. Use the crossing edges for closures. The barrier centre, near face and last reachable centre are X 180.40, 180.04 and 179.72 for the first block, then X 549.10, 548.74 and 548.42 for the complete walk. These use 72 cm feet and a 32 cm radius. Use the same physical depth for rendered feet, collision and sweeps. The floor continues to the physical face for foot sampling.
- At Jerusalén the cycle strip covers X 186.05–187.55. Keep its 1.5 m width inside the shared crossing. The layout leaves the gallery markers closed. Layer −1 does not establish stair depth. Widths, 12 m returns and rises are provisional. All default rises are zero pending evidence. Synthetic test rises of +1, −2, +3 and −1 m exercise the sampler only.
- Before enabling riding, review src/vehicles/surface.ts with the bicycle owner. Its plaza fallback currently classifies nonpositive ground as cobbles. Mercaderes is paved independently of elevation.

## Verification

19 December 2026 • Eight focused tests passed. These include 1,581 seam samples, 48,030 synthetic grade steps, two-way station inversion, both limits, all lot edges and 18 full-route camera poses. Run `node --test tests/mercaderesLayout.test.mjs` and `python3 tasks/evidence/REF_08/check.py`.

`npm test` passed 494/494 including the production build. An isolated Vite build of 1d7a636 matched all 31 output files by SHA-1. No new downloads, scene objects or frame work. The diagram represents design geometry. Gameplay captures, rail removal, actual movement, jumping and camera clearance checks start in ENV_54.
