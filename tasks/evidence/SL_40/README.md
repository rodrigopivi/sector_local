# SL_40 · Green Express

> [SL_43](../SL_43/README.md) later moved the clients out of the plaza, gave a warning before the chase and changed where a caught player goes on. The runs below are from before.

Mission 4 in the running game. A courier at the north of the plaza hands over a green backpack. Four clients wait behind the Cathedral, in Mercaderes, in Morán and beside the Cathedral.

![The offer, a delivery, a chase, a repeat and the end](play.jpg)

- **Rules.** [rules.ts](../../../src/cities/arequipa/express/rules.ts) has no picture, so the [tests](../../../tests/sl_40.test.mjs) play it. On Easy, whoever runs along the shortest way arrives. On Normal, the middle of the street is seen in at least two of the three later deliveries, and the walls are safe. On Hard the moment matters too.
- **Watched areas.** The light on the ground ends at walls. It turns amber while a sereno grows sure and red in a chase, softly and without flashes.
- **Repeat.** Whoever is caught or late begins the same delivery again, where they were, with every bicycle where it was.
- **Light.** The day turns to dusk, and back, in four seconds.
- **Bicycles.** A mission used to need the player on foot. During this one the bicycles know the blocks of the attempt. A bicycle that had been moved no longer leaves a second, invisible block behind.

| Run, real input | Result |
| --- | --- |
| WebGPU, on foot, Normal | Four deliveries, saved, no mark afterwards |
| WebGPU, caught on purpose | Same delivery again from the courier |
| WebGPU, bicycle, caught in the second delivery | Back beside the first client with the bicycle, and on it again |
| WebGL 2, bicycle, Normal | Four deliveries, saved. Caught once, and only that delivery again |
| Phone size, touch, WebGL 2, Easy | Four deliveries, saved |
| End of M03 | M04 waits in the same page, 31 m away |

`node tasks/evidence/SL_40/play.mjs` plays it, with the options at the top of the file. `node tasks/evidence/SL_40/chain.mjs` wins M03 first. The last checks of [SL_33](../SL_33/README.md) expected that nothing follows M03, so they now stop there.

The serenos are out only during the mission. The radar therefore shows on a replay and in later missions. Phones were not measured, only their size and touches.
