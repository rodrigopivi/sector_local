# CORE_27 evidence — kept distant shadows and a sharper phone picture

2026-12-22. Everything here applies to devices with a coarse pointer. Laptop results come from headless Chrome on a Mac posing as an iPhone 14. They are not phone results. The phone test by the owner is pending.

## What changed

- `src/shadowHold.ts`: the nearest of the three sun shadow maps is drawn in every frame in which the camera moves. The middle and far ones are kept until the view leaves the box they were drawn for, or for 8 and 30 moving frames at most. When the camera stops, they catch up one a frame.
- Phones draw two pixels per CSS pixel instead of one, on every quality tier. The resolution setting still lowers it.
- Phones no longer smooth the edges of the canvas itself. The city is drawn to a texture without it and copied, so it cost 33 MB for nothing.

On other devices the same maps are drawn in the same frames as before, with the same pixels.

## Kept against redrawn

`compare.mjs … pictures` takes 12 moments at each of three places while the camera walks and turns, then draws every shadow map again for the same moment.

| Place | Pixels off by more than 24 of 255, worst, WebGPU | WebGL 2 |
|---|---|---|
| Plaza | 0.171% | 0.172% |
| Corner | 0.001% | 0.001% |
| Mercaderes | 0% | 0% |

The first version of this check compared nothing, because Three draws a shadow map once per animation frame. It now steps the frame counter and counts the maps drawn.

## Time and memory

`compare.mjs … cost`, WebGPU, processor slowed four times, eight seconds a place. Milliseconds in `lighting.render`. Last of three runs each. The runs before it gave the same picture, though the very first old run was slower (32 to 36 ms).

| Place | Before, 750×340 | After, 1500×680 |
|---|---|---|
| Plaza | 26.0 median, 31.1 p95 | 12.4, 21.4 |
| Corner | 26.1, 32.1 | 12.0, 22.0 |
| Mercaderes | 24.4, 37.1 | 11.5, 24.0 |

Graphics memory, estimated from the sizes of textures and buffers: about 587 MB before, 627 MB with the sharper picture, 591 MB without canvas smoothing. The last figure was taken after 8 s in the plaza, the others along the three places, so they are not strictly alike.

## Tests

- `tests/core_27.test.mjs`: 6 pass. One turns the camera at about 60° a second for 300 frames and checks that every kept map covers the view. The maps are drawn 300, 50 and 39 times instead of 300 each.
- Browser tests with two files at a time: 59 of 61. The two failures were in riding on WebGL 2 (a frame interval, passed twice alone) and in the debug menu (geometry count).
- The debug menu test also failed in one of five runs on main without this change. Three residents who arrive late (GEN_53) can change its count while it measures. It is not fixed here.

## Limits

- Shadows of cars beyond the nearest layer can lag by up to 30 moving frames.
- Phones, heat and memory on a real device are not measured yet.
- The desktop was checked by the browser tests and by reading the code path, not by a new timing run.
