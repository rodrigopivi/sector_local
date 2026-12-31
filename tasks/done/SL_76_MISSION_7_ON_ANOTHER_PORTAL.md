# SL_76 — Mission 7 on another portal

Milestone: B1
Depends on: SL_75
Priority: required
Owner: claude
Writes: src, tests, tasks
Blocked by: none

## Outcome

Request of the owner of 2026-12-31: for variety, mission 7 is not on the Portal de la Municipalidad, where missions 1 and 6 are. It moves to the roof of the Portal de San Agustín, on the west side of the plaza. Toño waits there. The marksmen are on the balconies of the Portal de la Municipalidad and of the Portal de Flores.

## Acceptance

- [x] Toño, the stairs, the tanks, the attackers and the marker are at the Portal de San Agustín, and the texts say so. Missions 1 and 6 stay where they are.
- [x] Every balcony with a marksman is seen from the edge of the roof. No tree hides it.
- [x] After mission 6 the marker leads to Toño at the new place, and there is never a second Toño in sight.
- [x] Mission 7 is won on a computer and at the size of a phone, and lost once. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

`roofOf` in `gallery.ts` gives the way up and the parapet of any of the three portals. The marksmen use only the bays that no tree hides from this roof: `tasks/evidence/SL_76/trees.mjs` casts rays through the running scene (seven of the eight are open from nearly every place on the edge, and the eighth from most). The Portal de Flores is about twice as far as the other one, so marksmen there aim 1.6 times longer and miss more. The simulated player wins 10 of 10 on easy and normal and 4 of 10 on hard. On the old roof, with 40 plays, it won 31 on hard, so hard may be a little harder than before.

Checks: `test:changed` 193 pass, 0 fail; smoke 3 pass. Robots: won by touch on normal and with a mouse on hard, lost once to the marksmen, and M06 to M07 with one Toño. The full suite has not run since SL_66.
