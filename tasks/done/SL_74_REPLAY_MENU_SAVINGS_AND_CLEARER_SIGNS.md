# SL_74 — Replay menu, savings and clearer signs

Milestone: B1
Depends on: SL_73
Priority: required
Owner: claude
Writes: src, tests, tasks/evidence
Blocked by: none

## Outcome

Four requests of the owner of 2026-12-31. A menu starts any finished mission again. The screen shows how much money the character has. During the chase of mission 2 a discreet text says how the pickpocket is stopped. The signs of a place («Café · 62 m») stay high on the screen and are more transparent.

## Acceptance

- [x] The key of the weather menu also shows the finished missions, and one click starts the chosen one again. The pause menu has the same list, so a phone has it too. After a replay the player goes on with the mission that waits, not with the finished ones.
- [x] A corner shows the savings in soles. They come from the finished missions, so an old save has them too. The cards of the missions that pay say how much. A replay pays nothing.
- [x] In the chase of mission 2 a text at one side says how to stop the pickpocket. It leaves the middle free and goes away after 20 seconds.
- [x] The signs stay in the upper part of the screen, half transparent, clear of the cards, the map and the prompt.
- [x] All of it is checked on a computer and at the size of a phone, in Spanish and English. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

The list of missions is beside the weather buttons (key ` ), also with the debug menu of the development server, and in the pause menu. A click loads the page again with `replay`. `savings.ts` holds the amounts: M01 S/ 50 and S/ 20 more for a clean job, M03 S/ 300, M04 S/ 200. The money of M01 shows when the administrator pays.

Checks: `test:changed` 225 pass, 0 fail, 1 skipped; smoke 3 pass. `tasks/evidence/SL_74/look.mjs` passes on a computer and at 750×326, in Spanish and English: the text of the chase goes after 20 s and nothing overlaps. `dev.mjs` checks the debug menu. Robots with a mouse: M01 from nothing (S/ 0, then S/ 50 when paid), M01 again with three missions finished (goes on with mission 4, S/ 370), M02 to the end. The robot of M01 by touch missed a shot in three tries out of three, so a whole replay of M01 by touch is not covered. The full suite has not run since SL_66.
