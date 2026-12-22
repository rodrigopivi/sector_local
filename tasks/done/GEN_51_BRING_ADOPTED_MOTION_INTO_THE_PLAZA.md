# GEN_51 — Bring adopted motion into the plaza

Milestone: A3
Depends on: QA_31, GEN_44, SZ_01
Priority: optional
Owner: iris
Writes: src/pedestrians.ts, src/residents/visitor.ts, src/residents/navigation.ts, src/residents/places.ts, src/cities/arequipa/visitor.ts, src/cities/arequipa/start.ts, tests/gen_51.test.mjs, tests/gen_42.test.mjs, tests/gen_44.test.mjs, tasks/evidence/GEN_51
Blocked by: none

## Outcome

One resident lives in the plaza with the motion the owner adopted in QA_31. They stroll, greet the player, find a free bench, sit, rise and walk on. Three shared services make that safe, and later residents can use them.

1. **One seat record.** The crowd and the new resident reserve seats in the same place.
2. **Everyone goes round everyone.** The player cannot walk through the resident, the crowd avoids them, and they yield to both.
3. **Route-finding.** Paths come from the city's own collision and ground data, not from a fixed list.

Bow, turn, steep flights and foot contact for the whole crowd stay out, as QA_31 decided. The opening campaign and the shop encounter run without this resident for now.

## Acceptance

- [x] No seat ever has two holders, in a long seeded run with the crowd. With nobody new present, the crowd behaves exactly as before.
- [x] Routes between plaza places stay clear of every obstacle and avoid steep flights. A blocked route is replanned or given up, and the resident never leaves valid ground.
- [x] The player, the crowd and the resident do not pass through each other, and nobody is trapped.
- [x] The motion loads after the city is ready. If it fails to load, the city is as before. Evacuation and teardown release the seat and leave nothing behind.
- [x] Frame times on both renderers and tiers stay within 10% of before. Views in the game go to the owner for a critique.

## Evidence and handoff

2026-12-22 • d86b8de, integrated at a4eaceb. [Evidence](../evidence/GEN_51/README.md). One resident strolls, greets the player, sits on free benches and walks on. With nobody new, the crowd is identical to before in 8,640 compared frames. No frame was missed on either renderer or tier, measured headless on a laptop while walking. The build passes, with 785 other tests passing, 2 skipped, and 57 browser tests passing. The owner approved the views and the change to two older guards. Sitting and greeting were not timed, and phones wait for CORE_25.
