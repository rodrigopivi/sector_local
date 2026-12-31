# SL_75 — Toño warns the player, mission 5 speaks, and the cult meets in El Inframundo

Milestone: B1
Depends on: SL_74
Priority: required
Owner: claude
Writes: src, assets/voices, content/scenarios, tests, tasks
Blocked by: none

## Outcome

Requests of the owner of 2026-12-31. At the end of mission 4 Toño explains what the parcels were and warns about the cartels, in text and in voice. The word "marihuana" is not used. Mission 5 has voices. The story of the cult no longer happens in the Cathedral. It happens in El Inframundo, a fictional nightclub in the basement of an old house on Calle Santa Catalina, across from Pasaje de la Catedral, about five houses past the fight of mission 5.

## Acceptance

- [x] Toño says that he is a policeman, that the player delivers for a group that sells weed, that cartels control the centre, and that they now look for the player. The player answers that they did not know. All of it is heard and read.
- [x] The cartel leader, his people and the player are heard in mission 5. Nothing is cut short, and a pause holds it.
- [x] No built mission and no plan of a later mission places the cult inside the Cathedral.
- [x] Missions 4 and 5 are played to the end on a computer, and the cards fit on a phone. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Toño has five lines with the player's answer in the middle. The character of the player has a voice in missions 4 and 5. The product table, the scenario, the engine plan and the open cards place the cult in El Inframundo. M25 stays on the outer steps of the Cathedral, with the protest. The club is only named: its door in the street is not built, and which house holds it is still to be chosen.

Checks: `test:changed` 0 fail; smoke 3 pass. M04 was played to the end by touch and every line was heard whole. M05 was won with a mouse and by touch, and by touch nobody was cut short. `done.mjs` checks the last card of M04 at 750×326 in Spanish and English. The words were checked by transcription, not by ear. The full suite has not run since SL_66.
