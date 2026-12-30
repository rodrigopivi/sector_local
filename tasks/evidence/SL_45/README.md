# SL_45 evidence

The owner saw a sereno walk in the road, trembling, and a car drove over them.

- **Trembling.** Each step aimed at a point two or three centimetres ahead, and anything nearer than five centimetres counted as reached. So they stopped and started many times a second. They now walk towards the end of the beat.
- **In the road.** Seven of the eight beats ran in the road or on the edge of it. They now lie on the sidewalk. The eighth is in Mercaderes, which has no kerbs and no cars.
- **The car.** It braked for the player and the crowd, and not for the people of a mission. It now brakes for them too.

`steady.mjs` plays random people and counts stops and quick turns. With the code before this card it finds trembling in 271,438 of 290,742 steps on the beat. Now it finds none in 5.6 million, nor while they chase, search or go back.

`moral.mjs` looks at the running game. The car passes beside the sereno. When a sereno stands in its lane it stops 0.88 m before them, waits, and goes on once the lane is free.

| The car passes | The car waits |
|---|---|
| ![The sereno on the sidewalk and the car in the road](car-beside.jpg) | ![The car stopped before a sereno](car-waits.jpg) |

| Complete run, real input | Result |
|---|---|
| On foot, Normal, WebGPU, caught on purpose first | Four deliveries. 4 of 10,486 frames over 50 ms |
| Bicycle, Normal, WebGL 2 | Four deliveries. 12 of 8,725 frames over 50 ms, the longest 350 ms. The bicycle run of SL_44 had 2. The cause was not looked for |
| Phone size, touch, Easy, WebGL 2 | Four deliveries. No frame over 50 ms |
| `SL_43/warned.mjs` | Passed |

No real phone was used.
