# ENV_88 — Ugarte, Moral and San Agustín down to La Marina, after pictures

Rodrigo gave 33 pictures of the three climbs on 23 December 2026. They were looked at only: none is in the repository, nothing is traced from them, and names, logos, prices, graffiti and the painted wall on Moral are left out. **All sizes, colours and positions along the streets are estimates by eye.**

## What changed

- **Slopes.** Moral falls about 17 % and then 6 %, San Agustín 13 % and then 5 %. Ugarte stays at 17 %. Ends and total falls are those of ENV_87.
- **Sidewalks in steps.** Flights of three steps of 15 cm with gentle ramps between them, on both sides of the steep parts, and yellow kerbs. The kerb is between 13 and about 50 cm high there.
- **Road.** Large slabs in place of the cobbles.
- **Fronts.** Long garden walls, white and pink houses, barred windows, arched doors, gates and brick, in the order of the pictures. They replace the invented houses of ENV_87 on these three streets.
- **Service station** on the corner of San Agustín and La Marina: forecourt open on foot, canopy, two pumps, planter, white block, low red shop, wash house and a tall sign without letters.
- **Lamp posts** every 25 m on alternate sides, which the pictures show, and lamps under the canopy.
- `src/bolivar/net.ts`: a street may be more than 24 m wide. Before, points near the edge of such a street counted as far away and gave broken numbers.

- **Invisible wall, fixed** (`src/walk.ts`, `src/rideControl.ts`). A car near the player is a wall for one step. When the player changed level in that same step, on foot or by bicycle, it was not taken away again and stayed as an invisible wall. It was found by reading the code while looking for another cause, and `tests/env_88.test.mjs` shows how it happens. The fault is older than this card.

Pictures: [day](day.jpg), [station](station.jpg), [night and rain, WebGPU](night-rain-webgpu.jpg), [day, WebGL 2](day-webgl.jpg).

## Checks

- **Tests.** Full run on `cafab6c`: 1,227 unit tests passed, 7 skipped, and 65 of 68 browser tests passed. The three failures came from the test, not the game, on a busy Mac. Two counted a visitor near the player as an unexpected obstacle; that check in `tests/debug.test.mjs` now allows the four visitors. One riding test recorded 188 frames where it wants more than 200. After that change to the test, `debug.test.mjs` passed 12 of 12. The riding file was repeated on the still busy Mac. Every one of its three tests passed in at least one run, but no single run of the whole file passed: one or the other keyboard test failed on speed (183 frames, and once a frame cost over its limit while two copies ran together). Main without this card failed the same frame count there (198), so this is not shown to come from the climbs. Repeat it on a quiet Mac. Pictures, laps, start-up and drawing rules were taken just before the fix of the invisible wall.
- **Walking.** `tests/env_88.test.mjs` walks each of the six sidewalks both ways, enters the station, pushes against its walls, posts and pumps in 24 directions, and compares the drawn ground with the ground under the feet. The ENV_87 laps on foot and by bicycle still pass. Its search for ways out now allows drops of up to 60 cm at these streets, for the high kerbs.
- **Switch.** `?marinasur=off` gives the same map as before ENV_87 (hash `f175c67d88e67b6b5016f18e`).
- **Drawing rules.** 124 views by day (WebGPU) and 124 by night (WebGL 2), with the rules and with everything drawn: none differs (`same.mjs`).
- **Start-up**, three runs each on a Mac: 6.5 to 6.7 s, against 6.75 s for main without this card.
- **Longest lap with phone settings on a Mac:** graphics memory at most 595 MB (607 MB in ENV_87), 2.98 M triangles median, 6.0 M at the 95th percentile. With `&sectors`: at most 572 MB, 543 MB at the end. ENV_87 gave 555 MB there, so this is not shown to be lower.

## Limits

- Not measured on a phone.
- The bicycle cannot mount a stepped sidewalk, and a player steps up the high kerb in one stride.
- The kerbs and painted walls do not take the light of the lamps or look wet. The road and the sidewalks do.
- Residents walk on the south sidewalk of San Agustín only down to the station.
- The cars of ENV_87 still use Moral only. None stops at the station.
- La Marina itself still has no lamps.
