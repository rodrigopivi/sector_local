# CORE_32: does riding cost much more than walking?

No. A frame on the bicycle costs about 0.5 ms more main-thread time than one on foot at the same place, about 5 to 15 per cent. The old check read 1.3 to 5 ms more because it always timed the ride during the opening seconds of play, when every frame is dearer, and the walk about five seconds later. Somebody who never touches the bicycle pays the same in those seconds.

The test now alternates the two. The CPU limit went down from 1.3 times walking plus 1.5 ms to 1.25 times walking.

Tested revision: main at `fc8c60d` merged into this branch, with Jerusalén, the café and the northern houses on. Profiles, first measurements and older commits were taken before that merge, on `eb311b3`. 22 December 2026, one Mac, headless Chrome, 960 by 540, development build.

## Where the time goes

Milliseconds of main-thread time per frame. The ride is at the same moment as in the old test. "On foot, same seconds" is another page that only runs about beside the bicycles.

| Map and machine | Ride, old test's moment | On foot, same seconds | On foot, later |
|---|---|---|---|
| Merged map, default renderer, 3 pages each | 6.8, 7.0, 7.3 | 6.9, 6.8, 6.9 | 5.1 to 6.0 |
| `8f8b4de`, default renderer, busy, 4 pages each | 11.0, 10.8, 9.4, 6.7 | 11.7, 11.4, 8.8, 7.7 | 5.1 to 9.1 |

- **Opening seconds.** Part of it is the plaza residents looking for a path to the player. In the ride's 2.2 s they take 0.4 to 1.2 ms a frame on average, 2 to 5 ms in the worst frame, and nothing later. They look on foot as well. With their decisions switched off, the ride still read 1.0 to 1.3 ms above the later walk. About 0.5 of that is the bicycle. The rest was not traced to one function.
- **The bicycle itself.** After 12 s on foot the profile gives 0.6 ms a frame for the whole ride step against 0.15 for the walker's. Bicycle physics is 0.5 of it, nearly all collision: `solid()` in `src/vehicles/bicycle.ts` tests 14 points against every block of the city in each physics step. The rider's pose and the camera are below 0.1 ms.
- **Shadows.** The sun's maps are redrawn on every frame in which the camera moves, whether riding (132 of 132 frames) or on foot (500 of 501). They do not explain a difference. Triangles were 6.8 million a frame riding and 8.1 million on foot beside the stands.
- **Older commits.** Four readings of the old check at each, in turns: +1.2 to +2.0 ms at `969e6ba`, +1.2 to +3.4 at `297007e` and +1.3 to +4.8 at `8f8b4de`. The two high ones came while walking itself had slowed to 8 or 9 ms, so slow moments stretch the opening cost. No growth this week shows. Runs at `f4281a9` (19 December) and `e9cb41f` (21 December) fell on a very busy machine and settle nothing.

## The new check

Five rounds along the north walk. Each ride of 1.2 s is compared with the legs on foot just before and after it, and the median ratio decides. A set over a limit is measured again on a fresh page, three sets at most. The limits for the frame interval (1.1 times) and draws (+40) are the old ones. Steering may now take 15 s instead of 5, because it timed out at a load of 50. That is a wait, not a cost limit.

`AQP_RIDE_EXTRA_MS=3` keeps every ride frame busy for 3 ms more. The check then fails in all three sets on both renderers, at 1.50 times walking or more.

A slowdown of 1.5 ms is near the edge. It went over the limit in three of five sets, but both renderers passed in the end. The old limit allowed 3.1 ms over a 5.3 ms walk and 4.2 ms over a 9 ms one. The new one allows 1.3 and 2.3.

### Runs of the final test

Ten runs of the whole file in a row passed, two at a time. All twenty readings were 1.09 to 1.13 times walking on the first set. The machine was calmer by then: load averages were 2.6 to 3.8 for the first six runs. For the last four I added eight on-and-off busy processes, and it ended at 6 to 9. With 3 ms added, the final test fails on both renderers, at 1.63 to 1.74 in all six sets.

Busier conditions were only met by the drafts, whose cost legs were the same or nearly so. On the merged map their readings were 0.99 to 1.18 at walking costs of 5 to 12 ms, with load averages up to 70. Those batches also had failures, none of them a cost reading:

- **Out of reach of the bicycle** at the start of a round, at loads above 30. The page now presses the walking keys itself, and a set that loses the bicycle before three rounds is measured again. It never counts as a pass.
- **The game did not start within 180 s on WebGL 2**, three times. The shared dependency cache was rewritten during two of those runs. That is the likely cause, not a proven one. The test now prints what the page reported.

Before the merge one single set read 1.36 in 19, from a burst of other work. That is why a set over the limit is repeated.

### npm test

One full run, on the draft before the last change: 1,049 tests, 1,040 pass, 2 fail, 7 skipped. Load average was 32 at the end.

- `tests/riding.integration.test.mjs`, default renderer: "back on the bicycle in round 4", the fault described above. After the change the file passes alone.
- `tests/gen_34.test.mjs`: input cost 2.62 ms against 1.08, a timing comparison this card does not touch. It passes alone.

The full suite was not repeated after the last change to the riding test.

## Proposed fixes, not made

- **Small, `src/vehicles/bicycle.ts`:** in `travel()`, keep only the blocks within about 3 m once, and let `solid()` and `push()` use that short list. It can save at most 0.4 ms a frame.
- **Larger, a later card:** give the residents' path search a time budget. `src/residents/visitor.ts` allows 60 cells a frame, or 180 while following a moving player, and an unseen cell costs much more than a known one. Files: `src/residents/visitor.ts` and `src/residents/navigation.ts`.

## Limits

- The alternating rides reach about 4 m/s, not the 8 m/s cruise. Cruise was measured apart: 0.86 to 1.07 times walking in six pairs on a loaded machine. A slowdown that appears only at cruise would not be caught.
- The old check would have failed more often with a slowdown, but for the wrong reason: the opening seconds had already used up most of its allowance.
- One Mac, headless. No phone.
- Two servers started at the same moment on the shared dependency folder can answer "504 Outdated Optimize Dep", which fails the test's error check. It happened twice and has nothing to do with riding.

## Repeat

- `node tasks/evidence/CORE_32/cost.mjs webgl 5 0 3`: rides and walks in turns.
- `node tasks/evidence/CORE_32/timeline.mjs default ride,foot 6 timed`: cost from the first second, residents and shadow redraws.
- `node tasks/evidence/CORE_32/profile.mjs webgl late`: time per function.

Next step: merge the test, then decide on the two fixes.
