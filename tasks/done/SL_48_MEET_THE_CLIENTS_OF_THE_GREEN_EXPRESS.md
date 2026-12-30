# SL_48 — Meet the clients of the Green Express

Milestone: B1
Depends on: SL_47
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, src/residents/resident.ts, src/protagonist.ts, src/twoBone.ts, src/walk.ts, src/follow.ts, tests/sl_48.test.mjs, tests/sl_46.test.mjs, tasks/evidence/SL_48, tasks/evidence/SL_40, tasks/evidence/SL_43
Blocked by: none

## Outcome

The owner says that the clients of mission 4 should look like hippies, rastas or people who smoke, and that a delivery is a meeting: some words and a handshake, not only a step into a circle.

## Acceptance

- [x] The four clients look different from each other and from the crowd, as hippies or rastas, and nothing they wear passes through them while they stand, turn and shake hands.
- [x] At the client the clock and the police wait. On foot, E begins the meeting: the player walks up, both right hands meet, the package changes hands and both say something. Whoever comes by bicycle gets off first.
- [x] E moves the words on. Leaving, pausing, and a client met from any side or beside a bicycle leave nobody stuck.
- [x] The words still tell where the next client is, in Spanish and English, with keys and by touch.
- [x] The mission can be won on foot, by bicycle and at phone size. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

See [the evidence](../evidence/SL_48/README.md). The whole mission was won with real input on foot, by bicycle and at phone size. 454 tests of the changed files, smoke and build pass. The bicycle now slows down and stops by itself beside a client. Not checked: a real phone.
