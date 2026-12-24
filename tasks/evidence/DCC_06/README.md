# DCC_06 evidence • House parts modelled in Blender

23 December 2026

**The kit exists: 37 parts, each with a full and a simple version, modelled after open photographs. All seven house types can be assembled from it. Shared copies would add about 3 MB for 650 houses; separate copies would add about 380 MB.** Nothing in the game uses the kit yet. DCC_26 places it.

![Windows beside their photographs](windows.jpg)

Photographs in all pictures here: Pitxiquin, CC BY-SA 4.0. The pictures here that contain a photograph are shared under CC BY-SA 4.0. Credits: [house-parts](../../../references/house-parts/README.md), [santa-catalina](../../../references/santa-catalina/README.md), [mercaderes](../../../references/mercaderes/README.md).

- [Windows by day and at night, on both renderers](windows-light.jpg)
- [Doors and shop front](doors.jpg)
- [Pilaster, cornice, corner, iron gallery, balustrade](tops.jpg)
- [Seven fronts, today and new, simple versions, a street that climbs 8 %](fronts.jpg)

Drawn in headless Chrome on a laptop with the game's stone, wall writer and window glass, under test lights similar to the game's. **No phone was used. Frame time was not measured.**

## The parts

All metric sizes are estimated: no photograph has a scale. "Seen" is what the photograph shows. Sizes are metres. "opening" means the size of the hole a part fits; "part" its own size; "run" and "rise" are lengths repeated along the wall or upwards with `repeat()`. KB include the finish bytes the street material needs.

**First targets** were set before modelling. 23 of the 28 parts that had one ended above it, in the full version, the simple one or both. The limits in the test were raised to match, so they guard against growth but are not the original plan. Nine parts had no target ("none").

### Windows

| Part | Photograph | Size and stretch | Seen | Estimated or left out | Triangles near / far | First target | KB near / far |
|---|---|---|---|---|---:|---:|---:|
| `cage` | zela.jpg | opening 1.4 × 2.4, x 0.8–1.1, y 0.8–1.05 | Thirteen bars, six straps, crosses with curled tips on every second bar, two pairs of lobes in the middle | Depth 30 cm, bar 2 cm. Drawn narrower beside the opening than in the photograph, so that it fits the narrowest bays | 884 / 54 | 1,200 / 90 | 52.7 / 4.6 |
| `cageLoops` | library.jpg | opening 1.4 × 2.4, x 0.8–1.1, y 0.8–1.05 | Crossing pointed loops on top, a row of crosses, a row of ovals at the foot | Bar size and depth. The straps of the middle row are read off a dark picture | 926 / 54 | 1,100 / 80 | 57.2 / 4.6 |
| `grille` | catalina.jpg | opening 1.2 × 2.55, x 0.85–1.2, y 0.9–1.05 | Traced line by line over the photograph, left half, then mirrored | Strap width. Tiny leaves at some tips are left out | 1,956 / 212 | 2,000 / 120 | 109.3 / 17.6 |
| `surroundPlain` | zela.jpg | opening 1.4 × 2.4, x 0.75–1.1, y 0.9–1.1 | Strips, stepped capitals, the upper step carried across | Depths. The second cornice, higher up, is left out: it does not fit under the band of the low houses | 220 / 74 | 200 / 40 | 18.3 / 6.4 |
| `sill` | zela.jpg | opening 1.4 × 0.3, x 0.75–1.15, y 0.9–1.2 | Slab with a rounded course set back below | Depth | 36 / 16 | 60 / 12 | 3.1 / 1.4 |
| `surroundCut` | catalina.jpg | opening 1.2 × 2.55, x 0.85–1.2, y 0.9–1.05 | Two end stones, two long stones, a keystone, narrow strips, a low arch | Depths. Edges are straight, the real ones are worn | 74 / 25 | 150 / 50 | 6.2 / 2.1 |
| `sillBlocks` | catalina.jpg | opening 1.2 × 0.32, x 0.85–1.2, y 0.9–1.1 | Three separate blocks in two courses | Depth | 72 / 18 | none | 6.2 / 1.5 |
| `shutter` | zela.jpg | part 0.7 × 2.4, x 0.7–1.2, y 0.8–1.15 | Low, tall and low panel, inner moulding that turns round the corners | Depths. The photograph shows it through the bars | 362 / 50 | 200 / 2 | 26.3 / 4.3 |
| `shutterBars` | catalina.jpg | part 0.6 × 2.5, x 0.8–1.2, y 0.85–1.1 | Raised boards with thin drip strips between them | Depths and the exact heights of the boards | 168 / 26 | 120 / 2 | 14.4 / 2.2 |

