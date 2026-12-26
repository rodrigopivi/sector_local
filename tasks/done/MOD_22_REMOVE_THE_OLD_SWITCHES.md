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

- [x] The ordinary game is the same: geometry, collision, routes and people.
- [x] Keep what the ordinary game or a kept study (`?camera=lab`, the head and body tools, the test with two cities) uses.
- [x] A test that only guards a closed street goes with it. A test that also guards the ordinary game stays and loses that part.
- [x] Old links with a removed switch start the ordinary game.
- [x] Run while no other card changes `src`. Run npm test.

## Evidence and handoff

25 December 2026, tested at `8ace0975`: npm test 1382 pass, 7 skipped, 0 failed. [Evidence](../evidence/MOD_22/README.md). The study `?pilot`, `&night` and 18 switches are gone, about 6,400 lines less. Collision, ground, routes, people and shapes give the same sums, 198 pictures of the tour and the light are equal. Old links open the ordinary game. `6ef252f` is the last commit with the study. Phones and loading time were not measured.
