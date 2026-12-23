# GEO_11 — Raise the generated houses

Milestone: A3
Depends on: GEO_08
Priority: optional
Owner: iris
Writes: src/northPilot, src/crossStreets/build.ts, tools/geo/pilot, tests/geo_08.test.mjs, tasks/evidence/GEO_11
Blocked by: none

## Outcome

Give the opt-in northern pilot more two-storey houses on Ugarte and Zela, which looked flatter than today in [GEO_08](../evidence/GEO_08/README.md). Rodrigo asked for this on 22 December 2026 when he approved the pilot. Keep the default city, the streets and the approved houses on Moral and Santa Catalina unchanged.

## Acceptance

- [x] Show matched views before and after on Ugarte and Zela, on both renderers, and compare the skyline with today's houses.
- [x] Keep seeds, collision and rollback exact. Confirm Moral and Santa Catalina are unchanged and record the added cost.

## Evidence and handoff

22 December 2026, commit 82d080f. [Report](../evidence/GEO_11/README.md). One lot on each street now has two storeys. Moral and Santa Catalina are unchanged. No physical phone. Next is GEO_09.
