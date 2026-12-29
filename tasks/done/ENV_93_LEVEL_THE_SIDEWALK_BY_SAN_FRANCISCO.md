# ENV_93 — Level the sidewalk by San Francisco

Milestone: A3
Depends on: ENV_89
Priority: optional
Owner: claude
Writes: src/elevations.ts, src/terraces.ts, src/sanFrancisco/contracts.ts, src/sanFrancisco/route.ts, tests/elevations.test.mjs, tests/geo_05.test.mjs, tests/env_93.test.mjs, content/fixtures/gen44/seats.json, tasks/evidence/QA_31/sequences.json, tasks/evidence/ENV_93
Blocked by: none

## Outcome

Rodrigo's two screenshots of 29 December 2026 show a slab of sidewalk that stands out into Calle Zela before the church of San Francisco and the Third Order. It is a ramp from the time when the street ended there: 4.4 m deep, up to 44 cm high, from X 70 to 93. The street now goes on, so the sidewalk should be like the rest of it, 1.6 m wide with a normal kerb.

## Acceptance

- [x] The sidewalk keeps one width and height along the north side of Zela, without a slab in the road, a gap or a step. Drawing and walking height agree.
- [x] The church steps, the doors and the walls beside it meet the lower sidewalk without a hole.
- [x] Compare the same views before and after, and run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

The ramp is removed from the drawing and the walking height. The ordinary sidewalk below it shows again, and the crossing and all church steps are free. Same views before and after are in [the evidence](../evidence/ENV_93/README.md).

`test:changed` had 962 passes and 4 failures, all in the sitting test of GEN_44, whose imaginary seat stood on the ramp. The seat moved to another slope and that file passes, 15 of 15. The smoke test passes. The full suite is owed before the next push.
