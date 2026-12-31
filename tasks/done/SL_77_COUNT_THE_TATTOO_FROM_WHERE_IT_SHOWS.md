# SL_77 — Count the tattoo from where it shows

Milestone: B1
Depends on: SL_76
Priority: required
Owner: claude
Writes: src, tests, tasks
Blocked by: none

## Outcome

In mission 6 the drawing of the tattoo goes round the neck from the throat to the nape. It is still seen on the throat when a person is turned to their right, but the game did not count it there. The owner approved this correction on 2026-12-31.

## Acceptance

- [x] The tattoo counts from every angle at which a clear part of its drawing shows, and not from the side where it is hidden. Pictures from the roof show both.
- [x] The gun counts from the side of the tattoo as well, where it is also seen, and one sign alone still marks nobody.
- [x] Mission 6 is won. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

The first reading of the fault was wrong. `tasks/evidence/SL_77/signs.jpg` (ink and gun lit) shows that the tattoo is not seen from beyond about 15 degrees to the right of the face, so the game already counted it wherever it shows, and that part is unchanged. The fault was the gun: it stands out from the hip and is seen from the side of the tattoo too, but the game did not count it there. Somebody who showed both signs was therefore not marked until they turned.

Now the gun counts at once from all sides except within about 37 degrees of the exact left side. There only its grip shows, and five seconds with the cross on the person are enough. The instruction on the screen says to hold the cross for a few seconds.

Checks: `test:changed` 181 pass, 0 fail, 1 skipped; smoke 3 pass; a new test for angles, times, distance and one sign alone. Mission 6 won by touch to the offer of mission 7. Not played again with a mouse after the last change. The full suite has not run since SL_66.
