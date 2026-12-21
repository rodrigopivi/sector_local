# GEN_25 — Evaluate GNM Head offline

Milestone: A3
Depends on: ART_14
Priority: optional
Owner: codex
Writes: tools/generative/gnm_probe.py, tasks/evidence/GEN_25
Blocked by: none

## Outcome

Check upstream revision, model and license scope. Exercise the local shape model on synthetic identities and expressions with no player data or runtime imports.

## Acceptance

- [x] Measure input bytes, generation cost, topology, deterministic replay and variation. Compare axes, scale, neck, atlas and rig requirements with our existing heads. Record reproducible commands, limitations and an explicit compiler go or hold.
- [x] Follow [the facial workstream](../GENERATIVE.md#facial-identity-and-animation). Record commands and evidence with known limits. Run focused checks and the full suite for runtime changes.

## Evidence and handoff

4f6c905 • [Offline evaluation](../evidence/GEN_25/README.md). 32 deterministic identities, separate lower-face expression, cross-process replay and wrong-file rejection. Shared position data wins from sample 17. Proceed to GEN_26 only. No runtime changes or visual approval.
