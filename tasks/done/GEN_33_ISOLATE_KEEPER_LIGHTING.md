# GEN_33 — Isolate keeper lighting

Milestone: A3
Depends on: GEN_12
Priority: required
Owner: codex
Writes: src/generative/pilot.ts, src/generative/keeperLight.ts, tests/gen_33.test.mjs, tasks/evidence/GEN_33
Blocked by: none

## Outcome

Resolve the QA_28 interaction stalls without changing shared scene lighting. Supersede the GEN_12 fill technique while preserving night readability.

## Acceptance

- [x] Keep scene light count stable through mount, conversation, release and disposal. Preserve borrowed materials and the default route.
- [x] Check day and night framing, face detail, both outfits, cleanup and both renderers.
- [x] Compare first pedal and cold greeting gaps against controls, recheck jumps and record costs and limitations for independent QA_28 review.

## Evidence and handoff

2026-12-21 · [Runtime and measurements](../evidence/GEN_33/README.md) at 197266f and a18a321, merged in bc006af. The combined build matched all 38 files independently tested by Iris. The completed Phase 2 matrix scored 25/25 with the 4be1671 comparison tool. QA_28 owns the independent archive and adoption decision.

Across both renderers, first pedals with the pilot measured 16.8–50 ms. The highest of 24 cold greetings was 100 ms. Four WebGL 2 greetings hit that threshold. Warm jump gaps were 16.8 ms. Scene lights stayed stable with no keeper light. Daytime face brightness stayed within 0.1% and night eyes remained legible. Matched views show less shading across the face and less light on clothing and stone. Ten visits per backend and cleanup passed. Headless Chrome only.

The initial developer study included two above-threshold greetings. Preserve them. The independent 19-step matrix ended at 18:28:26 UTC. A subsequent extra WebGL 2 run starting at 18:28:45 UTC overlapped the coordinator's browser checks (18:29:06–18:30:41 and 18:31:00–18:31:44 UTC). Keep its 150 ms outlier separate from isolated measurements.

Combined checks passed 6/6 focused tests. npm test passed 676 of 679, with GNM_INPUT skipped and two keyboard ride failures (interval and timeout). The entire riding file passed 3/3 on serial rerun. Board and scope checks passed.
