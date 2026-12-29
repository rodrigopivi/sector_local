# Vehicles

Headless ride physics for the bicycle, and later the motorbike. Only `bicycleModel.ts`
imports `three`; the renderer, rider animation and controls read `Vehicle.state`.

| File | Role |
| --- | --- |
| `types.ts` | `Vehicle`, `VehicleSpec`, `VehicleState`, `RideControls`, `Stop`, `Surface`. |
| `surface.ts` | `surfaceAt(point, ground)`: paving, cobbles (Calle San Francisco roadway, plaza roads) or grass (main plaza lawns), with rolling and roughness coefficients. |
| `bicycle.ts` | `BICYCLE` spec and `createBicycle({ground, blocks, start, people?, walkways?, surface?})`. |
| `parking.ts` | `parkedBicycles` (ART_20): id, plaza, position, yaw, stand (`kickstand` or `lamp`), lean, steer, crank and wheel angles, frame, paint, basket. `parkedBlock(bike)` is its collider. `BIKE` repeats the physics size without imports, because the colliders load it early. |
| `bicycleModel.ts` | The procedural city bicycle (renderer side, imports `three`): `parkedBicyclesMesh(list, height)`, one draw per plaza; `bicycleModel(style)` with moving parts and `pose()`; `RIG` points for the rider. |

## Using a vehicle

```ts
const bike=createBicycle({ground:groundSampler(),blocks:collisionLayout(bays,floor).blocks,start:{x,z,yaw}})
bike.step(dt,{drive:1,brake:0,steer:0,sprint:false}) // every frame, any dt up to 0.15 s
bike.state     // x y z yaw speed steer lean pitch wheel crank cadence standing footDown surface bump stopped impact
bike.beside()  // free standing spot for mounting and dismounting, right side first
bike.footprint() // oriented block for colliders while parked
bike.place(x,z,yaw) // park at rest
```

- Controls: `drive` and `brake` are 0..1, `steer` −1..1 (positive turns right), `sprint` stands
  on the pedals. With the brake held at a standstill for 0.6 s the rider walks the bike backwards.
- `step` runs fixed 240 Hz substeps, so 30, 60 and 120 Hz frames ride the same path.
- Yaw follows the game convention: forward is (−sin yaw, −cos yaw).

## Model

- **Longitudinal:** the rider aims for a speed (cruise 4.8 m/s, sprint 7.2 m/s on smooth paving,
  ×0.85 on cobbles, ×0.5 on grass) and pushes up to it with crank-force limited peak power
  (100/170 N, 230/480 W). Rolling resistance, air drag (CdA 0.55) and slope oppose it; brakes give
  4 m/s². On paving near pedestrians (`walkways`) the rider holds 3.6 m/s.
- **Steering:** kinematic single track, yaw rate v·tan(δ)/L with L 1.05 m. Steer is rate limited
  and its reach shrinks with speed so the lean, tan(lean)=v²/(gR), never passes 30°. Lean follows
  with a 0.22 s lag. Stopped with a foot down, the bike pivots.
- **Ground:** a profile under the leading tyre from 30 cm behind to 1 m ahead. A run that rises or
  falls 3 cm or more within 10 cm is an edge; anything gentler is a slope. The bicycle rides over a
  single edge up to 20 cm at any speed, so over every sidewalk (VEH_05). A higher edge, or several
  the same way that add up to more than 12.5 cm, is a flight unless its steps are low and deep: up to
  13 cm each and no steeper than 1 in 4, as in the passage behind the Cathedral (VEH_06). A flight
  stops it (`'stairs'`), and missing floor is stairs too. The frame height is the mean of the two
  tyre contacts. At an edge the height and the pitch ease over about 0.05 s.
- **Collisions:** two discs at the tyres' leading edges slide along the oriented collision boxes,
  losing the speed into the wall and turning to the wall's tangent; nearly head-on stops with
  `'wall'`. People within 0.62 m ahead stop with `'person'`.
- **Animation outputs:** `wheel` and `crank` angles (cranks freewheel when not pedalling),
  `cadence` rpm (44/17 gear), `standing`, `footDown`, `bump` (surface ripple and kerb shock).

Speed traces and per-frame cost: `tasks/evidence/VEH_01/`.

## Parked bicycles

- `collisionLayout(...).bicycles` maps each parked bicycle's id to its block in `blocks`. To ride
  one, remove that block, hide it with `showParked(plazaMesh, id, false)`, create the physics
  bicycle at the spot and mount at `beside()`; where it is left again it needs a new block.
- `bicycleModel(style).pose({lean, steer, crank, wheel, stand})` takes VEH_01's state directly
  (lean and steer positive to the right). Pedals stay level; the kickstand folds when `stand` is false.
- `RIG` (local metres, forward −z): axles, bottom bracket, crank length, pedal offset, saddle top,
  grip centres, steering axis, basket box and kickstand foot.
- Frame paints are in `PAINTS`; frames are diamond or step-through; baskets wicker, wire or none.
