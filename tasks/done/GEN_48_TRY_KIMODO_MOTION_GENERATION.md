# GEN_48 — Try Kimodo motion generation

Milestone: A3
Depends on: GEN_40, GEN_41
Priority: optional
Owner: iris
Writes: tools/generative/kimodo, tasks/evidence/GEN_48
Blocked by: none

## Outcome

Generate the GEN_40 brief with NVIDIA Kimodo SOMA-RP v1.2, offline, and compare it with the hand-keyed and CMU clips. Add a relaxed walk, because stiff walking arms are the owner's main complaint. A documented hold is a valid result.

The owner asked for this trial on 2026-12-21, accepted the NVIDIA Open Model License and received Llama 3 access from Meta. [GEN_40](../evidence/GEN_40/README.md) holds the rights review.

## Acceptance

- [x] Pin code, weights, encoder and licences by revision and hash. Record prompts, seeds, hardware, wall time and memory. Keep the environment outside the repository.
- [x] Import wave, turn, sit and walk through the GEN_41 compiler onto the same resident. Report foot slip, floor contact, joint limits and cleanup next to the GEN_40 rows.
- [x] Show matched views and motion to the owner. Publish no generated clip until the owner approves its rights and look. Keep prompts, weights and inference out of game packs.

## Evidence and handoff

2026-12-21 • 24fa944, integrated at a156a92. [Evidence](../evidence/GEN_48/README.md). Kimodo runs on the owner's Mac. The owner viewed the comparison and approved the generated walk and sit, with the hand-keyed wave kept. The hand-keyed turn also stays, because the owner named no change. The owner decided that credits for Kimodo and Llama 3 belong in the repository README only, since the models run offline and are not exposed. No generated clip was added by this card. npm test was not run because no game file changed.