### Doors and shop front

| Part | Photograph | Size and stretch | Seen | Estimated or left out | Triangles near / far | First target | KB near / far |
|---|---|---|---|---|---:|---:|---:|
| `surroundDoor` | library.jpg | opening 1.95 × 3.35, x 0.8–1.15, y 0.9–1.1 | Plain posts with a moulded head and foot. The lintel is the wall | Number of steps in the mouldings | 200 / 48 | 160 / 50 | 16.6 / 4 |
| `surroundArch` | merced.jpg | opening 2 × 1, x 0.65–1.1, y 0.65–1.05 | Three-step round band on moulded brackets | Depths | 340 / 92 | 250 / 60 | 20.2 / 5.4 |
| `keystone` | santa-catalina/moral.jpg | opening 2 × 1, x 0.65–1.1, y 0.65–1.05 | Tapered block with a raised field and a disc | Depth | 66 / 8 | 30 / 10 | 4.7 / 0.7 |
| `doorArch` | merced.jpg | part 1 × 2.36, x 0.6–1.1, y 0.9–1.15 | Round-headed panels with shoulders above square ones, each group in a frame | Heights: the real door is taller. Handles and knocker are left out | 470 / 62 | 500 / 30 | 35 / 5.3 |
| `fanlight` | merced.jpg | opening 2 × 1, x 0.65–1.1, y 0.65–1.05 | Two quarter fields with a small dark light in each | The iron inside the lights is left out | 253 / 17 | none | 18.5 / 1.2 |
| `doorPosada` | posada.jpg | part 1 × 3.1, x 0.65–1.15, y 0.9–1.12 | Two, two and two raised panels, waved strips, a light on top | The foot of the door is hidden by people. Waved strips at the sides are left out | 616 / 64 | 450 / 12 | 41.1 / 5.5 |
| `transomGrille` | posada.jpg | part 1 × 3.1, x 0.65–1.15, y 0.9–1.12 | C-scrolls and a stem | Strap width | 148 / 12 | none | 7.4 / 1 |
| `shopArch` | mercaderes/timber.jpg | opening 2.1 × 3.2, x 0.65–1.25, y 0.85–1.05 | One broad light, narrow ones beside it, strip round the arch | Depth. Lettering is left out | 238 / 74 | 250 / 60 | 18.2 / 5.7 |

### Pilaster, cornice, balustrade, corner

