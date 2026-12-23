# ENV_62 • A textile shop on Mercaderes

22 December 2026 · base 8f8b4de · add `?play&interiors&shop` to the address, walk to "La Vicuña" on the first block of Mercaderes and press E at the door

**The shop can be visited, by day, by night and in rain.** What hangs in the ENV_58 window goes on inside: garments, folded wool, hats, yarn. Without `?shop` the street is the same as before. Frame time is not measured.

The shop is fictional. Its room, goods, woven patterns and every size are invented. The two signs on the front were already in the game. There are no brands or prices.

![Morning, with Jerusalén open](day.jpg)

![Night and rain, WebGL 2](night.jpg)

## What is there

- **Place:** lot `n03`, X 116.6 to 129. The left window and the door belong to the shop. The bookshop window on the right stays shut.
- **Room:** 7.75 × 5.7 m under wooden beams. Wall of shelves, table, counter, rail of garments, loom, dyed skeins, dress form, rug, a shut staff door.
- **Window:** the display itself did not change. Its opaque backing is gone, so the room shows behind it. A board keeps the hats and scarves that hang from it.
- **Floor:** 2 cm over the street, with a slope through the door. The paving continues under the houses at street level and showed through otherwise.
- **From afar:** beyond 48 m the room is not drawn. A lit backing takes its place, and the front looks like the old one.
- **Switch:** one constant, `shopOpen` in `src/interiors/mode.ts`. The shop also needs the interiors to be on.

## Several places, one light

Café and shop share one light formula, one door code, one sound and one rain rule. The measures of a place are now uniforms, set to the nearest place, so a further room adds no code to any shared shader. The front of Mercaderes has two terms for the lit doorway and window, only with `?shop`.

**The café looks the same.** Five views against the base, share of pixels that differ by more than 3 of 255. People and hair move, so two runs of the base differ as well:

| | Shut | West | Counter | Door | Passage |
|---|---:|---:|---:|---:|---:|
| Day, base against itself | 0.23% | 2.27% | 0.41% | 0.74% | 1.21% |
| Day, new against base | 0.19% | 1.11% | 1.30% | 0.40% | 1.53% |
| Night, base against itself | 0.03% | 1.61% | 0.60% | 0.08% | 1.09% |
| Night, new against base | 0.28% | 2.51% | 1.29% | 0.75% | 1.23% |

At night the new build differs more than the one noise run in all five views. In an earlier night run of the same refactor the figures were 0.33, 1.92, 1.30, 0.71 and 0.32%. The pictures show no change to the eye, but this test cannot exclude a very small one. The café's shaders are 0.6% longer in total (4,710,627 to 4,738,235 characters).

## Checks

- **Default map:** shaders (136 materials), sound, geometry, collision, floors and camera have the same hashes as the base.
- **`tests/env_62.test.mjs`, 12 tests:** plan and landing, two places at once, view through glass and door, no gaps, shelves, every aisle and the way back, a person in the door, shut in, neighbours, camera, rain, bicycle.
- Full `npm test`: see the final note after merging main.

## Cost of the shop

| | |
|---|---:|
| Room | 7 meshes, 47,444 triangles, 2.2 MB of shapes |
| Leaves and backing | 3 meshes, 270 triangles |
| Mercaderes itself | 339,190 to 338,990 triangles |
| Same street view, morning | 171 to 181 draw calls, 1,746,258 to 1,793,782 triangles (room not drawn) |
| Shop code, loaded only with `?shop` | 18 kB |

## Limits

- Nobody has listened to the door of the shop. It uses the café's sounds.
- There is no shopkeeper, and nothing can be bought.
- With the door open, the camera can stand next to a leaf, which then fills a part of the picture.
- Seen from inside, the flat pieces of the window display have no back.
- Not looked at: phones, and `?sectors` with the shop.

## Next

Timing on a quiet machine, a shopkeeper, and a decision whether the shop opens for everyone.

## Repeat

```
node tasks/evidence/CORE_25/phone.mjs build DIST
node tasks/evidence/ENV_62/compare.mjs DIST_BASE DIST OUT night -- shut,10.2,-131,0 door,10.5,-128,3.14,open
node tasks/evidence/ENV_62/who.mjs DIST -- 10.3,-130.5,0 10.3,-130.5,0,400,4000
```
