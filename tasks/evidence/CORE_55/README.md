# CORE_55 — Every street back after a room

26 December 2026, one laptop, WebGPU, without a visible window.

**Seen by the owner:** after some minutes of riding, whole blocks near La Marina were gone. Their ground stayed. The owner had been in the café before.

**Cause:** well inside the café or the shop, `hideDistant` hides every street group. It counted on the rules of `blocks.ts` to show them again, but Calle Simón Bolívar with its side streets, both parts of Calle Puente Grau and Calle General Morán have no rule as a group. They stayed hidden until the page was loaded again. The fault came with those streets on 23 December, before the two roadmaps.

**Repair:** all that was hidden comes back first in the next frame, and then the rules decide.

| Ugarte, looking down to La Marina | |
|---|---|
| Before the café | ![](ugarte-first.jpg) |
| After the café, old code | ![](ugarte-after-cafe-broken.jpg) |
| After the café, repaired | ![](ugarte-after-cafe-repaired.jpg) |

**Checks**

- [room.mjs](room.mjs) visits the café and lists what is still hidden: four street groups before, none now. The room of the shop stays hidden from afar, as intended.
- `tests/core_55.test.mjs` does it for the café and the shop, with the real rules, and fails with the old code. The browser check covers the café only.
- [ride.mjs](ride.mjs) looked for a second cause: 40 to 60 s at 22 to 25 m/s through the west, in rain, and with a budget of 15 MB so that streets gave their buffers back 216 times. No piece in view was left undrawn.
- `npm test` in parts: 1,386 pass, 7 skipped, 0 failed.

Not measured: a phone, WebGL 2.
