# ANIM_11 — Turn while getting on the bicycle

Milestone: A3
Depends on: ENG_09
Priority: optional
Owner: mason
Writes: src/rideControl.ts, src/protagonist.ts, tests/anim_11.test.mjs, tasks/evidence/ANIM_11
Blocked by: none

## Outcome

[ENG_09](../evidence/ENG_09/README.md): the player who gets on a bicycle moves to it smoothly, but turns up to 90° in one frame. Ease the turn as well, about the body and not about the root, by the shorter way. The same for getting off, if it jumps too.

## Acceptance

- [x] No joint and no part of the body jumps while getting on or off, from every side and with every bicycle.
- [x] The time it takes and the steering afterwards stay the same.
- [x] Pictures of the movement, before and after, for the owner to judge.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `e06fae1`: npm test 1429 pass, 7 skipped, 0 failed. [Evidence](../evidence/ANIM_11/README.md). At all 202 places the first frame of getting on moves the body 39 mm and 2.3° instead of 396 mm and 180°, and the last frame of getting off 18 mm instead of 1.43 m. The place the camera follows is eased too, in its own commit `a2b33c0`, which can be reverted alone if the owner does not like it. In 64 of 606 views, most of them at lamp posts, getting on is worse, because the camera now meets a post it used to jump past: CORE_51. The owner has not judged the movement yet. Phones and other frame rates were not measured.
