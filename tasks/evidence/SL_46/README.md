# SL_46 evidence

The owner says that the people who watch the streets of mission 4 are police. They now look like it, and the mission says first of all that they must be avoided.

![The eight officers](officers.jpg)

- **Uniform.** Olive shirt and trousers, black shoes, a dark vest with POLICÍA before and behind, a radio, a badge, a belt with its pouches and a peaked cap. The vest and the belt are cut out of the clothes of each person, so they fit every body and move with it. The badge is a plain shield, and no real emblem is copied.
- **Cost.** Two draws for each officer, one fewer than the cap of before. Each uniform takes 8 to 14 ms to make, once, in a frame of its own while the player is near the courier.
- **Words.** Nothing in the game says sereno any more, in Spanish or English. The design plan says police too. The code keeps the old name.
- **Instructions.** The offer begins with "Evita a la policía", and so do the words of the ride.

![The offer on a small screen](offer.jpg)

`uniforms.mjs` takes pictures of everybody, standing or with `RUN=1` running. `card.mjs` shows the offer at desktop and phone size.

| Complete run, real input | Result |
|---|---|
| On foot, Normal, WebGPU, caught on purpose first | Four deliveries. 4 of 10,469 frames over 50 ms |
| Bicycle, Normal, WebGL 2 | Four deliveries. 15 of 9,239 frames over 50 ms |
| Phone size, touch, Easy, WebGL 2 | Four deliveries. No frame over 50 ms |
| `SL_43/warned.mjs` | Passed |

The slow frames by bicycle were looked for. In three alternating pairs of runs up to the first client, this version had 2, 1 and 1 and the one of SL_44 had 1, 1 and 1, in the same place. In one complete run of each, the later ones came at the corners where new streets appear, in both versions. The higher counts did not repeat, so they are most likely the load of the computer.

No real phone was used.
