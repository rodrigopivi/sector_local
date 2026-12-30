# SL_53 — Floor the pickpocket

Milestone: B1
Depends on: SL_52
Priority: required
Owner: claude
Writes: src/cities/arequipa/takedown.ts, src/cities/arequipa/pursuit.ts, src/cities/arequipa/runner.ts, src/cities/arequipa/ring, src/cities/arequipa/opening.ts, src/cities/arequipa/invitation.ts, tests, tasks/evidence/SL_20, tasks/evidence/SL_29, tasks/evidence/SL_30, tasks/evidence/SL_53, tasks/evidence/ENG_10
Blocked by: none

## Outcome

The owner asks that after catching the pickpocket a button hits him and makes him fall, which stops him. Once the bag is back, the player is invited to the fight circle and gets the address: a café on Pasaje de la Catedral. There they are told the rules and enter the ring, not from the plaza.

## Acceptance

- [x] The last catch holds him for a moment. A punch floors him, seen and heard. Whoever waits too long loses hold of him, and he can be caught again.
- [x] The tourist gives the invitation and the address. The map and the mark lead to the café.
- [x] Somebody in the café tells the rules and lets the player into the ring. Nothing of the ring opens in the plaza. Leaving, losing and winning come back to the café, and mission 4 follows.
- [x] A save that waits for mission 3 leads to the café too.
- [x] Played with keys and by touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pictures and robots are in [`tasks/evidence/SL_53`](../evidence/SL_53).

- Changed tests: 869 pass, 0 fail, 2 skipped. Smoke 3/3. The full suite has not run for this card.
- Played with keys on Normal and by touch on Easy. Without the blow he breaks free after 3.6 s and can be caught again.
- Walked from the plaza to the café, and by touch from the passage. Leaving the ring returns to the bar. M04 waits after a win.
- Not checked: a real phone.
