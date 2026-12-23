# ENV_59 · Interior thresholds

**The café gets a floor flush with the passage, without a step or ramp.** One plan in [`layout.ts`](../../../src/interiors/layout.ts) now gives its walls, furniture collision, floor, door sweep and roof. The game does not use it yet, and the production build is byte for byte the same with and without it.

Base revision `54ddeb0`. [Card](../../in-progress/ENV_59_DEFINE_INTERIOR_THRESHOLDS.md) · [Tests](../../../tests/env_59.test.mjs) · [Source plan](../../../references/interiors/README.md)

## Step, ramp or flush

The passage is level at 0.035 m in front of the door. The 8.5 cm step comes only from the sill now drawn across it, with its top at 0.12 m.

| Who | 8.5 cm step | Flush |
| --- | --- | --- |
| Player | Passes. The movement code follows changes up to 25 cm | Passes |
| Bicycle | Climbs it at 1.5 m/s, stopped as a kerb at 3.5 m/s. **So the step would not keep bicycles out** | Rides straight in |
| Pushchairs | Residents with one use only step-free routes in San Francisco | Passes |
| Wheelchairs | None in the game. A step would shut them out | Passes |

A ramp inside the 1.4 m wall would be 6 % and would rise under the leaves as they swing in. Flush avoids both, and follows the rule in `src/elevations.ts` to keep thresholds level. In either case bicycles need a line where the rider gets off. The proposed line is 1 m out from the wall, at Z −123.77.

## Café doorway

| | Metres | Source |
| --- | --- | --- |
| Door | X 10.5, Z −125, 1.84 wide, head at 4.8 | Game |
| Edge and slope at the door | 0 and 0 | Measured on the game's floor |
| Free width, leaves open | 1.74 | Proposed leaves, 5 cm thick |
| Leaves, fully open | End 0.18 before the room | Proposed |
| Free depth outside | 1.04 at the west edge, up to the table at X 8.8 | Game |
| Room | 6.20 × 7.95, ceiling at 5 | Proposed |

That table covers the outer 26 cm of the door's width. The way straight in stays 1.58 m wide, and beyond it the gap between tables is 4.72 m.

## Checks

| Asked | Result |
| --- | --- |
| Both directions | Pass. The real player code walks and sprints in and out, centred, off-centre and diagonally. Shut leaves stop it on both sides |
| Slope | Pass. A 2 % street is accepted. The passage's own incline, a raised sill and a 10 % street are rejected |
| Headroom and camera | Pass on foot. The normal camera reaches 3.21 m under a 4.8 m head. **Looking steeply down at full zoom it reaches 5.73 m, through the ceiling** |
| Door sweep | Pass. The leaves touch no wall or furniture. A person 0.32 m outside the reported sweep is never touched. Open leaves lie against the wall with no gap to be caught in |
| Exit clearance | Pass. A route 0.9 m wide links the street to the counter and all ten seats |
| Rejections | Pass. Overlapping rooms, a room without a door, blocked, narrow, low or misplaced exits, and leaves that hit something |
| One plan | Pass. Sampled across two plans, every point is either wall or floor, and either roofed or open |
| Mirrored entrance | Pass. Walls, leaves, floor and seats are exact reflections |
| Open courtyard | Pass. An invented entry, patio and back room: rain only in the patio. With the game's rain the café stays dry |
| Unused module | Pass. Two production builds, 50 files each, same SHA-256 for every file |
| Full tests | **The one full run did not pass:** 970 passed, 3 failed, 7 skipped of 980. The three files passed when run alone. Details below |

The three failures were all in browser tests, while other work was using the machine. None of them uses this module.

- `shell.test.mjs` hung for about 19 minutes without using the processor, and was stopped by hand. Alone: 1 of 1 passed.
- `gen_34.test.mjs` did not show its fallback note. Alone: 4 of 4 passed.
- `startup-budget.test.mjs` missed one count of data in flight. Alone: 2 of 2 passed.

The cause was not investigated. The seven skipped tests need Blender or local model files, or are switched off here.

Limits in the code are design choices, not a building standard: slope up to 1 in 12, edge up to 2 cm, headroom 2.1 m, route 0.9 m.

## Limits

- Room, furniture, heights and leaves are proposed. The café is fictional and nothing was measured on site.
- Doors can sit only in walls parallel to the street front, with two leaves opening inward. The street doors of the other REF_10 places fit that. Side doors do not.
- Checked as numbers only. Nothing was drawn or seen in a browser.
- The chairs stand back to back with 20 cm between sets. ENV_61 has to check that they can be pulled out.

## Next: ENV_60

1. **Collision.** Cut `outline` out of the shop wall block in `src/traversal.ts` with `carve`, then add `walls`, `fixtures` and `leaves(id, amount)`.
2. **Floor.** Ask `ground` first in both the player's and the shoes' height queries. Today they answer −0.01 inside.
3. **Facade.** Open the middle door and leave out its sill. This is drawn in `src/streetFacade.ts`, **which ENV_60 does not list as a file it may write**.
4. **Scenery.** Background houses in `src/streets.ts` stand inside the room from Z −129.9. Remove or move them before the door opens.
5. **Camera.** Keep it below `overhead` in `src/follow.ts`.
6. **Doors.** Do not move the leaves while anyone is closer to `sweep` than their radius.
7. **Bicycles.** Stop them at `landing` with a prompt, and do not let one be left there.

ENV_61 can use `roofs` and `sky` for rain and sound, and `spots` for seats and service.
