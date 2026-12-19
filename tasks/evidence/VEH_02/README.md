# VEH_02 — Free the lamp-parked bicycles: evidence (work in progress)

- **Lamp bicycles stuck.** `bicycle.ts` `push()` now pushes a contact whose centre is inside a box out through the shallowest face, and `place()` steps the bicycle clear. Three main-plaza lamp bicycles could not move before. Now every parked bicycle rides at least 2 m away (test). In the browser (`lamp.mjs`, both renderers) each lamp bicycle steps out 0.41 m and rides 3.4–3.9 m.
- **Mount easing.** `rideControl` rolls the model and the rider from the parked spot to the freed spot during the mount clip; the largest model step per frame is under 3 cm (test).
- **Parked copy never hidden** (bug since CORE_13). `parkedMesh()` indexed the `ranges` Map like an object, so the parked copy of a ridden bicycle stayed drawn at home. Fixed, with a test that fails on the old code.

**Open:** in the full suite (523/524), `each parked bicycle exposes a free mount point to the physics` fails, probably because a lamp bicycle's mount point moves now that the vehicle starts 0.41 m from its spot. Not yet investigated.
