# CORE_28 — Free a stuck movement control

Milestone: A3
Depends on: CORE_27
Priority: optional
Owner: iris
Writes: src/walk.ts, src/tour.ts, src/heldPointer.ts, tests/core_28.test.mjs, tasks/evidence/CORE_28
Blocked by: none

## Outcome

On 2026-12-22 the on-screen movement control stopped answering at the end of the owner's iPhone session. In `src/walk.ts` the control remembers its finger until the browser reports that capture was lost, and ignores every other finger meanwhile. If that report never comes, no touch can move the player. This is a likely cause, not a proven one.

## Acceptance

- [x] The fault is reproduced on purpose before the fix.
- [x] A new touch on the control always works, also after a system gesture, a call, sleep or a turn of the device.
- [x] Two fingers still move and look at once, and a lost finger never leaves the player walking.
- [x] The owner confirms it on the phone.

## Evidence and handoff

2026-12-22 • 7088d94, integrated at 5399b25. [Evidence](../evidence/CORE_28/README.md). The newest finger always leads, for moving, looking and the round buttons. Three faults reproduced before the fix and none after it. The owner tried to break the control on an iPhone 14 and could not. Which fault they first met is not known.
