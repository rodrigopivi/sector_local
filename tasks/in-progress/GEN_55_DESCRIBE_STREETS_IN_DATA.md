# GEN_55 — Describe streets and the map in data files

Milestone: A3
Depends on: GEN_60
Priority: optional
Owner: claude
Writes: content/streets, src/dataStreets, src/blocks.ts, src/fixtureLight.ts, src/debug, src/barriers.ts, src/traversal.ts, src/plaza.ts, src/rain.ts, src/pedestrians.ts, src/mercaderes, src/rails.ts, src/jerusalen/build.ts, src/moran/build.ts, src/grau/build.ts, src/chili/build.ts, tests, tasks/evidence/GEN_55
Blocked by: none

## Outcome

Let data streets open anywhere in the city. GEN_59 and GEN_60 opened Sucre, Palacio Viejo and Cruz Verde with `world-builder`, and showed what is still tied to that one district: one pack is imported by name, a street joins by itself only to the streets of `src/bolivar`, and the rule for drawing and the map of lamp light are set by hand. Make these follow from the data, so that a new district needs a folder in `content/streets` and no code.

Rewritten on 26 December 2026, when Rodrigo adopted `world-builder`. The older plan, to move the Bolívar grid into data, is dropped. [Legacy streets](../../AGENTS.md#streets-and-houses) stay as they are.

## Acceptance

- [ ] Several packs load together. An ID used twice is refused with both files named.
- [ ] A data street joins a street of any older part, also by the plaza and Jerusalén. The older rail goes by itself, without a gap or a step.
- [ ] Where a street can be seen from, the lamp light and the places of the debug menu follow from the records. Views from outside show no missing piece.
- [ ] Open one short street in another part of the city with data only. Walk and cycle it both ways, in rain and at night.
- [ ] Older streets are identical to today, apart from the rail that opens. Bytes, memory and start time are recorded.
- [ ] Update the [guide](../../content/streets/README.md) and run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pending.
