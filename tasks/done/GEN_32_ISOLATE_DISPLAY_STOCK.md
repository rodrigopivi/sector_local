# GEN_32 — Isolate display stock

Milestone: A3
Depends on: GEN_02, GEN_31, ENV_58
Priority: required
Owner: codex
Writes: src/mercaderes/build.ts, src/mercaderes/frontages.ts, tests/gen_32.test.mjs, tasks/evidence/GEN_32
Blocked by: none

## Outcome

Extract the resolver-independent builder change from GEN_06. Let a trusted adapter vary one display's goods without mutating its parcel, signs, trade, lighting or neighbors. GEN_06 still owns mapping validated, resolved data to this input after GEN_04.

## Acceptance

- [x] Keep exact GEN_02 output at the original seed. Verify only the target goods change at another seed, including checks for invalid inputs and repeatability.
- [x] Measure actual geometry and draws with matched views, run focused tests, full suite, scope and board checks.

## Evidence and handoff

2026-12-21 • 72cc4ce • [Matched views and tests](../evidence/GEN_32/README.md). Seed 7 exact, seed 8 confined to window goods, draws unchanged. 39/39 focused tests, 614/615 full suite. Keyboard ride passed serially on base and candidate after a timeout. GEN_06 consumes the builder input after GEN_04.
