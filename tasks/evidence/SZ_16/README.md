# SZ_16 · Operation Clean Plaza outcomes

Based on 7723173. This is the simulation and campaign boundary for M01. No live mission entry, HUD, actor staging or camera changes yet. The ordinary scene still uses the same four disks and 30 birds. The production build grew by 269 bytes (27,444,302 to 27,444,571) for IDs and the local simulation hook. No new runtime assets or draws. No browser frame-cost claim for an unmounted objective.

## Integration for SZ_18 and SZ_19

- After the administrator dialogue resolves, create one flockObjective for the active flockCleared stage. Use the installed campaign, its SZ_02 capabilities, and the default plaza pigeons instance. Pass the stage token and increasing nonnegative input sequence with the player actor. Misses consume the sequence. Drop the handler on stage change. Old tokens cannot advance retries.
- The synchronous host sampler supplies fresh control state, the first ground intersection, clear lines from camera and player, equipment, position and witness observations. Derive these from the world, including bystander obstruction. Never trust a home or area supplied by an input event. Return no hit while dialogue or traversal owns input. Range is horizontal in plaza metres. An over-the-shoulder action only clears a home when at least one bird is grounded.
- The four stable IDs correspond to the scenario targets in the existing plaza. Proximity and tremors use their original paths. Cleared birds orbit while their stage token remains current. After exit, normal safe landing resumes on the next check. A retry can start before every bird returns. Cue the player to step back in that case.
- Consume the returned panic and patrol IDs for the live reactions. Sight applies independently of sound. Shelter suppresses sound-only reactions. Patrol detection uses the host's visual cone. The current campaign ledger has one clean flag. Unsilenced use, panic or patrol detection removes the single bonus. Only perceived incidents raise pressure, capped at 100. A simultaneous crowd of witnesses raises heat once per category. Apply all of this before the last departure settles.
- The existing scenario grants airRifle, cash and optionally cleanFlockCash. No numeric payout or additional pistol was invented. The test range of 20 m and heat increments of 4 and 8 are fixtures. Live tuning, the equipment choice, actual sight and sound queries, flock density and approach prompts remain for SZ_19.

## Verification

Run `node --test tests/sz_16.test.mjs tests/pigeons.test.mjs tests/gen_20.test.mjs tests/sz_02.test.mjs`. All 30 passed, including seven new cases with the real scenario, profile, flock and checkpoint implementation. Separate scratch copies with the landing hold removed, player obstruction ignored, disturbance dropped or duplicate sequence accepted each failed a targeted assertion. No simulation test substitutes for the live SZ_03 input and renderer review.

The production build and type checks passed. Full npm test passed 764 with two optional local model tests skipped. The plaza selector timed out and both keyboard riding performance checks failed under concurrent load. All three passed unchanged with `node --test --test-concurrency=1 --test-name-pattern='plaza viewpoints|ride a parked bicycle with the keyboard' tests/plaza.test.mjs tests/riding.integration.test.mjs`. These are headless browser results.
