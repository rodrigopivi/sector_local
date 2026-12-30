# SL_50 The pickpocket fights back

Rodrigo: catching the pickpocket of mission 2 was too easy.

- He breaks free: once on Easy, twice on Normal and Hard. After each time he is more tired.
- On Normal and Hard he swerves when somebody is close. A badly timed E makes the player stumble.
- He tips four piles of fruit crates. Jump over them or run round them.
- The way is 490 m instead of about 220 m: behind the Cathedral, down Santa Catalina and along the plaza.

`play.mjs` of SL_20 plays it with real keys or touch. `tests/sl_50.test.mjs` checks the way, the crates and the levels.

Found while playing: a player who landed with their centre in a crate could not move again. Fixed in `src/traversal.ts`, with a test that fails without the fix.

Not checked: a real phone.

![Play](play.jpg)
