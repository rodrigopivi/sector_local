# SL_32 · A faster courtyard fight

The original bout required a defence before the first punch. At normal difficulty the earliest counter was 3.46 seconds after entry. Players can now start moving or punching on the first frame. A jab reaches contact after 75 ms of simulation and a hook after 160 ms. A short buffer accepts the next attack while the current punch retracts.

- Move with **A / D** or the arrows. Close distance to land a punch. Back away to make the opponent miss.
- **J** throws a jab. **L** throws a hook. Try J, J, L. A rival covers repeated jabs and ducks repeated hooks. A hook breaks a high guard.
- Hold **K** to block. **Space** slips a strike and can cancel your own swing. Punch immediately after defending for bonus damage. Attack and defence have independent clocks on both sides.
- **P** pauses. **Q** leaves. Touch buttons support simultaneous movement and punching.

## Chrome playthrough

Run `node tasks/evidence/SL_32/play.mjs` through the browser queue. It seeds a fresh context through M02. A test-only observer reads the fight state and records render timing. Automated keyboard and touch inputs complete three rounds, pause, return, reload and leave a replay. Desktop also loses and retries. The rules tests check reach, buffered combinations, defence, one-button losses, all difficulties and one-time rewards.

| Low quality, headless Chrome | First motion | First contact | Draws in winning attempt | Mean interval | CPU render submission |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGPU, Spanish, 1280 × 720 | 14.8 ms | 83.0 ms | 702 | 16.67 ms | 1.04 ms |
| WebGL 2, English, 844 × 390, reduced motion | 16.4 ms | 83.8 ms | 441 | 33.33 ms | 0.53 ms |

The two input measurements are individual samples from input event to draw submission. They exclude display latency. Touch is emulated. The driver knows the opponent's wind-up and wins faster than a first-time human player would. The new fight source and CSS total 26,037 bytes, up 3,553 bytes. No new runtime art downloads.

| View | Original | First jab | Victory | Exit |
| --- | --- | --- | --- | --- |
| Desktop | [Old](../SL_30/desktop-fight.jpg) | [Punch](desktop-fight.jpg) | [Win](desktop-won.jpg) | [Return](desktop-return.jpg) |
| Touch | [Old](../SL_30/touch-fight.jpg) | [Punch](touch-fight.jpg) | [Win](touch-won.jpg) | [Return](touch-return.jpg) |

Same camera, courtyard lighting and viewport as SL_30. The central timing bar is gone. Both attacks are always visible, and the opponent recoils while the arm is extended. The six touch buttons fit below the feet. The underlying hands remain open and the fixed side view exposes some foot sliding. The animated poses approximate range and contact. Damage uses distance and attack timing.
