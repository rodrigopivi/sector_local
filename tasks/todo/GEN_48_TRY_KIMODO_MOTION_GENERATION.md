# GEN_48 — Try Kimodo motion generation

Milestone: A3
Depends on: GEN_40, GEN_41
Priority: optional
Owner: unassigned
Writes: tools/generative/kimodo, tasks/evidence/GEN_48
Blocked by: Meta must grant the owner's Hugging Face account access to Llama 3 8B Instruct.

## Outcome

Generate the GEN_40 brief with NVIDIA Kimodo SOMA-RP v1.2, offline, and compare it with the hand-keyed and CMU clips. Add a relaxed walk, because stiff walking arms are the owner's main complaint. A documented hold is a valid result.

The owner asked for this trial on 2026-12-21, accepted the NVIDIA Open Model License and requested Llama 3 access. [GEN_40](../evidence/GEN_40/README.md) holds the rights review.

## Acceptance

- [ ] Pin code, weights, encoder and licences by revision and hash. Record prompts, seeds, hardware, wall time and memory. Keep the environment outside the repository.
- [ ] Import wave, turn, sit and walk through the GEN_41 compiler onto the same resident. Report foot slip, floor contact, joint limits and cleanup next to the GEN_40 rows.
- [ ] Show matched views and motion to the owner. Publish no generated clip until the owner approves its rights and look. Keep prompts, weights and inference out of game packs.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_48/README.md`.
