# CORE_51 — Let the camera pass posts smoothly

**Adopt.** The camera now looks past lamp posts, trunks, parked bicycles and benches instead of coming in at once. Beside a lamp post, 27 of 1,620 walks have a jump over 300 mm in one frame. Before it was 628. Walls, houses and arcades stop it in the same frame as before.
The owner has not judged the movement yet.

## Pictures

Above before, below after. Each number is a sixtieth of a second, with how far the camera moved against the player in it.

Sprinting past a lamp post. The post crosses the picture, and the camera stays:

![Past a lamp post](past-lamp.jpg)

The camera itself would stand in the lamp post, so it comes in front, now eased:

![Where the camera would stand in the post](through-lamp.jpg)

Getting on a bicycle beside a lamp post, the worst case of ANIM_11:

![Getting on beside a lamp post](get-on.jpg)

Standing still behind a palm. This is the worst that a post can do to the picture: it hides the player for one second, then the camera goes through the trunk to the front in about a tenth of a second and settles. Before, it was in front from the start:

![Behind a palm](behind-palm.jpg)

## The rule

In `src/follow.ts`, and only when something stands in the way of the camera:

1. **Walls stop the camera at once**, as before. So does everything larger than a bench, and every small piece that touches something larger.
2. **It looks past slight things**: posts, trunks and bicycles (at most 1.2 m thick and shorter than 1.8 m in plan), and things up to 2.2 m long that end below the point the camera looks at, about 1.2 m above the feet.
3. **It comes in front of one, eased, in two cases:** where it would stand inside it, and when a player on foot has stood still behind it for a second. Never for that second reason while riding.

Four other rules were measured and are not in the code: always easing in (jumps in 151 of 810 walks where this kind of rule had 67), never coming in front (more frames inside posts), coming in after half a second also while walking (jumps in 72 of 480 walks where the plain rule had none), and staying on one side of a post (no gain).

Unity's Cinemachine has the same parts: a [minimum occlusion time](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineDeoccluder.html) before it reacts, damping when occluded, and layers that never hide the target. Unreal's spring arm comes in when it is blocked, like the rule before.

## On foot

Walks of 10 m past each thing from eight directions, 0.95, 1.6 and 2.6 m beside it, with the camera at five angles and once turning. Made with [measure.mjs](measure.mjs), all numbers in [walks.json](walks.json).

| Past | Pace | Walks | With a jump over 300 mm, before | After | Such frames, before | After |
|---|---|---|---|---|---|---|
| Lamp posts | walking | 1,620 | 628 | 27 | 771 | 46 |
| | sprinting | 1,620 | 656 | 37 | 1,832 | 51 |
| Palms and trees | walking | 1,608 | 652 | 12 | 851 | 27 |
| | sprinting | 1,608 | 742 | 16 | 2,044 | 33 |
| Parked bicycles | walking | 1,668 | 656 | 62 | 1,330 | 141 |
| | sprinting | 1,668 | 747 | 142 | 2,472 | 288 |
| Benches | walking | 1,422 | 553 | 37 | 927 | 61 |
| | sprinting | 1,422 | 657 | 127 | 2,256 | 194 |
| Posts in the streets | walking | 1,218 | 507 | 121 | 1,487 | 434 |
| | sprinting | 1,218 | 682 | 241 | 2,707 | 678 |
| Piers of the arcades | walking | 1,464 | 618 | 618 | 1,094 | 1,094 |
| | sprinting | 1,464 | 746 | 746 | 2,267 | 2,267 |

- **Arcades are as before, in every number.** Their piers are 1.5 m thick and hide the player. Softening them would mean a camera that looks from inside an arcade through its piers.
- The large jumps that are left, up to 3.6 m, come from walls, garden beds and terrace furniture nearby.
- **The price:** a post crosses the player in 1 to 4 % of the frames of these walks, before in almost none. In 0.2 to 1.1 % of the frames the camera is inside the box of a post, trunk, bicycle or bench, while it eases or while the post sweeps over it. The box is larger than the thing: a lamp post is 0.2 m thick in a box of 1 m. Before it was never inside.

## Getting on and off a bicycle

The 606 films of ANIM_11, with its `camera.mjs`. Before is `2682f29`.

| | Before | After |
|---|---|---|
| Getting on, films with a jump over 300 mm | 253 | 31 |
| Getting on, worst frame | 3,983 mm | 2,404 mm |
| Getting off, films with a jump over 300 mm | 76 | 0 |
| Getting off, worst frame | 4,331 mm | 243 mm |

Eight films of getting on are worse than before. The jumps there come from the garden beds of Plaza San Francisco (6 × 8 m), which count as walls, and from benches when the camera rises over them. While riding, the camera differs from before only near slight things.

## What stayed the same

- **Never in a wall:** 6,000 random places all over the city, standing and moving, with turning views: the camera was in no wall, house or arcade, before and after. In 36 frames it was in the box of a plant tub of the cathedral passage, which counts as slight. `tests/core_51.test.mjs` keeps 500 of them.
- **Open places:** in the 4,228 of those films where nothing stood in the way, every number of the camera is the same as before.
- **Cost of the camera for each frame**, middle of 6,000: open 7.3 to 7.8 µs before and 7.3 to 7.7 after; beside a lamp post 7.1 to 7.2 before and 12.4 after. A frame has 16,667 µs.

## The riding test

`ride a parked bicycle with the keyboard` asked for the phase after the key and could be later than the 0.8 s of getting on. It now reads the first state in the record that the page itself makes in every frame. It still proves that the ride begins with `mounting` and then becomes `riding`. Three runs on both renderers passed.

## Tests

One full `npm test` at `0b36160`: 1,458 tests, 1,450 passed, 7 skipped, **1 failed**. The failure is `invalid encounters fall back to ordinary ?play on both renderers` in `tests/gen_34.test.mjs`: on WebGL 2 the player walked 2.65 m where at most 2.5 m is allowed, while the key was held for 0.7 s of real time. Alone, in turns, it passed 3 of 3 times here and 3 of 3 on main (`017def3`), with the same distances: 1.36 to 1.50 m here, 1.35 to 1.51 m on main. A key released late in the busy full run would explain it, but that was not proven, and main had no full run beside it.

## Not measured

Phones, frame rates other than 60, and how the movement feels to a person.

## Again

    node --test tests/core_51.test.mjs
    node tasks/evidence/CORE_51/measure.mjs BEFORE walks.json
    node tasks/evidence/CORE_51/shots.mjs BEFORE tasks/evidence/CORE_51
    node tasks/evidence/ANIM_11/camera.mjs BEFORE
