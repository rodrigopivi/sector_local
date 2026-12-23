# GEO_09 — Stream geographic sectors

Milestone: A3
Depends on: GEO_08, CORE_05
Priority: optional
Owner: iris
Writes: tools/geo/stream, tests/geo_09.test.mjs, tasks/evidence/GEO_09, src/sectors.ts, src/cities/arequipa/start.ts
Blocked by: none

## Outcome

Stream geographic sectors for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

Rodrigo approved the [GEO_08](../evidence/GEO_08/README.md) pilot on 22 December 2026. The approval covers continuing the work. The authored city stays the default.

## Acceptance

- [ ] Extend CORE_05 with stable sector IDs, shared edges, predictive loading and bounded eviction. Keep collision ready ahead of the player.
- [ ] Measure cold and warm traversal, fast bicycle reversals, rain, teleport, failed loads and repeated teardown on both renderers and landscape phones.
- [ ] Compare worst frames, p95, peak memory, requests and visible transitions against control. Verify fallback and recovery without losing entity state.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_09/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
