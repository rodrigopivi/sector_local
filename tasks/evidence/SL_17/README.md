# SL_17 · Tourist Takedown simulation

Base 3aa0f0f. The M02 handler lives in the Arequipa adapter. The production build is byte-identical to the pre-task build. SL_18 and SL_20 still need to supply the session, actors, camera, prompts, controls and recovery scene. No performance or visual claim for live gameplay.

## Route and timing

The 16 anchors follow the [SL_14 trial](../SL_14/results.json), using the installed Flores transform and pitch. The route runs 222.243 m from the fountain through the east arcade to the Cathedral passage. The simulation samples the current ground and splits motion at each turn. The test checks support and collision clearance at 5 cm intervals against the installed plaza. Map basis © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The pursuit and its timing are fictional.

| Simulation rate | Unopposed escape |
|---|---:|
| 15 Hz | 40.867 s |
| 60 Hz | 40.817 s |
| 144 Hz | 40.819 s |

With a two-second head start, the player traversal's existing sprint caught the runner on the east path at 30 and 60 Hz. This verifies reachability. The player can intercept before the arcade. In SL_20, tune staging and lead with live actors to encourage pursuit through the Portales. The trial speed, acceleration, loss window, contact ranges and facing threshold are configurable. The simulation yields at occupied segments. Live crowd avoidance, stamina, device timing and a route for passing safely in narrow areas remain unverified.

## Session contract

1. Begin M02 once at the safe pre-theft anchor, then construct one pursuit per attempt. Use the city's installed campaign and capability service. Both skip and natural completion send one witness action at fountain.north when control returns. The runner moves from the next simulation tick.
2. Supply a single intent per tick with the current stage token, increasing sequence, player actor and pickup.runner or tourist.gear target. The host owns area, focus, camera visibility, actual on-foot and sprint states, facing, safe space, occupancy, static blocks and the two player positions for that tick. Send seconds, with each tick at most 250 ms. After pause or focus loss, reset the prior position to prevent sweeping an inactive interval. Substeps are at most 1/60 s. Use lastSeen while hidden. The live runner position is for the actor only.
3. The portales.chase binding allows a sprint tackle or disable. Relative motion is checked for disk entry before crossing the endpoint. Exact ties favor a legal stop. Contact needs compatible height, sight, facing and safe space. A stop changes the stage token and freezes the runner. A separate recover command needs matching gear, reach, clear space and the new token. Only recovery settles the existing scenario grants. The scenario's cleanShotCash bonus stays under the campaign ledger. This handler adds no other cash or equipment. Feed witness and patrol evidence to the campaign before recovery.
4. Escape, sustained loss or cancellation aborts the attempt. Release actors and restore the safe anchor in the host. Retry by beginning M02 again and constructing a fresh controller. Prior stage tokens cannot advance the new chase. The M01 checkpoint stays intact. A replay cannot duplicate settlement.

## Checks

Run `node --test tests/sl_17.test.mjs tests/sl_16.test.mjs tests/gen_20.test.mjs tests/sl_02.test.mjs`. The 12 new tests include a physical Flores pier between player and runner, safe yielding, loss and reacquisition, pause, a crossing between frames, exact and late interception, both stops, interrupted recovery, stale input, retry, reload and replay. Touch is a simulated capability flag here.

All 32 focused checks passed. The full npm test run passed 778, skipped the two optional local model checks and failed the default renderer keyboard ride interval check (21.06 ms vs 16.67 ms walking). A separate rerun also failed at 19.43 ms. Alternating the isolated test order on headless Chrome gave 18.28 ms (pass) on base then 22.02 ms (fail) here. Reversing order gave 17.50 ms (pass) here then 29.11 ms (fail) on base. The timing failure remains reproducible on both builds. No changes to bicycle code, budgets or tests.
