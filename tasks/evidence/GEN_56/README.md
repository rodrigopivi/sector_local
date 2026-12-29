# GEN_56 • The route search climbs steps and goes further

25 December 2026. Before: `f3ceb58`. Laptop only (Apple M4 Max), in Node.

**Verdict: it works, and nothing in the game uses it yet.** With the new options the search of GEN_51 finds the church door and the bench half a kilometre away, and it leaves the lawn aside. The four residents of the plaza pass no option and walk exactly as before. ENG_13 ended without a need for this, and the escort of SL_06 is not designed. What the game gets today is a last step of a search that checks solids less often, with the same answers.

## What changed

Only `src/residents/navigation.ts`. `createNavigation(terrain, options)` takes three optional things:

| Option | Meaning | Without it |
|---|---|---|
| `climb` | Metres the ground may change between two samples | 0.09, as before |
| `most` | Squares to look at before giving up | 20,000, as before |
| `cost` | How much a metre counts at a place: 1 on the best ground, more elsewhere | All ground is equal, as before |

- **Cost is a function, and the caller brings it.** The search knows nothing of streets or lawns. The trial used `surfaceAt` of the bicycle (`src/vehicles/surface.ts`): paving 1, cobbles and Zela 3, grass 8. A cost below 1 is not allowed, because the search would then no longer find the cheapest way. So "cheaper" paths means that everything else is dearer.
- **The park needs no marks for its paths.** Its beds are solid, so only its paving is open. But the game has no record of which paving is a path, so the search may still cut across the open paving.
- **The path is pulled straight only where that is no dearer**, or it would cut over the lawn again.
- **Looking along a straight line** asks for the nearest solid only when the last answer no longer covers the way. The result cannot differ, because nothing solid is nearer than that answer. It made spreading the last step over frames unnecessary.

## The questions of ENG_04

Limits of the trial: steps of 0.2 m, 200,000 squares.

| | Before, and now without options | Steps and distance | And cost |
|---|---|---|---|
| Pavement to church door | **no way** | 57.6 m | 59.9 m |
| Church forecourt to bench | **no way** | 54.7 m | 54.7 m |
| Plaza to bench, 0.5 km | **no way** | 503 m, 13 m of it on lawn, 35 m on the road | 522 m, 0 m on lawn, 18 m on the road |
| Pavement to bench | 137.7 m | 124.1 m, 13 m on the road | 127.9 m, 5 m on the road |
| Into a flower bed, inside a house | refused | refused | refused |

Every way was walked in steps of 5 cm: always on ground, no step above 0.175 m, at least 0.43 m from solids.

## Time

Milliseconds, medians of 5. "First" reads the ground, "again" remembers it. The search is asked for 60 squares at a time, as the residents do.

| | Squares | First | Again | Longest part | Last part |
|---|---|---|---|---|---|
| Pavement to bench, before | 11,160 | 72 | 34 | 0.9 | 4.2 |
| Pavement to bench, now without options | 11,160 | 69 | 31 | 0.9 | 1.4 |
| Church door, steps and distance | 3,480 | 22 | 10 | 0.6 | 0.6 |
| Church door, and cost | 3,060 | 21 | 8 | 0.6 | 0.6 |
| Plaza to bench, before (gives up) | 20,040 | 180 | 106 | 1.1 | 0.1 |
| Plaza to bench, steps and distance | 96,060 | 760 | 428 | 1.3 | 4.8 |
| Plaza to bench, and cost | 112,680 | 1,213 | 496 | 1.8 | 5.5 |
| Inside a house, before (gives up) | 20,040 | 110 | 44 | 0.7 | 0 |
| Inside a house, steps and distance | 200,040 | 1,246 | 582 | 2.3 | 0 |

- **A search is already spread over frames:** the caller says how many squares it may look at. No part takes more than about 2.5 ms, except the last one of a way of 500 m, with 5 ms, once. It took 17 to 20 ms before the change to the straight line.
- **Long ways take long.** At 60 squares a frame the bench half a kilometre away needs about 30 s. With 400 a frame, some 2 to 4 ms, it is about 4 to 5 s. Whoever leads the player that far should ask for the next stretch only.
- **A goal that cannot be reached costs all squares**, so `most` should stay as small as the longest way allows.

## The residents

- 3,000 questions in the plaza, a third of them with two people in the way: every path has the same numbers, and the answer comes in the same frame ([routes.mjs](routes.mjs)). 6,000 smaller questions (`walkable`, `near`) agree too.
- The four residents with the whole crowd, three lives of 4 minutes, player far or walking among them, 1,968 m walked: places, directions and heights of every frame are the same, and so are the places of the crowd ([lives.mjs](lives.mjs)).
- The last part of their searches takes 1.0 ms instead of 1.1 (median), and 1.9 instead of 2.1 (p99).

## Not measured

No phone, no browser and no frame. Nobody walks these long ways in the game, so feet and animation on the church steps were not looked at. Crossing traffic is not part of the search. There is still one height for each place, so floors above each other cannot be told apart.

## Tests

`npm test` on `f8e7a6a`: 1,466 tests, 1,459 pass, 0 fail, 7 are skipped. `tests/gen_56.test.mjs` has four: the defaults refuse what they refused, the options find and refuse the right goals, dear ground is left aside, and 4,000 straight lines get the same answer as a check of every step.
