# CORE_37 — Start the rain near the player

Milestone: A3
Depends on: ENV_88
Priority: optional
Owner: iris
Writes: src/rain.ts, src/rainfall.ts, src/plaza.ts, tests/core_37.test.mjs, tests/rain.test.mjs, tasks/evidence/CORE_37
Blocked by: none

## Outcome

Before the first drop falls, the game places drops over the whole city, a little per frame. Every new street made the wait longer: 13 s now, 8.6 s without the last streets. Drops only show within 30 m. Place and keep only those around the camera, so the wait no longer depends on the size of the city.

## Acceptance

- [x] The first drops fall within about 2 s of the button on a laptop, on both renderers, in the square and by the river. Report the time before and after.
- [x] Rain covers the same places as before, none under a roof, and none missing while walking, cycling or jumping to another place.
- [x] Report the memory of the drops and the longest frame while it starts. State that no phone was used. Run npm test.

## Evidence and handoff

Tested revision `a6b7728`. See [the evidence](../evidence/CORE_37/README.md). No phone was used.
