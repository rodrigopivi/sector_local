# SL_51 — Rain on the chase, and a hidden weather menu

Milestone: B1
Depends on: SL_50
Priority: required
Owner: claude
Writes: GAME_DESIGN_PLAN.md, src/lighting.ts, src/style.css, src/debug/index.ts, src/debug/README.md, src/cities/arequipa/opening.ts, src/cities/arequipa/takedown.ts, content/cities/arequipa/profiles/campaign.json, content/scenarios/arequipa.json, tests/sl_51.test.mjs, tests/sl_18.test.mjs, tests/plaza.test.mjs, tools, tasks/evidence/SL_51
Blocked by: none

## Outcome

The owner asks that it starts to rain in the mission of the pickpocket, and that the menu of the weather is hidden and appears only with a special key, such as the backtick.

## Acceptance

- [x] When the player helps the tourist, the sky clouds over in some seconds and it starts to rain. No flashes. It clears up when the bag is back, and when the player leaves or loses.
- [x] The rain never stops the picture for long, on the desktop or on a phone screen. Measure it.
- [x] The buttons of the light and the rain are hidden everywhere until the backtick is pressed, and hide again with it. On the development server they come with the debug menu, and can be clicked.
- [x] Other missions keep their own weather. The first load stays dry and does not fetch the rain.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Tests that depend on the change pass, smoke 3/3, plaza test 1/1. Whole mission played with keys in the rain, 0 page errors. Not checked: a real phone. [Measurements and pictures](../evidence/SL_51/README.md)
