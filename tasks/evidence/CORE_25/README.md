# CORE_25 evidence — the owner's iPhone 14, before any change

2026-12-22, game code at `b1055cf`. iPhone 14, Chrome for iOS (WebKit), landscape, on battery, on the local network. The owner held the phone. These are the first phone measurements of the project. Nothing in the game was changed.

`phone.mjs` builds the game with measuring hooks and serves it. `probe.js` measures on the phone and sends results every few seconds. `iphone14.jsonl` holds what arrived. Four runs move the camera by themselves, then the owner played for three minutes, on foot and by bicycle, in the plaza and Mercaderes.

## What the owner reported

About 5 fps at the very start. In play sometimes about 10 fps, sometimes about 25. The picture is blurry and pixelated, a little better with higher quality. The phone got a bit warmer.

## Automatic runs, low tier

| Run | Picture | Still | Turning | Moving |
|---|---|---|---|---|
| WebGPU, 30 fps limit | 729×328 | 30.0 fps | 23.4 | 24.9 |
| WebGPU, 60 fps limit | 729×328 | 46.3 | 28.8 | 27.3 |
| WebGPU, 60 fps limit, 60% resolution | 437×196 | 41.6 | 25.8 | 24.9 |
| WebGL 2, 60 fps limit | 729×328 | 21.8 | 19.6 | 19.1 |

Without people the second run moved at 28.7 fps instead of 27.3.

## The owner's three minutes

13 to 30 fps in ten-second averages, leaving out one spell in which a quality change stopped the picture for 7.8 s. The 95th percentile frame took 59 to 149 ms after the first ten seconds. The slowest stretches were on Mercaderes and back into the plaza, with up to 740 draws and 11.7 million triangles.

## What it means

1. **The processor is the limit, not the pixels.** With 64% fewer pixels the game was no faster. While moving, script takes 28 to 31 ms of a median frame and 70 to 80 ms of a slow one. The time until the GPU is done is only a few ms longer.
2. **Shadows cause most of that.** Whenever the camera moves, all three sun shadow maps are drawn again. `shadow.mjs`, on the laptop, counts 594 objects for shadows and 163 for the view itself in one moving frame, and almost none for shadows in a still one. On the phone, script time goes from 13 ms still to 28 ms moving.
3. **The blur is a setting.** The low tier draws one pixel per CSS pixel: 729×328 on a screen of 2532×1170. By point 1 there is room for more. The owner's session at 1458×656 was not clearly slower at the same places, but that is an observation during free play, not a controlled run.
4. **Loading is slow.** Play begins after 16 to 21 s, and the crowd is complete after 33 to 39 s. The game runs at 6 to 8 fps in between. WebGL 2 needs 51 s and 69 s.
5. **Memory is high.** The game asks for 575 to 715 MB of GPU memory on WebGPU, an estimate from the sizes of textures and buffers. Run 2 once began again after 27 s of loading without the usual goodbye from the page. That fits iOS closing the page for lack of memory, but it is not proven.

## Limits

- One phone, one session, no repeat. Heat over ten minutes was not measured. The owner felt it get a bit warmer in about ten minutes of use.
- Run 1 was started three times. One early start reported a lost graphics device, 18 s in.
- Script time includes waiting inside graphics calls.
- Files came over local Wi-Fi without compression: 23 MB. Loading over the internet will be slower.
- Touch controls were not assessed.
