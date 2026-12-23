# ART_21 • Street conversations, planned

The planner works on the real crowd and streets and is ready for ART_22. The game does not use it yet, so nothing on screen changes. One limit needs a decision there: in practice pairs form often, but trios do not, because the pavements are too narrow (see Limits).

![Three conversations from above](conversation.svg)

[Module](../../../src/life/conversations.ts) · [Tests](../../../tests/art_21.test.mjs) · [Soak log](soak.txt)

## What a conversation looks like

Two or three people walking the same route towards a free spot leave their lane, stop 1.0 to 1.1 m apart and face each other. Whoever arrives first waits up to 5 s. Turns last from 0.9 to 6.9 s and sometimes the same person goes on. Listeners look at the speaker a moment late, look away now and then, and nod. Everyone nods goodbye, they leave a moment apart, and each returns to their own route, direction and side. Then they do not stop again for 60 to 120 s, and the spot rests for 25 to 50 s.

The whole conversation, including the way out, is planned and checked before anyone turns off. If no safe way out exists, nobody stops.

## Results

Tested on main at e64c12a plus this card's files. The commit that adds this file holds the tested module.

| Acceptance | Result |
| --- | --- |
| 30 and 60 Hz | Same people, turns and cooldowns. Positions within 1 mm, angles within 0.001 rad, returns within one 30 Hz frame. When a passer-by blocks the way, within 5 cm and one frame |
| Adult with each child | Never more than 0.76 m apart in the soak. Children listen and do not take turns |
| Seated and shopping | Never chosen, never moved. Prams, people waiting, pausing or leaving are also left alone |
| Refused places | Occupied benches, crossings, doorways, narrow paths, kerbs and obstacles, each with its own fixture |
| Evacuation and restore | Everyone is released once, from any stage. After restore the same start replays exactly, and the crowd's seat records match the start |
| Global randomness | Never called. The tests replace it with a function that throws |
| Shipped files | Production builds with and without the module: 50 files each, all hashes equal |

**Soak.** 80 simulated minutes over four seeds at 30 Hz, up to three groups at once, on San Francisco, Santa Catalina and the park: 329 conversations. 655 people finished and 6 were given back early because someone stood in their way. No teleporting (at most 1.74 m/s, a companion catching up), nobody on a carriageway, nobody stuck. The longest a San Francisco or Santa Catalina walker stood still was 6.7 s, against 7.9 s in the same crowd without conversations. Closest pass was 0.46 m between centres. The crowd alone keeps 0.50 m.

**Cost.** On a laptop, 0.03 ms a frame on average and about 1 ms on the frame where a group forms, 5 ms at worst. Not measured on a phone.

**Full check.** The production build and `npm test` ran once: 974 passed, 0 failed, 7 skipped by their own conditions. The 12 new tests are included.

Repeat with `node --test tests/art_21.test.mjs`, `node tasks/evidence/ART_21/soak.mjs 20 1` (minutes, seed) and `node tasks/evidence/ART_21/draw.mjs`.

## Connecting it (ART_22)

[street.mjs](street.mjs) already drives the real crowd from outside. Its `attach`, `zones`, `candidates` and `seatPlaces` are the model for the adapter in `src/pedestrians.ts`.

1. Give each `Person` a stable `id`. The planner then reads the crowd's own people, with no copy.
2. Build the street once: the crowd's routes, `clearance`, ground, seat places with `places.holder`, crossing and doorway zones, and the spots that `refusal` accepts.
3. Each frame, move the crowd first, then call `update(dt, people, player)`. Skip the crowd's own walking for anyone with a pose and copy the pose over. Pass `null` for a player on another floor. The planner needs no call while the tour holds the street still.
4. On a release, copy x, z, yaw and speed. If it has a `distance`, set the route distance and clear `wait`, `pause`, `blocked` and `stall`.
5. Call the planner's `evacuate` before the crowd's and apply its releases. Call both restores together.
6. Animate from `head`, `speaking`, `nod` and `phase`. Hands and weight are ART_22's. Reduce their size for reduced motion, not the plan.

Doorways need one more file. `frontages()` in `src/sanFrancisco/frontages.ts` lists them, but `districtNavigation()` in `src/sanFrancisco/route.ts` drops them. Either add that path to ART_22's scope or offer only kerb-side spots. Santa Catalina's shop doors are not listed anywhere. Its accepted spots are all on the kerb side, away from the doors.

## Limits

- **Trios are rare.** None formed by chance in the soak. A third person needs about 1 m more depth than the pavements have beside the walking lane. The San Francisco cobbles have it, but three single walkers seldom meet there. The drawn trio uses the real street with staged starting places. ART_22 can start three people that way.
- A couple counts as two speakers and needs room side by side, so couples also stop only in wide places.
- People must share a route. Walkers on opposite pavements do not cross to talk.
- If the player steps within 0.62 m of someone, the group breaks up at once and the crowd's own yielding takes over.
- The crowd itself moves slightly differently at 30 and 60 Hz, so over minutes the two choose different meetings. The tolerance above is for the same meeting.
- Nothing was viewed in the game. Gestures, feet, eye lines and how it reads at street level are for ART_22.
