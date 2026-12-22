# GEN_44 sitting on seat anchors

2026-12-21 • Iris • base `a5c4f2b`

A resident can walk to a seat, turn, sit, rest with its hands on its thighs, rise and walk on. One seat transform decides where it stands, which way it faces, and where its pelvis and feet go. The feature is opt-in and nothing in the game uses it yet.

## Changed paths

- `src/generative/motion/seating/seat.ts`: seats, one-holder reservations, and `resolveSeat`, which returns a plan or a reason. Pure data.
- `src/generative/motion/seating/body.ts`: contact measured on the resident's own dressed mesh, and the leg and arm solves.
- `src/generative/motion/seating/resident.ts`: `createSitting(actor, clip)`, the phases and the pose.
- `content/fixtures/gen44/seats.json`: the two demonstration seats.
- `tests/gen_44.test.mjs` and this folder.

No existing file changed.

## How it behaves

- **The root never slides.** Navigation walks the resident to a spot in front of the seat. The root stays there on valid ground while the pelvis goes back over the seat, so an interruption always ends where the resident may stand.
- **Feet** stay where they stood. The pelvis is lowered when a leg would not reach.
- **Pelvis.** The GEN_49 clip gives the timing and the trunk. Its path is fitted between this body's stance and this seat. The resting height is measured so that the clothes press 6 mm into the seat.
- **Short bodies** sit nearer the edge with their feet further out, because their knees are lower than the bench.
- **Hands** rest on the thighs at slightly different places, 84% and 73% of the way to the knee.
- **Turning** is the resident's own, without the GEN_42 clip's arms.
- **Reservation.** The host makes it. It is freed once: after the resident has walked 0.5 m away, or as soon as it is upright if the sitting was cancelled or the seat disappeared.

## Seats

| Seat | Height above the ground in front | Faces | Ground |
|---|---|---|---|
| `plaza.bench`, installed | 0.51 m | east | flat |
| `slope.block`, drawn only by the demonstration | about 0.46 m | down and across the slope | 14.7% sidewalk |

No installed seat stands on a graded surface, so the second one is a plain block.

## Results

Headless, 60 Hz, on the short, reference and tall bodies (1.50, 1.65 and 1.85 m). Each figure is the worst of the three. The baseline is the crowd's way of sitting, copied from `src/pedestrians.ts` onto the same resident.

| Measure | Bench | Bench, crowd way | Slope | Slope, crowd way |
|---|---|---|---|---|
| Depth of clothes in the seat at rest | 6 mm | 55 mm | 6 mm | 55 mm |
| Slip of a foot while sitting and rising | 0.8 mm | 462 mm | 0.7 mm | 462 mm |
| Sole below / above the ground | 7 / 3 mm | 88 / 106 mm | 4 / 4 mm | 136 / 67 mm |
| Root moved | 0 mm | 750 mm | 0 mm | 750 mm |
| Pelvis in one frame | 9.6 mm | 18.3 mm | 10.6 mm | 18.3 mm |
| Hand to thigh, negative is inside | −5 to +6 mm | not measured | −7 to +7 mm | not measured |

**Whole route.** 75 seconds without a cut: up and down the Cathedral side steps, a greeting, down the front steps to the plaza, bench, rise and walk on. All three bodies pass every frame check with one actor and one reservation.

**In the game.** `capture.mjs` ran the same route on WebGPU and WebGL 2 for all three bodies, and the slope for the reference body. The same limits held on every frame, with no page errors. `game-gpu.json` and `game-gl.json` hold the figures.

**Cost.** About 0.01 ms per frame while seated, in Node on the author's Mac. Measuring the body takes 4 ms, up to 8 ms, once per sitting, in the frame where the descent starts.

## Tests

13 tests. They cover the plan and its reasons, the reservation, both seats on three bodies, uneven frames, cancelling and losing the seat in each phase, occupied seats, blocked ways, being carried off, bad time steps, and the whole route. One damages good runs with a sinking pelvis, a teleport, a sliding root, a lost foot and a blink, and requires each to be caught.

- The 92 other test files without a browser: 728 pass, 2 skipped, 0 fail. One of them needed the build and ran after it.
- The ten that open a browser: 62 pass, 0 fail.
- `npm run build` passes, and the production bundle is byte-identical to the base's.

```
node --test tests/gen_44.test.mjs
node tasks/evidence/GEN_44/study.mjs OUT
node tasks/evidence/GEN_44/capture.mjs OUT
```

## Views

- `game-gpu.jpg` and `game-gl.jpg`: the route in the running game on each renderer. The last two pictures are the slope.
- `bench.png` and `slope.png`: matched frames, front above side, for the short, reference and tall bodies.
- `motion.png`, animated: the crowd's way, then the new one from the side and front. Bench above, slope below.

**The owner's visual critique is open.** Notes by Iris, an AI agent: the hands come close together in front of the lap halfway down, before they part to the thighs. The jacket's hem hangs over the seat edge.

## Limits

- **Front steps.** The route needs the steep flight that GEN_43 advises against for this walk. There a shoe sinks up to 65 mm on the short body and 49 mm on the tall one. The pelvis moves up to 50 mm in a frame.
- **Backrest and armrests** are not part of the seat. The bench's were clear in the pictures. A narrower seat needs its own check.
- One outfit, male body and clip were tested. Cloth against cloth was not measured.
- The seat's own collision block must be exempt for its sitter, as `clear` is in the harness. Navigation in `host.mjs` is a demonstration, not a game system.
- Frame rate, GPU cost and phones were not measured.

## Next consumer

QA_31 reviews the whole sequence.