| Part | Photograph | Size and stretch | Seen | Estimated or left out | Triangles near / far | First target | KB near / far |
|---|---|---|---|---|---:|---:|---:|
| `pilasterShaft` | santa-catalina/ugarte.jpg | rise 0.38 × 3, x 0.85–1.2, y 0.6–1.5 | Plain white shaft | 10 cm deep | 6 / 6 | none | 0.5 / 0.5 |
| `pilasterFoot` | santa-catalina/ugarte.jpg | part 0.38 × 1, x 0.85–1.2, y 0.6–1.1 | Dark block with a rolled top | Depth | 50 / 14 | 40 / 6 | 4.1 / 1.2 |
| `pilasterCap` | santa-catalina/ugarte.jpg | part 0.38 × 0.42, x 0.85–1.2, y 0.85–1.15 | Neck ring and stepped capital | Depth of each step | 82 / 26 | 60 / 12 | 6.6 / 2.2 |
| `string` | santa-catalina/ugarte.jpg | run 3 × 0.22, x 0.6–1.5, y 0.9–1.1 | Band over the capitals | Depth | 22 / 6 | 14 / 4 | 1.7 / 0.5 |
| `triglyph` | santa-catalina/ugarte.jpg | part 0.34 × 0.45, x 0.85–1.15, y 0.9–1.1 | Block with three grooves, five pointed drops | Number of grooves on the far blocks is blurred | 131 / 22 | 80 / 10 | 10.3 / 1.9 |
| `cornice` | santa-catalina/ugarte.jpg | run 3 × 0.47, x 0.6–1.5, y 0.85–1.15 | Flat face, hollow, heavy top | Depth | 50 / 10 | 30 / 8 | 3.5 / 0.9 |
| `corniceBreak` | santa-catalina/ugarte.jpg | part 0.42 × 0.47, x 0.9–1.3, y 0.85–1.15 | The cornice steps forward over each pilaster | Step of 6 cm | 70 / 26 | 60 / – | 6 / 2.2 |
| `corniceFlat` | library.jpg | run 3 × 0.28, x 0.6–1.5, y 0.85–1.2 | Three steps under a plain parapet | Depth | 34 / 8 | none | 2.4 / 0.7 |
| `stringSteps` | santa-catalina/facades.jpg | run 3 × 0.145, x 0.6–1.5, y 0.85–1.2 | Thin stepped course | Depth | 30 / 6 | none | 2.2 / 0.5 |
| `stringBreak` | santa-catalina/facades.jpg | part 0.38 × 0.145, x 0.85–1.2, y 0.85–1.2 | The same round a pilaster | Depth | 40 / 14 | 40 / – | 3.4 / 1.2 |
| `balustrade` | santa-catalina/facades.jpg | run 1 × 0.98, x 0.8–1.25, y 0.85–1.1 | Turned balusters with two bellies and a ring, four to a metre | Profile between the rings | 452 / 110 | 420 / 50 | 23.5 / 9.5 |
| `pier` | santa-catalina/facades.jpg | part 0.38 × 1, x 0.8–1.3, y 0.85–1.1 | Plain block, stepped cap | Depth | 50 / 20 | 40 / 10 | 3.7 / 1.7 |
| `cornerWall` | santa-catalina/ugarte.jpg | rise 0.8 × 3, x 1, y 0.6–1.5 | Rounded corner between two pilasters | Radius 80 cm | 16 / 8 | 24 / – | 0.8 / 0.4 |
| `cornerFoot` | santa-catalina/ugarte.jpg | part 0.8 × 1, x 1, y 0.6–1.1 | The dark foot follows the curve | Depth | 112 / 16 | 40 / – | 5.4 / 0.9 |
| `cornerString` | santa-catalina/ugarte.jpg | part 0.8 × 0.22, x 1, y 0.9–1.1 | The band follows it | Depth | 96 / 24 | none | 4.5 / 1.3 |
| `cornerCornice` | santa-catalina/ugarte.jpg | part 0.8 × 0.47, x 1, y 0.85–1.15 | The cornice follows it | Depth | 208 / 40 | 200 / – | 8.8 / 2 |

### Iron gallery

| Part | Photograph | Size and stretch | Seen | Estimated or left out | Triangles near / far | First target | KB near / far |
|---|---|---|---|---|---:|---:|---:|
| `railWheel` | mercaderes/pierola.jpg | run 1.24 × 1, x 0.8–1.25, y 0.95–1.05 | Ring with four lobes, eight curls, narrow panel with crossing straps | Strap width. The lower corner arcs are half hidden | 538 / 126 | none | 28.2 / 10.8 |
| `galleryEdge` | mercaderes/pierola.jpg | run 3 × 0.44, x 0.6–1.5, y 0.9–1.1 | Lip, deep board, narrow boards stepping back | Depths | 26 / 8 | none | 2.2 / 0.7 |
| `galleryPost` | santa-catalina/moral.jpg | part 0.2 × 4, x 1, y 0.93–1.1 | Square foot as high as the rail, round shaft, ring, flat cap | Height. The real one is seen from below | 168 / 28 | 120 / 16 | 6.8 / 2.4 |
| `galleryEaves` | santa-catalina/moral.jpg | run 1 × 0.34, x 0.8–1.25, y 1 | Beam, rafter ends, thin roof edge | Spacing of the rafters | 32 / 12 | 16 / 6 | 2.8 / 1 |

## What 650 houses would cost

Seven study fronts, 9.6 to 11.4 m wide, in equal shares. The real mix of types was not counted.

| | Shared copies | Separate copies | Today's houses |
|---|---:|---:|---:|
| Kit geometry | 3.2 MB | 380.5 MB (474.9 with simple versions) | |
| Walls, glass and other pieces | 37.4 MB | 37.4 MB | 163.3 MB |
| Triangles if every house is full | 6.4 M | 6.4 M | 2.2 M |
| Triangles if every house is simple | 1.6 M | 1.6 M | |

