# SL_51 — Rain on the chase, and a hidden weather menu

Milestone: B1
Depends on: SL_50
Priority: required
Owner: unassigned
Writes: src/lighting.ts, src/style.css, src/debug/index.ts, src/debug/README.md, src/cities/arequipa/opening.ts, src/cities/arequipa/takedown.ts, content/cities/arequipa/profiles/campaign.json, content/scenarios/arequipa.json, tests/sl_51.test.mjs, tests/sl_18.test.mjs, tests/plaza.test.mjs, tools, tasks/evidence/SL_51
Blocked by: none

## Outcome

The owner asks that it starts to rain in the mission of the pickpocket, and that the menu of the weather is hidden and appears only with a special key, such as the backtick.

## Acceptance

- [ ] When the player helps the tourist, the sky clouds over in some seconds and it starts to rain. No flashes. It clears up when the bag is back, and when the player leaves or loses.
- [ ] The rain never stops the picture for long, on the desktop or on a phone screen. Measure it.
- [ ] The buttons of the light and the rain are hidden everywhere until the backtick is pressed, and hide again with it. On the development server they come with the debug menu, and can be clicked.
- [ ] Other missions keep their own weather. The first load stays dry and does not fetch the rain.
- [ ] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Not started.
