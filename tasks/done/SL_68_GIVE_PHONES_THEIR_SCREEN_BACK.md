# SL_68 — Give phones their screen back

Milestone: B1
Depends on: SL_67
Priority: required
Owner: claude
Writes: src, tests, tasks/evidence
Blocked by: none

## Outcome

On the owner's iPhone 14 the card of a mission covers most of the screen. The plaza has to stay in view.

## Acceptance

- [x] On a phone the offer of every mission takes less than half of the height. The rules open with one tap and close again.
- [x] While a mission runs, its card is a slim bar that covers neither the player nor the buttons.
- [x] Nothing changes with a mouse. Checked in pictures at the size of an iPhone 14, all missions. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

At 750 × 326 the offers of missions 1, 2, 4, 5 and 6 take 121 to 137 points of the height, and the bar of a running mission 51 to 61. No card covers a button (`tasks/evidence/SL_68/phone.mjs`). The sign of a place stays below the bar.

By touch the way back to the tour moved into the pause. Changed tests: 197 pass, 0 fail. The bicycle tests and the smoke tests pass. A robot won missions 1, 5 and 6 by touch. The new layout is limited to touch screens; no pictures were taken with a mouse.

On the owner's iPhone 14 (Safari 27.2), before this change and through a temporary link, loading took 76 s the first time and 22 s the second. That is work for another card.
