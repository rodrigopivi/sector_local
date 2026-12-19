# QA_21 — Bicycle acceptance

Milestone: A3
Depends on: CORE_13, ANIM_10, VEH_02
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

Iris started this on 2026-12-19 (branch `agent/qa_21-iris`: route planner, autopilot rides) and found the lamp-parked bicycles cannot be ridden away. It is paused for VEH_02, and Iris resumes it afterwards.
