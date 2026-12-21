# GEN_02 — Pin Mercaderes reference outputs

Milestone: A3
Depends on: ENV_58, CORE_17
Priority: required
Owner: iris
Writes: tools/generative/baseline.mjs, tests/gen_02.test.mjs, tasks/evidence/GEN_02
Blocked by: none

## Outcome

Capture a post-ENV_58 reference build in an isolated checkout. Use the planning probe and the existing ENV_56 camera studies. No runtime edits.

[Generative Framework](../GENERATIVE.md) · Definition format and validation · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Confirm block one north display lot at X 116.6–129. Check public path, door, light, resident, furniture and bike clearance. Publish stable anchor candidates with measured ground height and world yaw.
- [x] Preserve exact parcel, buffer, light and collision comparisons plus matched dawn, dusk and wet night views, cold entry, direct start, repeat and route timings on both renderers. Repeat the seed mutation with a known affected field.
- [x] Record renderer, revision, preset, commands, camera, seed, reference provenance and device limitations. Keep CORE_17 captures intact.

## Evidence and handoff

2026-12-21 • a55a072 merged a877884 • [Reference](../evidence/GEN_02/README.md). 36/36 combined tests, 31 build files unchanged. Block one north accepted with street-facing yaw 3.0856, counter z −0.95 and stand (−3.1, −2.9), local yaw 1.5708. Preserve the original as a negative placement control. GEN_31 supplies corrected data. Headless timings only.
