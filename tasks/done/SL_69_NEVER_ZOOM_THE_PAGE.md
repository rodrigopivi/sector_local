# SL_69 — Never zoom the page by touch

Milestone: B1
Depends on: SL_68
Priority: required
Owner: claude
Writes: src, index.html, tests, tasks/evidence
Blocked by: none

## Outcome

On the owner's iPhone two quick taps enlarge the page, and there is no way back. The page must keep its size while playing.

## Acceptance

- [x] Two quick taps and a pinch leave the size of the page alone, on the picture, on the cards and on the buttons. In Chrome only: see below.
- [x] The pause and the rules still scroll with a finger. Quick taps on a button all count.
- [x] Two taps on a text do not select it. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

`tasks/evidence/SL_69/zoom.mjs` compares the build before the change with the new one in Chrome at 750 × 326: a pinch enlarged the old page five times and leaves the new one alone. Four quick taps on a button count as four, and the pause scrolls.

The enlargement by two quick taps could not be reproduced: taps by safaridriver in the iPhone simulator do not enlarge even a plain page, and neither do simulated taps in Chrome. The owner still has to confirm it on the iPhone 14. In the simulator two taps selected text before the change and no longer do.

Changed tests: 147 pass, 0 fail. Smoke and bicycle tests pass. A robot won mission 5 by touch.
