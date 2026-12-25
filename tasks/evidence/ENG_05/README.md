# ENG_05 • Physics libraries beside our own movement

25 December 2026. Measured on `6d22994`. No game code was changed.

**Verdict: hold.** Both libraries work, but no card needs one yet. The packages are removed again and `package.json` and the lock file are as on main.

- **For the player and the bicycle a library brings nothing.** All three walkers reach the same places and stop at the same walls. Ours gives the same path at any frame rate, and costs 0.013 ms a frame.
- **For a thrown stone, a grenade or flying bits** a plain program of 30 lines is enough (`plain.mjs`, 0.9 kB).
- **What only a library does** is things that touch each other: a crate that turns when pushed, a stack, a heap, a body that goes limp. No card asks for that today. If one does, try **Rapier** first.

## What the story needs

Read: the mission table, `SECTOR_ZONE.md`, and the cards SZ_04 to SZ_12, SZ_20, FX_02, FX_03, GEN_15 and GEN_16.

| Need | Where | What it takes |
|---|---|---|
| Shots | most missions | A straight line against the walls. No moving bodies |
| Grenades | rewards of M25 and M26 | An arc with bounces: the plain program |
| Debris of the quake | FX_02, M28 | It must never block the way or trap the player, so its resting places have to be chosen by us |
| Fallen palms, cracked fountain, doors blown open, broken armour | FX_03, M27, M31 | Prepared movement, and loose bits from the plain program |
| Cars, motorcycles, van | M05, M11, M12, M23 | Fixed routes, as the pursuit has. GEN_16 excludes new driving physics for the player |
| Pushing, stacking, toppling, limp bodies | no card | A library |

## The trial

A row of small lanes, each with one thing in the way (`scene.mjs`). Three ways: the game's own `traversal.ts` and `bicycle.ts`, Rapier 0.21.0 and Jolt 1.1.2. In the libraries the walker is their own character controller, with our size and speeds. Neither has a bicycle, so theirs is a lying capsule that drives straight on. Jolt also has a motorcycle, which was not tried.

![Six lanes from above](map.jpg)

*Everybody walks up. The three paths lie on each other.*

| Walker | Ours | Rapier | Jolt |
|---|---|---|---|
| Kerb 0.15 m, ledge 0.25 m, ten steps, slope of 10° | over | over | over |
| Ledge 0.40 m | **over** | stops | stops |
| Straight wall: stops at, m | 3.68 | 3.67 | 3.67 |
| Inside corner: stops at, m | 5.67 | 5.65 | 5.65 |
| Gap of 0.70 m / 0.60 m | through / stops | the same | the same |
| Bench of 0.45 m, with a jump | stops, on purpose | over | over |
| Deepest in a wall | 0 | 0 | 0 |
| Farthest apart at 30, 60 and 144 frames a second, after 4 s | 3 mm | 0.84 m | 0.27 m |

- **The ledge:** our walker climbs a rise of any height, if the floor has one and no wall stands there. The game always relies on a wall. I did not check whether the city has a place without one.
- **The last row** is partly my own simple speed rule around the libraries. Fixed steps would remove it.

| Bicycle | Ours | Rapier and Jolt |
|---|---|---|
| Kerb 0.10 m at 2 m/s | over | over |
| The same at speed | stops, on purpose, then goes over slowly | over, at 8 m/s |
| Ten steps | stops, on purpose | rides up them |
| Wall, straight and at 30° | stops, slides along | the same |
| A loose crate of 12 kg | stops, it is a wall | pushes it on |

The rules that make it feel like a bicycle would still have to be ours.

| Things that move | Plain program | Rapier | Jolt |
|---|---|---|---|
| Stone thrown at 14 m/s: where it lies, at 30, 60 and 120 steps a second | within 3 cm | within 1.2 m | within 3.2 m |
| 40 small balls, 10 to 88 m/s, through a door of 5 cm | 0 | 0 | 31, or 0 with its option for fast things |
| Walker pushes a crate for 4 s | moves it 1.2 m, then slips past | 7.4 m | 7.5 to 11.7 m |
| 20 crooked stacks of eight crates, 10 s: standing at 30 / 60 / 120 steps | cannot stack | 20 / 20 / 20 | 18 / 20 / 20 |
| Heap of 100: deepest in the floor at 60 steps, falling / at rest | not measured | 4 mm / 0.6 mm | 21 mm / 16 mm |
| Same result when run again | yes | yes | yes |

