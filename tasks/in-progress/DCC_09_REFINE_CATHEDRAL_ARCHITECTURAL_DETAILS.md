# DCC_09 — Refine Cathedral architectural details

Milestone: A3
Depends on: ENV_10, ENV_13
Priority: optional
Owner: iris-4
Writes: assets-source/blender/architecture/cathedral, tools/blender/cathedral, src/cathedralModel, references/cathedral, tests/dcc_09.test.mjs, tasks/evidence/DCC_09
Blocked by: none

## Outcome

Replace the outside of the Cathedral, now built by code with heights estimated by eye, with a model made in Blender. It is the heaviest building: about 81 MB of shapes. Begin with one entrance bay and one carved capital. Go on to the whole front, towers and sides only if they look better and the whole is on course to be lighter. The nave, the platform, the doors and all collision stay. This card makes the model as a module in `src/cathedralModel` and compares it in a test scene. DCC_27 puts it in the square.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Match local references, façade rhythm, tower sightlines and sillar scale. Compare sculpted, baked and existing detail at pedestrian and distant views. Flag uncertain dimensions.
- [ ] Verify asymmetric stair grades, passage access, camera clearance and dry nave. Preserve the main-door boundary for M27 and interior space for M29. Keep encounter logic in the campaign.
- [ ] Measure the portal review matrix against the current Cathedral. Report reuse, remaining artistic gaps and a recommendation for later towers, vaults and interior fittings.
- [ ] The finished outside holds less memory than the present one on the same views. Repeated columns, capitals and windows are shared parts (CORE_40).

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_09/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
