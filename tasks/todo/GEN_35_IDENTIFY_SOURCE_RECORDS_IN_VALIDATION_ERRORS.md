# GEN_35 — Identify source records in validation errors

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Blocked by: none

## Outcome

QA_28 B4. Make compiler, resolver and adapter diagnostics point back to the source before normalization. Reproduce with uppercase paint on bike.pilot in `content/pilot/index.json`. Sorting currently reports record zero for the third authored record.

MOD_22 removes the study and `src/generative/resolve.ts`, which this card names. Its evidence lists what went and the last commit that has it. Plan this card anew before it starts.

## Acceptance

- [ ] Report file, record or resource ID, field and reason. Preserve machine-readable error codes. Use original file indices where an ID is missing, invalid or ambiguous.
- [ ] Permute records, resources and dialogue lines. Cover schema errors, binding failures, overrides and adapter errors. Verify the reported location identifies the offending authored value in each order.
- [ ] Keep canonical output bytes and seeds unchanged for valid inputs. Coordinate edits to compile.mjs with SL_01 and reuse these diagnostics in GEN_23.

## Evidence and handoff

Pending. Reserve paths before dispatch. Record the revision, reproduction, focused checks and remaining limits in `tasks/evidence/GEN_35/`. Follow the [review protocol](../ROADMAP.md) for runtime and visual changes.
