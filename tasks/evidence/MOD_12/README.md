# MOD_12 — Blocks and lots

24 December 2026. `formBlocks` and `cutLots` in `packages/world-builder`. The game had this only as an offline tool in Python for two blocks ([GEO_06](../GEO_06/README.md)), which needs Shapely. This one is TypeScript without a library, for any block between streets.

| Asked for | Answer |
|---|---|
| Exclusions, landmarks, ways in | `reserved`. No generated lot touches them, holes included |
| Manual overrides | `set`. They come first and carry their source |
| Unresolved conflicts | Listed with both sources and the shared area. Nothing is cut to fit |
| Invalid or overlapping lots | Refused with the place in the file, the source and the rival |

## Checks

`tests/mod_12.test.mjs`, 7 tests. An invented town on a slope gives two blocks, one with a dead end inside. Every pair of lots, and every lot against its block, is checked for shared ground.

**Control: the 14 proposed lots of GEO_06.** The same 14 fronts come out, within 2 mm. Three have another depth: 11 → 5, 14 → 5 and 8 → 11 m. GEO_06 kept a lot that lost up to 15 % of its area at a bent street and moved the back straight north or south. Here a lot is whole or takes the next depth, and its back runs parallel to its front.

## Corrected while building the town of MOD_15

A lot in a bend was lost, because its neighbours were cut square to their own fronts and met behind it. So was the last lot at a sharp corner. Now two neighbours share one direction at their border, and a corner lot runs along the other street. The control did not change.

## Limits

- **Nothing was removed.** The Python tool made evidence that the shipped `src/northPilot/lots.json` was built from. It stays until MOD_15 decides about the tools of the game.
- Lots are strips along the streets. The inside of a block stays open.
- Speed was not looked at. Two blocks with 68 buildings take well under a second.

Own work. The test reads the control file of GEO_06 (© OpenStreetMap contributors, ODbL). The package holds none of it.
