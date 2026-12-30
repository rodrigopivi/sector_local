# SL_44 evidence

The backpack was three boxes. It is now one mesh with a rounded bag, two pockets, zips, a darker base, side pockets, a handle and straps over the shoulders.

![The backpack standing, running and riding](backpack.jpg)

`look.mjs` takes these pictures. `places.mjs` shows each client and each beat:

![Clients and beats](places.jpg)

- **Fault found.** `fuzz.mjs` plays random people around the beats. In 2 of 1,179 games, both on Hard, a chasing sereno went through a wall in Mercaderes, because something stood between him and the place where he saw the player. He now goes around it. The same games end without a fault, and `tests/sl_40.test.mjs` covers it.
- **Checked and right.** After every chase the serenos are back on their beats. The longest chase took 15 s. The quickest capture after the whistle was 2.6 s on Easy, 2.0 s on Normal and 1.2 s on Hard.

| Complete run, real input | Result |
|---|---|
| On foot, Normal, WebGPU, caught on purpose first | Four deliveries. 3 of 10,487 frames over 50 ms |
| Bicycle, Normal, WebGL 2 | Four deliveries. 2 of 9,194 frames over 50 ms |
| Phone size, touch, Easy, WebGL 2 | Four deliveries. No frame over 50 ms |
| `review`, `again`, `warned`, `replay`, `chain` | Passed |

The bicycle run first stopped three times with its wheel against a wall in Jerusalén. The script only steered and never braked back. From there a bicycle gets away in every direction, and the script now does it too.

No real phone was used, and nobody listened to the whistle.
