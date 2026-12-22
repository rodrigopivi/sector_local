# GEN_49 — Adopt the generated walk and sit

Milestone: A3
Depends on: GEN_41, GEN_48
Priority: optional
Owner: iris
Writes: tools/generative/clips, tools/generative/kimodo, content/fixtures/gen41, tests/gen_41.test.mjs, README.md, tasks/evidence/GEN_49
Blocked by: none

## Outcome

Replace the walk and sit in the GEN_41 clip library with the Kimodo takes the owner approved on 2026-12-21. Keep the hand-keyed wave and turn. The game still does not play clips. GEN_42 connects them.

The owner decided that credits for Kimodo and Meta Llama 3 go in the repository README only, because the models run offline and are not exposed.

## Acceptance

- [x] Count a contact only while the sole stands still, so that a low swing is not listed. Show which contacts change in the approved clips.
- [x] Commit the cleaned walk and sit as pose sources with provenance. The library builds twice to the same bytes and meets the GEN_41 tolerances, unchanged, on three bodies.
- [x] Credit the sources in README.md. Keep prompts, weights and inference out of game packs.

## Evidence and handoff

2026-12-21 • 7b36a28, integrated at 7f0ba2f. [Evidence](../evidence/GEN_49/README.md). The library holds the generated walk and sit with the hand-keyed wave, bow and turn, in 12,528 bytes within the unchanged GEN_41 tolerances. The owner approved the merge. The walk's soles sink up to 3.4 mm on the short body. npm test was not run because no game file changed. GEN_42 consumes the library.