- Shared: all parts once (699 KB) and 80 bytes for each of 31,107 copies. "Today" includes the walls, so compare it with the sum of the first two rows.
- One type uses 5 to 16 kinds of part. Each kind is a separate draw for each group of houses, and another in the shadow pass. The draws must be measured in DCC_26.
- The file is 304 KB, 94 KB with gzip.

| Type | Copies | Kinds | Triangles full / simple | Today's triangles |
|---|---:|---:|---:|---:|
| pilaster | 59 | 12 | 8,317 / 1,318 | 1,994 |
| sillar | 58 | 14 | 10,632 / 1,994 | 2,316 |
| weathered | 18 | 8 | 6,706 / 838 | 564 |
| iron | 55 | 16 | 10,259 / 2,131 | 2,320 |
| hostel | 56 | 13 | 10,720 / 2,016 | 1,716 |
| timber | 14 | 5 | 2,281 / 445 | 9,595 |
| stucco | 75 | 12 | 15,344 / 3,338 | 4,800 |

The timber type is without its DCC_14 balcony, which today's count includes.

## Checks

- Blender 4.5.18, two builds of each kit: equal bytes. `house` `04942221…`, 304,287 bytes. The balcony (`87cfc0a5…`, 29,493 bytes) and doorway (`9d305325…`, 70,153 bytes) are unchanged.
- `/Applications/Blender.app` was not installed. The pinned disk image was downloaded again as DCC_01 describes. Its checksum, signature and program hash match the pin.
- All unit tests, after `npm run build`: 1,247 tests, 1,240 pass, 0 fail, 0 cancelled, 7 skipped. An earlier run without a build failed four capture tests that need `dist`.
- Corner and slope were checked by eye in the study scenes. The test checks window and door widths against the rules of the house generator, for fronts 6 to 16 m wide. On the 8 % street each study house stands on one level foot. The street therefore hides the bottom of doors at the uphill end. Fitting doors to a sloping sidewalk remains the work of the house generator.

```
BLENDER_BIN=… node tools/blender/kit/build.mjs
node tasks/evidence/DCC_06/cost.mjs
node tasks/evidence/DCC_06/view.mjs NAME 'scene=windows&night&gl' 1700x900
```

## For DCC_26

- **Place:** z = 0 of a part is the wall face, which the wall writer draws at 0.02. In the study, shutters stand at −0.24, arched doors at −0.2, panelled doors at −0.26, the grille at −0.06. Leaves are placed twice. `transomGrille` goes with every `doorPosada`, `fanlight` with `doorArch`.
- **Material:** add `stoneFinish` = 255, 255, 0, `slots[…].finish`. The tint of a copy multiplies the shade in `color`.
- **Do not stretch a run over a whole wall.** The stone grain smears. Runs are 3 m long, the length after which the texture repeats. `repeat(name, metres)` gives the number of copies and their stretch.
- **`shopArch` needs a hole with a low arch.** The wall writer has only round and flat ones. In the study a flat hole leaves glass visible above the corners of the frame.
- `surroundDoor` stands on the ground: the dark foot of the wall must stop beside it.
- Windows need 1.3 m of wall between them, as in the present rules, or cages touch pilasters.
- Straps are open or flat at the back. They cast shadows in both renderers here, but must not be seen from behind.
- **A white line shows above some openings at night.** It is also in today's front in [the same picture](windows-light.jpg), so it comes from the wall and not from the kit. It is not fixed here.

## Left out

| Part | Photograph needed |
|---|---|
| Carved friezes and cast-iron railing of `moral.jpg` | Straight on, near, at the height of the balcony |
| Flat shop front, wooden or with a roller shutter | Straight on, without people or signs |
| Leafy post head of `pierola.jpg` | Close-up of one head |
| Panelled pilaster of `pierola.jpg` | Sharp and straight on |
| Raised curved top of the stucco house, pierced balcony panels of the hostel, wall lanterns | Any open one, near and straight on |

Without these, the stucco front loses its curved top and the sillar front its lanterns. DCC_26 can keep today's pieces for them.

## Differences from the photographs

- The game's stone is smoother and warmer than the worn blocks in the pictures. Edges are straight and new.
- Iron looks nearly black and thicker than in the pictures.
- The corner has a pilaster on each side of the curve, as in the photograph, but a larger radius.
- The gallery joins the railing of one house with the posts of another.
