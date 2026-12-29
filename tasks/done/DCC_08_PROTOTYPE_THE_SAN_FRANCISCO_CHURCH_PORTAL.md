# DCC_08 — Prototype the San Francisco church portal

Milestone: A3
Depends on: DCC_04, DCC_05, DCC_13, ENV_36, SL_01
Priority: optional
Owner: codex
Writes: assets-source/blender/architecture/sanFrancisco, tools/blender/portal, src/sanFrancisco/portalStudy.ts, src/sanFrancisco/church.ts, src/plaza.ts, src/walk.ts, content/assets/sanFrancisco, tests/dcc_08.test.mjs, tasks/evidence/DCC_08
Blocked by: none

## Outcome

Compare one opt-in portal with the accepted procedural church in the same scene. Give QA_32 a reproducible switch and unchanged control.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Use the ENV_36 reference ledger and current ENV_42 grade. Model the surround, mouldings, carved stone and wood. Document estimates and preserve the closed door, sightlines, stair and ramp geometry.
- [x] Replace only the corresponding visual surfaces. Test seams, double faces, shadows, contact and camera clearance. Inject missing and invalid exports and confirm the previous geometry stays usable.
- [x] Run the matched capture matrix and route checks in the Blender plan. Include actual production output, human critique, cost reports and a disable rehearsal. No default-route downloads.

## Evidence and handoff

2026-12-22 • 2a6d704 and c7da952 integrated at 5b64395. [Evidence](../evidence/DCC_08/README.md). Opt-in portal, 80 pairs on two renderers, eight detail sweeps and 80 rollbacks. Combined 10 walk launches and 22 focused tests passed. Two keyboard ride timing failures in npm test, isolated rerun 3/3. QA_32 required before adoption.
