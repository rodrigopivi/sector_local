# GEN_26 — Compile portable head assets

Milestone: A3
Depends on: GEN_25
Priority: optional
Owner: codex
Writes: tools/generative/heads, tests/gen_26.test.mjs, tasks/evidence/GEN_26
Blocked by: none

## Outcome

After a positive feasibility decision, compile pinned inputs into local indexed meshes, expression deltas and a versioned asset manifest.

## Acceptance

- [x] Validate indices, normals, seam anchors, units, provenance, license notices and deterministic output. Reject mismatched versions and corrupt inputs. Keep model files outside the game.
- [x] Follow [the facial workstream](../GENERATIVE.md#facial-identity-and-animation). Record commands and evidence with known limits. Run focused checks and the full suite for runtime changes.

## Evidence and handoff

f48a35e • [Compiler handoff](../evidence/GEN_26/README.md). Full, light and shared-bank GLBs loaded through Three.js. Focused tests 2/2 with model enabled. Official NumPy position parity, cross-process repeatability, corrupt-input rejection and seam checks passed. Offline only. GEN_27 awaits GEN_14.
