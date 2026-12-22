# CORE_28 evidence — a movement control that cannot get stuck

2026-12-22. All results are from headless Chrome on a Mac posing as an iPhone 14, with real touch events sent through the browser. The owner then tried to break the control on an iPhone 14 with e967530 and could not.

The movement control and the drag to look around each remembered one finger and refused all others until the browser reported its end. Three ways to a dead control follow from that:

- The end of a touch never reaches the page. The player walks on alone and no new touch helps.
- The game clears its input while a finger is down. It does so on every change of the window size, which phone browsers also cause when their bars slide in or out. That finger is ignored until it lifts.
- Capture fails for a finger that is already gone. The control then waits for its end. This one is covered by a unit test only.

Which of them the owner met is not known.

`src/heldPointer.ts` now follows the fingers for the control, the look drag and the round buttons. The newest finger leads. A finger that stays down leads again when it moves. The browser's own list of touches corrects a lost finger at the next touch anywhere. If a finger is lost and nothing touches the screen again, the player still walks on until something does.

`node tasks/evidence/CORE_28/fingers.mjs DIST` on a production build:

| Case | Before | After |
|---|---|---|
| Push, then lift | walks, stops | walks, stops |
| New touch after a lost finger | walks alone, 1.15 m after lifting | stops, walks, stops |
| Finger held while the window changes size | dead, 0 m | walks on, 2.32 m |
| Look around after a lost finger | dead, 0.01 radians | turns 0.61 radians |
| Walk and look with two fingers | works | works |

The whole suite passes: 855 of 862 tests without a browser with 7 skipped, and 61 of 61 with one.
