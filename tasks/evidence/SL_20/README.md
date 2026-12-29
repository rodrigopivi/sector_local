# SL_20 evidence

M02 can be played from the offer to the reward. A tourist beside the fountain asks for help. A man in red takes the bag and runs through the garden, the Portal de Flores and past the Cathedral. The player catches him, he raises his hands and drops the bag, and the player picks it up.

## Easy for a new player

The rules of [SL_17](../SL_17/README.md) stay, with easier numbers (`chaseRules`, `chasePace` in `takedown.ts`). The thief outruns a sprint for 50 m and then gets tired. He also slows down for a player far behind. `tests/sl_20.test.mjs` runs the chase:

| Player | Catches him after |
| --- | --- |
| Quick, sprints | 97 m, 12.6 s |
| Starts 3 s late, sprints | 110 m, 16.8 s |
| Never sprints | 153 m, 26.0 s |
| Never sprints, starts 3 s late | 171 m, 30.9 s |

A ring as wide as the reach, a label and the dot of the map (UI_04) follow the thief. If he gets away, the player is back beside the tourist and can try again at once.

## Played

`play.mjs` plays with real input on a production build with a handle on the scene (`node tasks/evidence/SL_26/hook.mjs qa-output/dist-h`). [Pictures](play.jpg).

| Run | Result |
| --- | --- |
| WebGPU, keyboard, sprint, Spanish | caught after 11.2 s |
| WebGL 2, phone size, touch, no sprint, English | caught after 27.5 s |
| Stood still, lost him after 40 s, tried again | caught after 11.4 s |
| Quit during the chase, paused 5 s, said not now, then played | caught after 26.6 s, the thief did not move during the pause |

Every run saved M01 and M02 once, without errors.

## Limits

The camera does not turn towards the thief. The player turns it. There is no tackle animation and no sound of its own. The tackle and the stamina are saved, and no later mission uses them yet. People do not react to the chase, except that they walk round him and he round them. A real phone was not used.

## Harder, by difficulty (SL_27)

Rodrigo found the first version too easy. It is now the Easy level of the pause menu. The tables above are of that version. The difficulty counts from the next chase.

| Simulated player | Normal | Hard |
| --- | --- | --- |
| Quick, sprints | 161 m, 20.7 s | 187 m, 23.8 s |
| Slow start (2 s on Normal, 3 s on Hard), sprints | 201 m, 27.2 s | escapes |
| Never sprints | escapes | escapes |

Played with real input: Normal on WebGPU 21.8 s, Normal by touch on WebGL 2 at the size of a phone 20.3 s, Hard 26.2 s. On Hard without sprint he escapes, and the card offers another try and names the difficulty.
