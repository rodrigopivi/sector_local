# ART_33 — Relax resident hands

Milestone: A3
Depends on: ART_14, ART_17, GEN_39
Priority: optional
Owner: iris
Writes: src/pedestrians.ts, tools/residents/relax_hands.py, src/residents/residents.bin, src/residents/README.md, tests/art_33.test.mjs, tests/gen_07.test.mjs, tasks/evidence/ART_33
Blocked by: none

## Outcome

Residents keep the splayed fingers of the MakeHuman rest pose, which the owner found robotic in the [GEN_38 critique](../evidence/GEN_38/README.md#visual-critique). Give every resident naturally curled hands in the shipped body data. Keep the 14-bone rig and file size. After seeing the first version the owner asked that seated hands rest on the legs instead of floating, so this card also corrects the existing seated arm pose.

Arm swing belongs to GEN_41 and GEN_42. Seat anchors, approach and graded ground stay with GEN_44, which should preserve this hand contact.

## Acceptance

- [x] Curl the fingers with the original CC0 finger weights. Change only finger vertices, on adults across the shape range and on both children. Every other section and vertex stays byte-identical, including joints and garment fit.
- [x] Check that fingers do not cross the palm or each other, that bone and segment lengths are kept, and that the build repeats with the same hash. Refuse a second application.
- [x] Rest seated hands on the thighs for every shipped resident, clothes included, without sinking in or hovering. Keep dining, praying and walking arms, and keep the pose continuous while sitting down.
- [x] Show matched before and after views while walking and seated for a man, a woman and a child. Run npm test. Record a human critique.

## Evidence and handoff

2026-12-21 • f94a4ad and 5a57108, integrated at 3044b69. [Evidence](../evidence/ART_33/README.md). Every resident has curled fingers, and seated hands rest on the legs: across 42 residents the gap is 1.7 mm at the median and between -1.8 and 8.2 mm. The owner critiqued the first version, asked for the resting hands, and approved the merge after they were presented. There was no independent review and no device test. Full npm test: 715 of 719 pass, 2 skipped; the 2 failures are riding frame-interval limits that also fail on 241130e. GEN_41 and GEN_42 own the arm swing. GEN_44 should keep the lap contact.
