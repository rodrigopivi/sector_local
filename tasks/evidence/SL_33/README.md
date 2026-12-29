# SL_33 evidence

M03 as a fighting game. It replaces the rules, the poses and the screen of SL_30 and SL_32. The courtyard, the three rounds and the campaign events stay. [Every blow](poses.jpg), [the fight](play.jpg).

## Rules

`src/game/ring.ts` runs 60 ticks a second. Both fighters obey the same table of 11 blows, each with its way in, contact, way back, reach, height and stun. A blow that touches can flow into the next one. There are high and low guard, a parry in the last 7 ticks, a guard that breaks, a launcher with hits in the air, sweeps, a flying kick, dashes, and a special attack paid for with a bar.

The rival presses the same buttons. It sees the player 12 to 17 ticks late (10 more on Easy, 4 fewer on Hard), punishes blocked blows, and waits for a blow that is repeated. El Zurdo boxes, La Roca breaks guards, El Rayo sweeps and jumps. After a loss the player fights the same rival again.

| Simulated player | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Guards and answers with one chain, no special attack | 60 of 60 | 40 to 50 of 60 | 4 to 7 of 60 |

On Normal, mashing any one button wins fewer than 6 of 10. `tests/sl_33.test.mjs` checks this, the timing, the guard, the ropes and the poses.

## Bodies

`poses.ts` holds the poses, `rig.ts` puts hands and feet where a pose says on both kinds of body. A blow stops both fighters for an instant. The knockout is slow. There is no flash of the screen: sparks are small and short. Reduced motion removes the shake, the slow motion and the turn of the camera.

SL_34 made the elbow follow the hand. That was not enough: in the kicks the shoulder turned forwards while the hand stayed behind, so the arm still looked dislocated. SL_35 keeps the hand in front of the chest and the upper arm within some 45 degrees behind it. A test measures both at every tick of every blow and reaction, on both sides. [The kicks, tick by tick](kicks.jpg), made by `frames.mjs`.

SL_37 corrected the legs. The knee always pointed forwards, so a raised leg turned it over by up to 178 degrees, mostly in the second of two kicks. A raised leg now carries its knee along. The test covers every blow, every reaction and every chain of two blows, and it fails with the earlier code. [Two kicks in a row, the second tick by tick](two-kicks.jpg).

## Played

`play.mjs` with real keys and touches, on the development server:

| | Desktop, WebGPU, Normal | Size of a phone, WebGL 2, Normal, reduced motion |
| --- | --- | --- |
| Three knockouts | 62 s | 50 s |
| Between draws, median and 99th percentile | 16.7 and 18.0 ms | 33.3 and 34.7 ms |
| Submitting a draw | 1.2 ms | 1.6 ms |

Pause, a loss and a second try on desktop, the save, return, replay and leaving worked, without errors.

SL_36 clears the marker once the fight is won. `play.mjs` checks that nothing marks it in the plaza or on the map after leaving and after loading the page again, and that `?replay=M03` still opens it. SL_38 does the same when the fight was opened by that address: one replay for each request, played with `START=replay`.

## Limits

The sounds were not listened to, because Chrome ran muted. A real phone was not used. The spectators share a few faces. Fighters do not change sides, and there are no throws.
