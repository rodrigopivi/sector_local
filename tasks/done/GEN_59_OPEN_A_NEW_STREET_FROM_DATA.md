# GEN_59 — Open a new street from data

Milestone: A3
Depends on: GEN_58, ENV_86
Priority: optional
Owner: claude
Writes: content/streets, packages/world-builder, src/dataStreets, src/bolivar/layout.ts, src/bolivar/build.ts, src/barriers.ts, src/blocks.ts, src/chili/far.ts, src/debug, src/fixtureLight.ts, src/mercaderes/route.ts, src/pedestrians.ts, src/plaza.ts, src/rain.ts, src/traversal.ts, tests, tasks/evidence/GEN_59
Blocked by: none

## Outcome

Rodrigo liked the street of GEN_57. This is the second test: does world-builder save work on a street that does not exist yet? Describe Calle Sucre from Bolognesi to Palacio Viejo in one pack, and connect it once to houses, paving, collisions, rain, lamps, people and rails. Then add Palacio Viejo and Cruz Verde, which close a loop, with data only. If the second step needs code, say which. The older streets stay as they are. GEN_55 decides about them afterwards.

Lines come from the OpenStreetMap extract in `references/expansion` (ODbL 1.0). Houses, kerbs, sidewalk widths and heights are invented and marked as guesses.

## Acceptance

- [x] Sucre opens from its data. The loop then needs no change of code, or the exceptions are listed.
- [x] The loop is walked and ridden both ways, the walls have no gap, and rails close the streets that go on.
- [x] People walk there, rain falls and lamps light the ground at night, on WebGPU and WebGL 2.
- [x] One changed line changes one house. A mistake in the data names its file and place.
- [x] Lines of data and code, start-up time and memory are compared with an earlier street.
- [x] Run the [checks for one card](../../AGENTS.md#tests). The full suite closes the batch GEN_57 to GEN_59.

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/GEN_59/README.md) • ffab908a • Three streets are open from data. The second and third needed no code of their own, only two general repairs of the package and its connection. Another district, slopes and single windows still need code. Next consumer: GEN_55.
