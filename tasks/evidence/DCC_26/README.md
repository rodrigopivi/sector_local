# DCC_26 evidence • The Blender house parts on the generated houses

24 December 2026

**All seven house types on every generated street, and the northern pilot, now use the DCC_06 parts as shared copies. No house has two faces in the same place any more (612 of 648 did), and the white line above openings at night is gone. On the phone lap triangles are level with before, geometry memory is lower and frame time is the same. There is one more draw.** `?kit=off` draws the older houses.

![Four types: photograph, before, after](types-1.jpg)

- [The other three types](types-2.jpg)
- [Night and rain, before and after, WebGL 2](night-rain-webgl.jpg)
- [The new houses by day on WebGL 2 and on a rainy night on WebGPU](renderers.jpg)
- [Three streets, before and after](streets.jpg)
- [Full parts at 11 m and simple ones at 13 m](distance.jpg)

Photographs: Pitxiquin, CC BY-SA 4.0. Pictures that contain a photograph are shared under CC BY-SA 4.0. Credits: [santa-catalina](../../../references/santa-catalina/README.md), [mercaderes](../../../references/mercaderes/README.md).

Everything was measured in headless Chrome on a laptop. **No phone was used.** Phone settings are an emulated phone screen with low quality.

## Cost

The lap of CORE_39 through all streets, phone settings, one run each. "Before" is `main` without this card.

| | WebGPU before | WebGPU after | WebGL 2 before | WebGL 2 after |
|---|---:|---:|---:|---:|
| Triangles, median (million) | 2.97 | 2.98 | 2.96 | 2.97 |
| Triangles, 95th percentile (million) | 5.99 | 6.03 | 5.98 | 6.02 |
| Draws, median / 95th percentile | 213 / 386 | 214 / 387 | 212 / 382 | 213 / 383 |
| Frame, median / 99th percentile (ms) | 33.3 / 39.9 | 33.3 / 39.9 | 33.3 / 39.8 | 33.3 / 40.5 |
| Slowest frame (ms), frames over 100 ms | 50, 0 | 45, 0 | 314, 2 | 386, 6 |
| Geometry on the card at start / peak / end (MB) | 189 / 256 / 242 | 188 / 245 / 235 | 183 / 247 / 233 | 181 / 240 / 227 |

The slow WebGL 2 frames are not steady: two laps after the change had 6 and 7 frames over 100 ms while other work ran on the same laptop, and a third had none, with 56 ms as the slowest. The two laps before the change had 2 and 1, with 340 ms as the slowest.

Frames are capped at 30 a second here, so the frame time only shows that nothing broke that limit.

**The lap counts vertex data, not pictures, and part of the houses moved into pictures.** They hold 4.6 MB (copies 3.7, parts 0.9, doorsteps 0.1), against 0.5 MB before. With them, WebGPU stands at:

| MB | Before | After |
|---|---:|---:|
| Start | 189.5 | 192.6 |
| Peak | 256.5 | 249.6 |
| End | 242.5 | 239.6 |
| All geometry built in the page at start, before any is released | 295.0 | 288.7 |

So the start is about 3 MB higher on the card, because the copies of every street go there at once. Peak, end and the page are lower. The extra draw is the parts of the northern pilot, which used to be baked into its walls.

## When a house shows which parts

Each house decides for itself, by the distance from the player's eye to its box:

| Distance | Shows |
|---|---|
| up to 12 m | full parts |
| 12 to 50 m | the simple version of each part |
| over 50 m | simple parts, without pieces under 25 cm in every direction |

It takes 1.5 m of walking back before a house changes again, so it does not switch to and fro. Shadows use the choice made for the player. The turned bars, cut board and doors of DCC_14 and DCC_15 had no simple version; they have one now. It is what brought the triangles back to the old level: the first try, full parts to 16 m without those, was 5 % over.

## Faces in the same place

