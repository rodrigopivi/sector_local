# ANIM_12 — Ease the arms when the rifle comes and goes

**Adopt.** The jump could be seen from the player's usual camera, and nothing covered it. The arms now need 0.2 s. The largest step of a hand in one frame falls from 0.40 m to 0.05 m.

## Pictures

From the running game, through the player's own camera. Above before, below after. A frame is a sixtieth of a second, and frame 0 is the first one after the key.

The rifle is given (E, accept):

![Given](given.jpg)

The rifle is taken away (Q, leave) while the player stands where they accepted. There is no key that only puts the rifle away:

![Taken away](put-away.jpg)

Leaving somewhere else. The game puts the player back beside the administrator in the same frame, and the arms come down there:

![Taken away elsewhere](put-away-elsewhere.jpg)

Accepting a second time looked like the first.

**What still shows:** the rifle itself appears and disappears in one frame, as before. When it is given, it hangs at the hip for about 0.1 s until the hands reach it. The light of the plaza also changes in that frame.

## What changed

- `src/airRifle.ts` owns how far the arms have taken a new rifle (`hold`), and gives it as the weight of the hands.
- `src/protagonist.ts` lets the arms, chest and head come down from the pose that `reset` already kept for the bicycle (ANIM_11). Leaving the mission calls that reset.
- `carry.mjs` of ENG_09 was not needed.

## Numbers

From [same.mjs](same.mjs), the same run in the old and the new code, 420 frames, walking and sprinting, with aiming and two shots:

| | Before | After |
|---|---|---|
| Given, longest way of a hand in one frame | 395 mm | 54 mm |
| Taken away | 400 mm | 54 mm |
| Reduced motion, both | 400 mm | 400 mm, at once as before |

- Only 11 frames differ after each of the two moments. In all others every joint and the rifle are the same in every number, also while aiming and shooting.
- With reduced motion no frame differs.
- The rifle, the aim, the camera and the rule for a shot do not wait for the arms.

## Tests

One full `npm test` at `00eed5c`: 1,461 tests, 1,454 passed, 7 skipped, none failed. `tests/anim_12.test.mjs` has three: no jump when the rifle comes, goes or comes back early; nothing left of the easing after 0.2 s; reduced motion at once.

## Not measured

Phones, and how it feels to a person.

## Again

    node --test tests/anim_12.test.mjs
    node tasks/evidence/ANIM_12/same.mjs BEFORE
    node tasks/evidence/ANIM_12/shots.mjs OUT BEFORE .
