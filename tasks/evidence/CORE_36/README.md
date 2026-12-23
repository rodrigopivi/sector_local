# CORE_36 — Camera on Puente Bolognesi

Rodrigo's screenshots of 23 December 2026 showed the city from far below while walking the bridge.

- **Cause.** The deck of Puente Bolognesi lies lower than Puente Grau, so the camera rule for La Marina applied to it. That rule keeps the camera under the stone arches. On the deck the arches are below the feet, so the camera was pushed under the floor, and more than 100 m down where the first point of the view line was taken for a ceiling.
- **Change.** The rule now applies at this bridge only to a player down on La Marina. A ceiling lower than the feet is ignored everywhere.
- **Test.** `tests/core_36.test.mjs` walks both bridges and the street before them, looking all round at three zooms and three heights, and La Marina under both bridges. On the old code it fails at the start of the bridge (camera 5 m under the deck). On the new code it passes.
- **All tests, run in groups on this code.** Unit: 1,203 passed and 4 failed at first, all in `capture.test.mjs`, because this checkout had no built game. After a build that file passed (7 of 7). 8 skipped, of which one also needed the build and was not repeated. Browser: 68 of 68 passed after the build; 5 had failed before it for the same reason.
- **Not checked.** A real phone, and riding with the camera on the bridge.
