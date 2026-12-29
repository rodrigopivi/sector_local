# UI_04 — Show a small round map

Milestone: A3
Depends on: UI_03
Priority: required
Owner: unassigned
Writes: src/cities/arequipa/minimap.ts, src/cities/arequipa/minimap.css, src/cities/arequipa/minimap.json, src/cities/arequipa/minimap.png, src/cities/arequipa/waypoint.ts, src/cities/arequipa/start.ts, tools/minimap.mjs, tests/ui_04.test.mjs, tasks/evidence/UI_04
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo asked for a small circular minimap. A new player can see where they are, which way they look and where the mission is. The picture is made from the floor and the walls of the game, so it agrees with where one can walk.

## Acceptance

- [ ] While walking or riding, a small round map shows the streets, buildings and gardens around the player, with north at the top and an arrow for the direction of the view.
- [ ] The place of the current mission is a dot. When it is off the map, the dot stays on the rim in its direction.
- [ ] It covers no button, card or control on a computer or on a phone held sideways, and hides behind the scope and in conversations.
- [ ] It costs no measurable frame time. If the picture does not load, the game goes on without it.
- [ ] Checked in the game on both renderers. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pending.
