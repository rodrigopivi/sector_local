# SL_57 — Survive the ambush

Milestone: B1
Depends on: SL_56
Priority: required
Owner: claude
Writes: src/cities/arequipa, src/walk.ts, src/lighting.ts, tests, tasks/evidence/SL_57, content/scenarios/arequipa.json, content/cities/arequipa/profiles/campaign.json, GAME_DESIGN_PLAN.md
Blocked by: none

## Outcome

Mission 5, «Territorio ajeno». At night two vans of a cartel close a street of the centre around the player, who floors the first attacker, takes their pistol and survives a shootout from cover.

The owner approved the plan on 2026-12-30, with moderate violence: people fall when hit, without gore. Shots show smoke, small sparks and sound. Nothing flashes.

## Acceptance

- [x] After mission 4 the marker leads to the courier. The offer says why, what to do and the reward.
- [x] Attackers take cover, come round and shoot. Walls, vans and cars stop shots both ways. Difficulty changes how hard it is.
- [x] A loss shows the full screen of SL_54 and begins from nothing. A win gives the pistol and a clue to mission 6, and leaves no marker.
- [x] Played to a win and a loss with keys, and by simulated touch. No bright flash anywhere. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- `tasks/evidence/SL_57/play.mjs` plays it in a real browser. Won on Normal with keys and again with mouse clicks, and on Easy by simulated touch. Lost by wounds, by running away and by not answering the first attacker. The robot moves the player to the start of each part and turns the sight itself; it stays in the open and does not use cover.
- Cover and difficulty come from simulated players in `tests/sl_57.test.mjs`: who stands and waits always loses, and who is slow in the open on Hard mostly loses.
- Mission 4 was played whole, and its end leads to the marker of mission 5: `tasks/evidence/SL_40/play.mjs`.
- Full suite 1527 pass, 0 fail, 7 skipped. Smoke 3 of 3.
- Not checked: a real phone, Hard in the browser, how it sounds, and whether the difficulty feels right to a person. People of the city may still walk through the street during the fight.
- Mission 6 is not built. The final card says that there are no more missions for now.
