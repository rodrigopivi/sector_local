# GEN_58 — world-builder for real streets

26 December 2026. Repairs of the four weak points found in [GEN_57](../GEN_57/README.md). Only the package changed. The game does not use it yet.

| Weak point | Now |
| --- | --- |
| One width for a whole street | `widths` in a street, changing evenly between places |
| Rows ended before the corner | `"corners": true` in a row |
| A lot could go missing without a word | `gaps` names the place and the reason |
| Equal houses side by side | `"apart": true` in a row |

## On the data of Calle Zela

The files of GEN_57 (commit `cfff3b67`) with both wishes added to their rows. The connector of the trial had to stretch the corner houses. That is no longer needed.

| | South | North |
| --- | --- | --- |
| Fronts in the game | 57.41 m | 57.01 m |
| Rows before | 56.55 m | 56.19 m |
| Rows with `corners` | 57.42 m | 57.15 m |

Seeds 1, 2 and 3 gave no equal neighbours and no gaps. Before, a seed had to be searched for.

## Limits

- A sidewalk cannot begin or end in the middle of a street. Split the street there.
- `apart` compares houses along one side of a street, not around a corner.
- Front that a landmark takes is not listed as a gap.
- Collisions, rain and people are not part of this.

## Checks

`tests/gen_58.test.mjs`, 7 tests. `node tools/modules/check.mjs`: the programs written for 0.0.0 fit and give the same results. `test:changed`: 151 passed, 1 skipped, none failed. `test:smoke` passed on both renderers. The full suite runs once with the next card of this batch.