[overlap.mjs](overlap.mjs) looks for faces within 8 mm of one another that face the same way, differ in colour or finish, share at least 6 cm² and can be seen from the street within 30 m. Same check on both versions, one house at a time:

| | Before | After, full parts | After, simple parts |
|---|---:|---:|---:|
| Houses with a fault, of 648 | 612 | 0 | 0 |
| Places | 13,507 | 0 | 0 |
| Area (m²) | 893 | 0 | 0 |

What it found, largest first:

- The boarded ceiling of the timber balcony, 5 to 7 mm from the roof above it: 839 m².
- **The dark base.** Pilasters of the first houses stood 3 mm behind its face: 23 m².
- Timber door frames in the plane of the wall's edge: 15 m².
- Labels on books and jars, gallery posts and rails, stone blocks beside doors, 0 to 7.5 mm.
- Window cross-bars, 4 mm apart.
- In the kit itself: the dark lights of `doorPosada` and `fanlight` and the far `triglyph` lay 2 to 5 mm before their board. They are moved forward when read; the Blender file is unchanged.

Between neighbours, lamps and corners a few places remain, under 0.2 m² on each street and none over 4 dm². The test holds them there.

The white line at night came from tall courses above openings. A number that fades down the stone passed through the values that mean lamp, wood and iron. The fade now stops half a metre down.

**Still there, outside the files of this card:** the enclosure walls and climbs of Simón Bolívar and its cross streets (about 9 m²), and the 4 mm window cross-bars of the shared `opening()` in `src/sanFrancisco/frontages.ts`, which San Francisco's fronts and `?kit=off` still use.

## What stays as it was

Lots, widths, wall heights, floors, bays, door positions, colours, lamps, signs, lit windows and collision. Also these pieces, for which the kit has none: goods on shelves, flat shop fronts and their boards, wall lanterns, the balconies of the hostel, the raised curve of the stucco front, the terrace rail, the DCC_14 balcony and the DCC_15 doorways. The friezes of `moral.jpg` are not drawn. The 122 "first" houses are not one of the seven types and only had their faults fixed.

New: arches are cut clean instead of in steps. Of the dark windows every other one has closed shutters. The upper windows of the stucco front are closed with white shutters, as in the photograph. Timber shops have an iron arched front with the goods behind it.

## Mercaderes moves too

Mercaderes is drawn by the same wall writer, so its fronts get the same corrections. Three tests compare its buffers with a pinned copy from GEN_02 and fail until that copy is made again: `gen_02`, `gen_06` and `gen_32`. Its lots, lights, collision and floor are equal; only vertex buffers and triangle counts differ (339,190 to 338,746 triangles). [repin.mjs](repin.mjs) writes the new copy; with it all three pass. It is not part of this change, because the file belongs to GEN_02.

## Limits

- The pilaster shaft is plain, as in the photograph; the older one had flutes.
- Kit sizes are estimates, see [DCC_06](../DCC_06/README.md).
- Pictures were looked at by eye. Flicker in motion was not filmed; the check is geometric.
- Room for growth: 524,288 copies (108,429 used), 1,134 pieces of parts, 8,192 pairs of doorstep and direction (691 used). The game stops with a clear message if a later card fills one.

## Run it again

```sh
node --test tests/dcc_26.test.mjs
node tasks/evidence/DCC_26/houses.mjs '' 20 '' near      # or far; QUERY LINES TYPE LEVEL
node tasks/evidence/DCC_26/city.mjs near                 # whole streets with their walls
node tasks/evidence/CORE_25/phone.mjs build "$PWD/qa-output/DCC_26/dist"
node tasks/evidence/CORE_39/lap.mjs qa-output/DCC_26/dist bolivar moral agustin cruz bolognesi marina
node tasks/evidence/DCC_26/shots.mjs qa-output/DCC_26/dist qa-output/DCC_26/day
node tasks/evidence/DCC_26/shots.mjs qa-output/DCC_26/dist qa-output/DCC_26/night webgl night rain
```

[sheet.mjs](sheet.mjs) puts pictures side by side.
