# ART_33 — Relax resident hands

Milestone: A3
Depends on: ART_14, ART_17, GEN_39
Priority: optional
Owner: iris
Writes: tools/residents/relax_hands.py, src/residents/residents.bin, src/residents/README.md, tests/art_33.test.mjs, tasks/evidence/ART_33
Blocked by: none

## Outcome

Residents keep the splayed fingers of the MakeHuman rest pose, which the owner found robotic in the [GEN_38 critique](../evidence/GEN_38/README.md#visual-critique). Give every resident naturally curled hands in the shipped body data. Keep the 14-bone rig, runtime code and file size.

Arm swing belongs to GEN_41 and GEN_42. Seated hand contact belongs to GEN_44.

## Acceptance

- [ ] Curl the fingers with the original CC0 finger weights. Change only finger vertices, on adults across the shape range and on both children. Every other section and vertex stays byte-identical, including joints and garment fit.
- [ ] Check that fingers do not cross the palm or each other, that bone and segment lengths are kept, and that the build repeats with the same hash. Refuse a second application.
- [ ] Show matched before and after views while walking and seated for a man, a woman and a child. Run npm test. Record a human critique.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/ART_33/README.md`.
