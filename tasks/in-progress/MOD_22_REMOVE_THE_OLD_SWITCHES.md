# MOD_22 — Remove the old study and the switches that close streets

Milestone: A3
Depends on: MOD_07, MOD_21
Priority: optional
Owner: mason
Writes: src, tests, tools/generative, tools/engine/profile/build.mjs, tools/cathedralLoop.mjs, content/pilot, content/fixtures, content/cities/arequipa/manifest.json, public/pilot, README.md, tasks/evidence/ENG_10/mounts.mjs, tasks/evidence/GEN_43/walks.mjs, tasks/evidence/GEN_44/scene.mjs, tasks/evidence/MOD_22
Blocked by: none

## Outcome

`?pilot` and `&night` start the first study of a mission. Eighteen switches such as `?bolivar=off` close streets that belong to the ordinary game, so nearly every place is built in two ways. Rodrigo agreed on 24 December 2026 to remove both once MOD_07 is done.

## Acceptance

- [ ] The ordinary game is the same: geometry, collision, routes and people.
- [ ] Keep what the ordinary game or a kept study (`?camera=lab`, the head and body tools, the test with two cities) uses.
- [ ] A test that only guards a closed street goes with it. A test that also guards the ordinary game stays and loses that part.
- [ ] Old links with a removed switch start the ordinary game.
- [ ] Run while no other card changes `src`. Run npm test.

## Evidence and handoff

Pending.
