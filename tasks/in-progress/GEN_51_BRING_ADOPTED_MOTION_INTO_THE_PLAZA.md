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

- [ ] No seat ever has two holders, in a long seeded run with the crowd. With nobody new present, the crowd behaves exactly as before.
- [ ] Routes between plaza places stay clear of every obstacle and avoid steep flights. A blocked route is replanned or given up, and the resident never leaves valid ground.
- [ ] The player, the crowd and the resident do not pass through each other, and nobody is trapped.
- [ ] The motion loads after the city is ready. If it fails to load, the city is as before. Evacuation and teardown release the seat and leave nothing behind.
- [ ] Frame times on both renderers and tiers stay within 10% of before. Views in the game go to the owner for a critique.

## Evidence and handoff

Pending. Record date, revision, commands, results and limits in `tasks/evidence/GEN_51/README.md`. Phones wait for CORE_25.
