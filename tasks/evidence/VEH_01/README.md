# VEH_01 Bicycle physics: evidence

All of this is headless: fixed-step physics on the live floor sampler and collision layout,
run under Node through Vite SSR. There is no device or browser result here; the bike is not in
the scene until ART_20, ANIM_09 and CORE_13.

- `node --test tests/bicycle.test.mjs`: 14 tests.
- `node tasks/evidence/VEH_01/traces.mjs`: rewrites `traces.json` (speed curves, braking, coast,
  turns, frame cost).

## Speeds (60 Hz frames, rider plus bike 85 kg)

| Case | Result |
| --- | --- |
| Cruise from rest, smooth paving | 1.12 m/s after 1 s, 2.22 after 2 s, 4.35 after 5 s, settles at 4.80 m/s (17 km/h) |
| Sprint from rest | 1.94 m/s after 1 s, 3.70 after 2 s, 6.49 after 5 s, settles at 7.20 m/s (26 km/h) |
| Calle San Francisco cobbles, live map | 4.08 m/s (comfort factor and the street's slight climb) |
| Plaza paving with pedestrians (walkway rule) | holds 3.60 m/s even when sprinting |
| Full brake from 4.80 m/s | stops in 1.18 s over 2.80 m (v²/2a with a = 4 m/s² is 2.88 m) |
| Coast from 4.80 m/s | 2.59 m/s after 20 s and 71.8 m (rolling plus air drag) |

## Turns at full steer

| Speed m/s | Radius m | Lean ° | Steer ° |
| --- | --- | --- | --- |
| 0.96 | 1.54 | 3.5 | 34.4 |
| 1.68 | 1.54 | 10.6 | 34.4 |
| 2.88 | 1.54 | 28.9 | 34.4 |
| 4.80 | 4.07 | 30.0 (cap) | 14.5 |

Above about 2.9 m/s the steering reach shrinks so the lean, tan(lean)=v²/(gR), stays within 30°. The
tests check the lean against v²/(gR) within 0.03 rad.

## Map rules (tests on the live map)

- Riding north at x 6 and x −20 towards the Cathedral: the three low treads are 7 cm each but the
  profile rises past a kerb's height, so the bike stops at the foot with `'stairs'`. It never
  climbs a riser, and it can be walked back with a foot down.
- Calle San Francisco at z −207: the 9.5 cm kerb from the cobbles to the west sidewalk stops a
  bike at 3.1 m/s with `'kerb'`; from rest it climbs at 1.6–2 m/s and rides on at sidewalk
  height.
- Head-on into the west frontage at z −250: stops with `'wall'`. Glancing at 7° it slides along,
  turning to the wall's tangent.
- Steered down the Calle San Francisco lane from z −135 to past z −425 and round the main plaza
  walk: both tyre contacts stay on defined floor and the frame sits at their mean height.
- 30 Hz and 60 Hz frames with the same input give the same path to 1e-9 m (fixed 240 Hz
  substeps).
- `src/vehicles/*.ts` imports nothing from `three`.

## Cost

One `step` at 60 Hz on the live map (240 Hz substeps, 544 collision boxes scanned linearly):
median 0.088 ms, p95 0.094 ms, max 0.22 ms on the dev Mac, over a minute down Calle San Francisco.

## Notes for the next cards

- ART_20: park with `place()`, and add each parked bike's `footprint()` to the colliders.
- ANIM_09: drive the rider from `steer`, `lean`, `crank`, `cadence`, `standing`, `footDown`,
  `bump`, `pitch`; mount and dismount at `beside()`.
- CORE_13: `stopped` gives the hint (`stairs`: dismount and walk; `kerb`: slow down; `wall`,
  `person`). Pass `people` from the walkers to `createBicycle`.
- The surface map (`src/vehicles/surface.ts`) was added to this card's Writes.
