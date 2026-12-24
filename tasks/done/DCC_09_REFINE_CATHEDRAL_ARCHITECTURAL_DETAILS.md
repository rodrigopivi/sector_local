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

- [x] Match local references, façade rhythm, tower sightlines and sillar scale. Compare sculpted, baked and existing detail at pedestrian and distant views. Flag uncertain dimensions.
- [x] Verify asymmetric stair grades, passage access, camera clearance and dry nave. Preserve the main-door boundary for M27 and interior space for M29. Keep encounter logic in the campaign.
- [x] Measure the portal review matrix against the current Cathedral. Report reuse, remaining artistic gaps and a recommendation for later towers, vaults and interior fittings.
- [x] The finished outside holds less memory than the present one on the same views. Repeated columns, capitals and windows are shared parts (CORE_40).

## Evidence and handoff

Tested revision `6177bbd`. See [the evidence](../evidence/DCC_09/README.md). The outside holds 6 MB against about 30 MB today; the 81 MB named above included the nave. The file is 960 KB and the near version 229,000 triangles, both above the budgets set before modelling. Some carving is plain until there are close photographs. The game does not use the model: DCC_27 puts it in the square once Rodrigo agrees. Frame time was not measured and no phone was used.
