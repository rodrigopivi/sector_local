# QA_21 — Bicycle acceptance

Milestone: A3
Depends on: CORE_13, ANIM_10, VEH_02, VEH_03, VEH_04
Priority: required
Owner: unassigned
Writes: tasks/evidence/QA_21
Blocked by: none

## Outcome

Ride three scripted routes on both renderers:
- around the main plaza;
- down Calle San Francisco;
- into the San Francisco garden.

Record speed traces against the VEH_01 targets, frame and draw numbers, and stills at speed, in a lean and at mount.

## Acceptance

- [ ] The three routes pass on both renderers, and the results are recorded.
- [ ] A device check is requested and its result recorded.

## Evidence and handoff

Pending

Iris rode all three routes on both renderers on 2026-12-19 (branch `agent/qa_21-iris`, `tasks/evidence/QA_21` there). They passed at the VEH_01 speeds, and were rerun after VEH_03 raised them (branch pushed). The card is paused for VEH_04 (visible steering, quick reverse). The device check is requested from the owner.
