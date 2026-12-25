# ANIM_11 Turn while getting on the bicycle

**It works: the player no longer jumps when getting on or off, at any of the 13 bicycles, from any side.**
The turn takes the shorter way about the body, in the first quarter of a second. Arms, legs and trunk ease over the same time, and again in the last quarter second of getting off.
The time (0.8 s each way), the steering, the riding and the place at the end are the same as before.

The place the camera follows eases too. That is a commit of its own, "ANIM_11 Ease the place the camera follows", and can be taken back alone.
It is much smoother in most views, but **worse in 64 of 606** when getting on: see The camera.

## Pictures

Rows: before, the body eased, the camera eased too. The number is the frame, a sixtieth of a second each, with how far the camera went in it.

Getting on, from the player's usual camera, and with the view turned to the side:

![Getting on, usual camera](on-player.jpg)
![Getting on, from the side](on-side.jpg)

Getting off:

![Getting off, usual camera](off-player.jpg)
![Getting off, from the side](off-side.jpg)

## The body

Largest movement of a hip, head, hand or foot, and largest turn of a joint, in one frame. From 202 places round the bicycles, 2,828 tries: standing and facing 8 ways, running past, and reduced motion.

| Frame | Before | After |
|---|---|---|
| First of getting on, standing | 396 mm, 180° | 39 mm, 2.3° |
| First of getting on, running past | 786 mm, 120° | 43 mm, 1.5° |
| First of getting on, reduced motion | 380 mm, 120° | 36 mm, 1.5° |
| Rest of getting on | 200 mm, 35° | 272 mm, 35° |
| Last of getting off | 1,428 mm, 24° | 18 mm, 12° |
| Rest of getting off | 160 mm, 35° | 182 mm, 35° |

- The rest of getting on has a faster frame than before, 272 mm, because the turn now happens there. The 35° is the clip's own leg swing.
- The 12° at the end is a foot that finds a kerb, which it only does on foot.
- A runner's shoe can go up to 51 mm into the ground for a moment while the stride eases out. Before it was 25 mm, from the clip itself.
- The feet never cross in the turn. They come as near as 109 mm, before 139 mm.
- The player cannot interrupt getting on. A teleport can, and leaves nothing of the ride in the walk.
- Walking, riding and the clip outside the eased parts: 333,750 numbers of the joints, none different.

**Getting off on the free side.** From 21 of the 202 places the player got off into a lamp post or another bicycle and was then put 1.4 m away, through the bicycle. Now the free side is chosen at the start. The place at the end is the same. With no free side it is as before.

## The camera

Largest movement in one frame, in 606 films: the 202 places, each with the camera on three sides.

| | Before | After |
|---|---|---|
| Point it follows, getting on | 1,910 mm | 191 mm |
| Point it follows, getting off | 700 mm | 70 mm |
| Camera, getting on: middle film, worst film | 1,499, 5,415 mm | 161, 3,983 mm |
| Camera, getting off: middle film, worst film | 700, 4,706 mm | 70, 4,331 mm |
| Films with a jump over 300 mm, getting on | 597 | 253 |
| Films with a jump over 300 mm, getting off | 606 | 76 |

- The jumps that are left come from the camera's own rule in `src/follow.ts`: it pulls in at once when a post or a bicycle comes between it and the player. In 64 films, most at the lamp posts, it now meets a post that it used to jump over, and goes further in a frame than before. None is worse when getting off. A softer rule needs its own card.
- While riding, every number of the camera is the same as before. After getting on beside a post it may take until frame 70 of 75 to be the same again.

**Who else reads that place.** Collision, parking, the doors and the teleport use the bicycle's own place, which is unchanged. Residents, traffic, birds, street loading, door leaves, sound and the map pin ask where the player is, and now get a place nearer to the body.

## Tests

Full `npm test` on `e06fae1`: 1,429 of 1,436 pass, 7 skipped, none fail. `tests/anim_11.test.mjs` tries all 202 places.

## Not measured

Phones, and how it looks in motion to a person. The numbers are for 60 frames a second.

## Again

`BEFORE` is an unpacked copy of `cdd7d28`, `BODY` of `3967ddc`.

    node --test tests/anim_11.test.mjs
    node tasks/evidence/ANIM_11/measure.mjs BEFORE before.json
    node tasks/evidence/ANIM_11/same.mjs BEFORE
    node tasks/evidence/ANIM_11/camera.mjs BEFORE
    node tasks/evidence/ANIM_11/shots.mjs BEFORE BODY tasks/evidence/ANIM_11
