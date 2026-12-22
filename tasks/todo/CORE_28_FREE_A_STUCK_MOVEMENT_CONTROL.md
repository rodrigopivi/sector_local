# CORE_28 — Free a stuck movement control

Milestone: A3
Depends on: CORE_27
Priority: optional
Owner: unassigned
Writes: src/walk.ts, src/tour.ts, src/heldPointer.ts, tests/core_28.test.mjs, tasks/evidence/CORE_28
Blocked by: finished on codex/core_28-iris at 55a61f2, awaits the owner's phone test together with CORE_29

## Outcome

On 2026-12-22 the on-screen movement control stopped answering at the end of the owner's iPhone session. In `src/walk.ts` the control remembers its finger until the browser reports that capture was lost, and ignores every other finger meanwhile. If that report never comes, no touch can move the player. This is a likely cause, not a proven one.

## Acceptance

- [ ] The fault is reproduced on purpose before the fix.
- [ ] A new touch on the control always works, also after a system gesture, a call, sleep or a turn of the device.
- [ ] Two fingers still move and look at once, and a lost finger never leaves the player walking.
- [ ] The owner confirms it on the phone.

## Evidence and handoff

Pending.
