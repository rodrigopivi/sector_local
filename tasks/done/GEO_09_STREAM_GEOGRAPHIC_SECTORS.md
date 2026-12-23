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

- [x] Extend CORE_05 with stable sector IDs, shared edges, predictive loading and bounded eviction. Keep collision ready ahead of the player.
- [x] Measure cold and warm traversal, fast bicycle reversals, rain, teleport, failed loads and repeated teardown on both renderers and landscape phones. *Done with phone settings on a laptop. The physical phone moves to CORE_25.*
- [x] Compare worst frames, p95, peak memory, requests and visible transitions against control. Verify fallback and recovery without losing entity state. *A lost graphics context was not tested.*

## Evidence and handoff

22 December 2026, commit 0f0c195. [Report](../evidence/GEO_09/README.md). Streets release their graphics memory with `?sectors`: about 43 MB at rest instead of 63, with the same frame times. The ordinary game does not load it.

Accepted with limits. The first-lap peak is unchanged at 62 to 64 MB. No physical phone was used, the final WebGL 2 build was not timed again on its own, and recovery from a lost graphics context was not tested.
