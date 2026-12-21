# GEN_01 • Pilot contract handoff

The [contract](../../../content/schema/README.md) fixes the GEN_03 compiler input and GEN_04 resolver vocabulary. The [generator](../../../content/schema/define.mjs) emits JSON Schema and readonly types together. The two complete fixture packs use disjoint declaration IDs. Mercaderes preserves the planning example's records verbatim and adds its explicit catalog. Delta uses different bilingual lines, resource keys, transforms, zero seed, immediate camera cut, gesture and empty basket. Positions are illustrative until GEN_02 clearance review.

## Verification

From the repository root run:

```sh
node --test tests/gen_01.test.mjs
npm run typecheck
python3 tasks/evidence/GEN_01/schema_check.py
node tasks/generative/probe.mjs
python3 tasks/check.py
```

- 43/43 focused cases passed. Both fixtures typechecked as literal readonly Pack values in memory. Reversing record order preserved resolution. Changing generated output breaks the regeneration check.
- The independent Python audit used the already installed jsonschema 4.25.1, outside the game dependency graph. Both packs passed Draft 2020-12. All 20 structural mutations failed at their expected paths. The 19 semantic and capability cases passed structural checks and were rejected by the Node fixture oracle.
- TypeScript project check passed. The planning probe matched 54 parcels, eight meshes, 54 lights and 29,364,576 bytes, with a different mesh after the seed change. No game entry point, asset, renderer, runtime validator or production save changed. No browser timings or visual approval claimed.

## Remaining enforcement

GEN_03 must parse raw documents with duplicate-key detection, enforce budgets before expansion, check canonical paths and registry availability, validate all referenced content and capabilities, emit stable diagnostics and publish atomically. Pass the same fixture corpus through the actual compiler. GEN_04 supplies fixed seed vectors, transform tests, ownership resolution and compatible defaults. GEN_05 owns staged loading and release. GEN_12 binds confirmed positions after review of Iris's independent [GEN_02 measurements](iris.md). No fixture is enabled at startup.
