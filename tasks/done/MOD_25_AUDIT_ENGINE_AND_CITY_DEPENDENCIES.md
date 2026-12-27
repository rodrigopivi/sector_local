# MOD_25 — Audit engine and city dependencies

Milestone: A3
Depends on: MOD_24
Priority: optional
Owner: codex
Writes: tasks/evidence/MOD_25
Blocked by: none

## Outcome

Trace the current application and private libraries against WORLD_CITIES_ENGINE.md. Audit only. Preserve gameplay, content, tests and production tooling.

## Acceptance

- [x] Supply a reproducible dependency inventory and diagram, distinguishing runtime, type, data and dynamic links.
- [x] Classify engine, city, game and instance responsibilities, quantify evidence for reuse and identify concrete obstacles to extraction.
- [x] Show the changes needed for another city and another game, what should stay together, and prioritized follow-up cards with checks.

## Evidence and handoff

2026-12-27 • Merged 0b3f49e2. [Audit and migration plan](../evidence/MOD_25/README.md) covers 266 files and 1,169 links. Regenerated identical tables on main. Package boundaries and 20 focused checks passed. No runtime changes.
