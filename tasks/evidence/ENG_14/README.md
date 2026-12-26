# ENG_14 — Compute shaders for rain

25 December 2026, at `6ef252f`. **Rejected without building a prototype: there is almost nothing to win.** The game's drops already fall in the vertex shader. The processor only fills a square of 16 m with drops when the player comes near (CORE_37), in small steps.

[rain.mjs](rain.mjs) measured the plaza dry, in rain, and in rain with the drops hidden. Three rounds in changing order, 4 s each. Laptop (Apple M4 Max), Chrome 159 headless, 1440 × 900 at twice the pixels, High. Medians per frame, 95th percentile in brackets:

| WebGPU | Graphics chip, ms | Work of the processor, ms |
|---|---:|---:|
| Standing, dry | 7.1 (9.4) | 3.7 (4.8) |
| Standing, rain without drops | 6.9 (9.6) | 4.7 (6.0) |
| Standing, rain | 7.0 (9.1) | 5.0 (6.2) |
| Walking, dry | 8.3 (10.3) | 5.2 (5.9) |
| Walking, rain without drops | 9.4 (11.5) | 7.3 (10.1) |
| Walking, rain | 9.6 (12.0) | 6.6 (10.7) |

On WebGL 2 the work is 3.5, 3.5 and 3.9 ms standing and 5.1, 5.2 and 5.1 ms walking. The time of the chip cannot be read there.

- The drops take 0.1 to 0.2 ms of the chip, less than the noise. A compute shader could win only a part of that, and WebGL 2 would still need today's way.
- What rain costs on WebGPU is there without the drops too: about 1 ms of the processor standing and 1.4 to 2 walking, and about 1 ms of the chip walking. It must be the wet, reflecting ground. Why the processor pays for it on WebGPU and not on WebGL 2 was not looked into.

Look at compute shaders again when something with many moving points needs the result of the last frame, such as smoke or water that reacts. Battery and phones were not measured, and no code changed, so npm test was not run for this card.
