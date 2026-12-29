# SL_29 evidence

After the last pigeon the player stays on the gallery. The card gives the result and says where to go, and the marker and the map lead to the tourist. After the catch the player carries the bag back, on foot or by bicycle. The page never loads again.

`chain.mjs` plays both missions in one go with real movement. A key that exists only in that check stands for eight good shots, so the accuracy in the pictures is not real. [Pictures](play.jpg).

| Run | Result |
| --- | --- |
| New game, keyboard, WebGPU | both missions, bag given back, second chase, quit in place, bicycle taken |
| New game, touch, WebGL 2 at the size of a phone | the same |
| Both missions already complete | from M01 to the card of M02 |
| Browser that refuses to save | from M01 to the card of M02 |
| M01 already complete | M02 opens at once |

In one earlier run the bicycle was not taken at the end. The check now logs where the player stands, and four later runs took it. The cause of that one was not found. Being out of reach is the likely one.

## What changed

- M02 is mounted in the running scene with the same campaign. The administrator stays, the plaza stays clear, and the last pigeons fly off.
- An attempt no longer moves the player when it ends or when they quit. Only a lost chase takes them back beside the tourist, so that the next try can begin.
- Play again starts at once, without loading.
- The mission is saved when the bag is picked up, before it is given back.

`next.mjs` of SL_28 waits for the old button and no longer runs.