The stone is a ball in the plain program and a small box in the libraries, which tumbles. So compare the spread and not the distance.

## Time, memory, start

Milliseconds for one step of 1/60 s, Node, Apple M4 Max on the charger:

| | Ours or plain | Rapier | Jolt |
|---|---|---|---|
| One player: median / p95 / worst | 0.013 / 0.015 / 0.27 | 0.019 / 0.050 / 0.12 | 0.002 / 0.006 / 0.009 |
| The same with 2,000 more walls | 0.025 / 0.030 / 0.45 | 0.135 / 0.165 / 0.24 | 0.002 / 0.006 / 0.010 |
| 100 crates fall, p95 | 0.008 | 0.22 | 0.30 |
| 500 crates fall, median / p95 | 0.007 / 0.038 | 0.79 / 1.15 | 1.98 / 4.03 |
| 1,000 crates fall, median / p95 | 0.053 / 0.073 | 2.39 / 2.64 | 5.48 / 9.70 |
| 1,000 at rest, median | 0.002 | 0.11 | 0.0001 |
| Memory of the library, empty / 1,000 crates | none | 1.1 / 16 MB | 128 MB reserved, 16 MB of it used |

- Our player is timed with all walls of the city besides the scene, as `createTraversal` always has them.
- The crates of the plain program do not touch each other, so its times are not for the same work.

First use in a new browser, headless Chrome, medians of 7, server on the same machine, so without the time of a real download:

| | Plain | Rapier | Jolt |
|---|---|---|---|
| Load, ms | 1.1 | 20.5 | 36.0 |
| Build the scene, ms | 0.1 | 24.2 | 2.0 |
| Throw and first step, ms | 0.2 | 1.8 | 1.5 |
| Download, gzip | 0.9 kB | 1,644 kB | 890 kB |

Rapier is here in its simple form, with the module inside the script. ENG_03 measured the form with a separate module: 1,209 kB, without its other scripts. The game's page loader from ENG_03 was not used.

## If the need comes

Take the plain program for arcs and bits. For things that touch each other, **Rapier first**: it is twice as fast with many things, lets nothing through a thin door without being asked, stands at 30 steps a second and reserves little memory, which matters on phones. **Jolt** is the smaller download, has the cheaper walker and a ready motorcycle, but reserves 128 MB and its objects must be freed by hand. Look at it again if somebody has to drive a motor vehicle freely.

In both cases keep our walker and bicycle, load the library only for the mission that needs it, and step it at a fixed 60.

Licences: Rapier Apache-2.0, Jolt MIT. An old Rapier (0.12.0) is already in `node_modules`, brought by `@types/three`. Nothing of it reaches the game.

## Limits

- One fast computer. No phone, no graphics, no slower processor.
- An invented scene, and not the city. A real use would have to give the library the floor of the city as well.
- Default settings, except our sizes, friction and step heights. Rapier's walker is 1 to 5 % slower than asked on flat floor. I did not find out why.
- Jolt's version for several threads, vehicles, joints and limp bodies were not tried.

## Tests

`npm test`, with the packages out: 1,388 of 1,396 pass, 7 are skipped, 1 fails.

- **Failed:** "ride a parked bicycle with the keyboard on the default renderer". The ride itself is not the cause. The page reported `Cannot read properties of undefined (reading 'usedTimes')` from Three.js, when `drop` in `src/pedestrians.ts` disposed the material of a pushchair (`src/residents/stroller.ts`).
- **Alone** the same file passes, 3 of 3. This card changes no game code, so the error is in the game already and shows only sometimes. Three.js r180 (`Nodes.delete`) reads a record that it has not made yet if a material goes away before its first shader is built. That reading comes from the code. I did not reproduce it.

There is no `tests/eng_05.test.mjs`, because nothing was adopted.

## Repeat it

```sh
npm install -D -E @dimforge/rapier3d-compat@0.21.0 jolt-physics@1.1.2 --ignore-scripts
node tasks/evidence/ENG_05/try.mjs OUT
node tasks/evidence/ENG_05/load.mjs OUT
node tasks/evidence/ENG_05/start.mjs OUT OUT
```

Then take the packages out again. Numbers: `try.json`, `load.json`, `start.json`.
