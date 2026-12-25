# ANIM_12 — Ease the arms when the rifle comes and goes

Milestone: A3
Depends on: ENG_09
Priority: optional
Owner: warden
Writes: src/protagonist.ts, src/airRifle.ts, tests/anim_12.test.mjs, tasks/evidence/ANIM_12
Blocked by: none

## Outcome

[ENG_09](../evidence/ENG_09/README.md) computed that the arms jump 0.40 m in one frame when the rifle of M01 is given or taken away. First look in the running game whether something hides it. If it shows, widen `Writes` and ease it with `carry.mjs` of ENG_09.

## Acceptance

- [x] Pictures of the frames around both moments.
- [x] Repaired, or closed with the reason why nobody sees it.
- [x] Run npm test if code changes.

## Evidence and handoff

25 December 2026, tested at `00eed5c`: npm test 1454 pass, 7 skipped, 0 failed. [Evidence](../evidence/ANIM_12/README.md). The jump showed from the player's camera. The arms now take 0.2 s: 54 mm for the longest step of a hand in one frame instead of 400. Aim, camera, first shot and reduced motion are as before. The rifle itself still appears and goes in one frame. Phones were not measured, and the owner has not judged it yet.
