# QA_38 — Check intermittent WebGL bicycle braking timeout

Milestone: A3
Depends on: CORE_13
Priority: optional
Owner: unassigned
Writes: tests/riding.integration.test.mjs, tasks/evidence/QA_38
Blocked by: none

## Outcome

During MOD_26 integration at 0aeab0ed, the full suite timed out at tests/riding.integration.test.mjs line 141 waiting for speed below 0.05 after braking with S on WebGL 2. The same ride passed on its own. Both smoke renderers passed.

## Acceptance

- [ ] Capture input state, simulated time, speed and frame progress on failure. Separate slow frames from a missed key or broken brakes.
- [ ] Retain the stop and dismount assertions on both renderers. Verify the check still detects a bicycle that never stops.

## Evidence and handoff

Pending
