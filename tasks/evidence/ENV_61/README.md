# ENV_61 • The café, furnished and lit

22 December 2026 · base b7f026c · add `?play&interiors` to the address, walk to the passage behind the Cathedral and press E at the door

**The café can be visited by day, by night and in rain.** The player and residents take the light of the room, warm light falls through the open door onto the paving, and the rain goes quiet when the door shuts. Without the switch the game is the same as before. Frame time is not measured yet.

The café is fictional. Its layout, dishes, pictures, lamps and every size are invented. There are no brands, prices or real menus.

![Night: residents set down for the picture, the room, the counter, the street](night.jpg)

## What is there

- **Room:** sillar walls with fine joints, a shallow vault, terracotta tiles, green panelling.
- **Furniture:** five tables with ten chairs, the same ones as in the passage. A counter with pastries, an espresso machine and a cake, a back shelf, two plants, a shut staff door.
- **Walls:** a painting of the volcano, three small pictures, two woven hangings and a chalk board with ordinary local fare. All drawn in code.
- **Chairs:** the sets of ENV_59 had 20 cm between them. They now have 75 cm or more. Every chair slides back 35 cm, even with the chair behind it pulled out too.
- **For ART_24:** the service point `cafe-service` is in front of the free end of the counter, at X 11.2, Z −129.6. The way from the door to it is clear.

## How the light works

**No real light was added.** In Three.js one more lamp is compiled into every material of the city. Here the lamps are a formula of position, added only to the room, the paving and front at the door, and people. Sky light inside is reduced in the same way.

It eases through the 1.4 m thick wall. Brightness of the player's body at night, from the street to the room, out of 255:

| Z | −124.2 | −125.0 | −125.8 | −126.6 | −127.4 | −127.8 |
|---|---:|---:|---:|---:|---:|---:|
| Door open | 82 | 90 | 81 | 96 | 109 | 112 |

The first version dropped from 129 to 20 at the door line and was redone.

## Rain and sound

![Night and rain, WebGPU above and WebGL 2 below](rain.jpg)

The floor inside stays dry. Sound was rendered offline by the game's own code and compared with the street in rain:

| Place | All | Above 2 kHz |
|---|---:|---:|
| Door open, just inside | −7 dB | −9 dB |
| Door open, middle of the room | −13 dB | −23 dB |
| Door shut, middle of the room | −19 dB | −42 dB |

The door has a latch, a dry creak and a thud. They are made in code and stand out in the levels. **Nobody has listened to them yet.**

## By day

![Morning: shut, inside, looking out](day.jpg)

## Cost

| | Before (ENV_60) | Now |
|---|---:|---:|
| Draw calls, from the street through the open door | 170 | 176 |
| Triangles, same view | 2,370,573 | 2,408,923 |
| Café code, loaded only with the switch | 12 kB | 37 kB (16 kB compressed) |
| Code everyone loads | | +1.6 kB (0.6 kB compressed) |

- The café has 39,266 triangles. 12,716 of them are tables and crockery drawn from the passage's own buffers.
- Graphics memory, calculated: 1.1 MB of shapes and about 4.6 MB of pictures and tiles.
- In rain, the mirror of the wet paving is no longer drawn from inside unless the open door is in view. Beside the counter that is 99 draw calls instead of 183.
- **Frame time and a real phone are pending.**

## Checks

- **Ordinary map unchanged:** 136 material shaders at night in rain (WebGPU) and the full sound trace have the same hash as the base. So do streets, passage, fronts, collision, floors and camera.
- **Pictures:** 13 views each by day, at night, and at night in rain on WebGPU and WebGL 2. No leaks, floating objects or console errors seen.
- **With `?jerusalen` and with `?sectors`:** the same 13 views once each, without errors. The café is not part of the memory budget of `?sectors`.
- **Real use:** ENV_60's run with keys, touch in landscape, a bicycle and a reload passes on both renderers.
- **Tests:** the type check is clean. `npm test` ran once: 1,032 tests, 1,021 passed, 4 failed, 7 skipped. Two failures were real: two source files could no longer be loaded on their own. Both are fixed. The other two were browser sessions, one that never became ready and one with an outdated Vite cache, while files were being edited. All four files pass when run again alone, and so do ENV_59, ENV_60, ENV_69 and the nine new tests. The full run was not repeated after the fix.

## Limits

- Only people and the room take the lamplight. A bicycle or other object brought inside would stay dark.
- Lamps cast no moving shadows. The shade under furniture is calculated once, and the player has a soft spot at the feet.
- Residents have no way in yet. The two in the picture were set down for it.
- Chairs do not move yet; the space for it is tested.
- Close to the counter the camera looks steeply down on the player, as in other tight places.

**Next step:** Rodrigo looks at the room and listens to the door. Then measure frame time on a phone, and give ART_24 the service point.

## Repeat

```
node tasks/evidence/CORE_25/phone.mjs build DIST
node tasks/evidence/ENV_61/look.mjs DIST OUT night rain ease
node tasks/evidence/ENV_61/same.mjs DIST CHECKOUT
node tasks/evidence/ENV_61/sound.mjs
node tasks/evidence/ENV_61/cost.mjs
```
