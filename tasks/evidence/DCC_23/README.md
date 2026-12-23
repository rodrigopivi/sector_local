# DCC_23 evidence • Casa del Moral from public domain photographs

**The carving, the doorway, the windows and the visible part of the patio are placed again, from three photographs in the public domain.** The tympanum is denser and closer to the photographs than in DCC_22. The module is used in the same way as before.

![Photograph, DCC_22, and the new model by day and at night on both renderers](compare.jpg)

![The tympanum: photograph, DCC_22 and now](carving.jpg)

Photographs, from the top: `street` by Valentin Ramirez, `overview` by Pburka, `arms` by Valentin Ramirez. The second picture shows `overview`.

## Which photographs are the base

| File | Author, year | Licence | Used for |
|---|---|---|---|
| [overview.jpg](../../../references/casa-del-moral/overview.jpg), 800 x 600 | Pburka, 2009 | Public domain, released by the author | **The figures of the tympanum**, rosettes, pilasters, bracket, passage, right patio window |
| [arms.jpg](../../../references/casa-del-moral/arms.jpg), 544 x 713 | Valentin Ramirez, 2007 | Public domain, released by the author | Top of the doorway, hood, scrolls, posts, the fowl in the shield, lantern, check of the figures |
| [street.jpg](../../../references/casa-del-moral/street.jpg), 961 x 724 originally | Valentin Ramirez, 2007 | Public domain, released by the author | Street windows, spouts, parapet, corner pilaster |

- The licence was read on the page of each file on Wikimedia Commons. The first two are the largest versions there.
- The three were solved together for camera and doorway, starting without the DCC_22 result, with the eye at 1.6 m. They agree to about 2 pixels. **No share-alike photograph takes part.** Those stay in [the reference list](../../../references/casa-del-moral/README.md) under their own heading, only for judging the result.
- **Search for more:** the Commons categories for this house, its street, and doors, portals, coats of arms, windows and buildings of Arequipa and Peru held no other free photograph of it. The Commons text search was too busy. Openverse asked for a wait of more than six hours, which was respected, so it was not searched. A web search found old slides at Florida Atlantic University without a stated licence. They were not used.

## What changed

- **Tympanum:** about twice as many carved lines. Beasts now have a round eye, a mouth and a full coil with leaves inside. New are the ladder and hanging leaves at the sides, the pleats of the skirts, the ribbed feet of the columns, and the plumes and feathers of the bird. The left half, lit from the side in `overview`, is repeated on the right as before.
- **Doorway:** the arch is 10 cm higher and its hood 8 cm narrower. Other parts of it moved by up to about 6 cm. The blocks of the bracket stand out more.
- **Street windows:** moved by up to 22 cm.
- **Patio:** the two windows moved by 20 to 25 cm and are 15 cm lower. Its red is slightly more orange.

**Now plainer, because no free photograph shows them well enough:**

- the arch of the entrance seen from inside the patio, which lost its white moulding, its ledges and the panel above
- the small capitals of the patio windows

Still plain, as in DCC_22: the panels and bosses over the street windows, the spouts, the wall on Simón Bolívar, the front east of the first window, the back. Still a guess: night lamps, roof, passage vault, coping of the patio.

## Stone colours in the shade

The front faces north and is in shade all day. In the daylight of the game its plain wall looked blue-violet, and the doorway was slightly darker than the wall. Both are now warmer and lighter, and **the doorway is a touch paler than the wall**.

| Finish in `house.ts` | Before | Now |
|---|---|---|
| `wall` | `0xd9dbde` | `0xe0dcd6` |
| `dressed`: doorway, window frames, spouts | `0xe2dfde` | `0xece6dc` |
| `carved`: carving | `0xdedad8` | `0xece6dc` |

![The house in the game: before, now by day, now at night, on both renderers](shade.jpg)

These are pictures of the unfinished ENV_83 game, copied with this module in it. Mean colour on screen by day in the first view, the same on WebGPU and WebGL 2:

| | Red, green, blue before | Brightness before | Red, green, blue now | Brightness now |
|---|---|---|---|---|
| Wall | 110, 109, 118 | 110 | 119, 110, 108 | 112 |
| Doorway, side posts | 115, 106, 111 | 108 | 128, 116, 109 | 118 |

At night the lamps decide: the lit wall and the carving are bright, and the side posts stay darker between them, as before.

## The module

`site.ts` is unchanged: position, outline, footprints and building lines. `house(stone, ground?)` takes and returns the same things.

| | DCC_22 | DCC_23 |
|---|---|---|
| File | 402,758 bytes | 463,063 bytes, 116,797 with gzip |
| Triangles | 18,610 | 21,121 |
| Vertex data, WebGPU | 1.57 MB | 1.73 MB |
| Vertex data, WebGL 2 | 1.46 MB | 1.60 MB |
| Draws | 1, plus one per shadow pass | the same |

Vertex data is the size of the arrays, not a reading from the driver. **Not measured:** frame time, loading, driver memory, phones and flicker in motion.

## Checks

- `node tools/blender/casaMoral/build.mjs` builds twice with the pinned Blender. Both match the packaged file (SHA-256 `0c377512…2380f0e1`).
- `tests/dcc_22.test.mjs`: 7 passed. One sample point moved from 7.0 to 6.9 m, because the tops of the side posts now end just under 7 m. The type check passes. The full suite was not run.
- `node tasks/evidence/DCC_23/view.mjs OUT [gl] [night]` takes the pictures in the study view of DCC_22.

## Weak points

- `overview` has about 80 pixels to the metre at the tympanum, half of what the share-alike photograph gave. Faces, feathers and leaves smaller than about 3 cm cannot be read, so they are left out.
- The right half of the tympanum lies in shade in `overview`. Where the real halves differ, the model follows the left one.
- The winged figures have no features and read as simple shapes. From close by, the parts of the carving still look separate, while in the real one they touch.
- The stone is warmer and more speckled than in the photographs.
