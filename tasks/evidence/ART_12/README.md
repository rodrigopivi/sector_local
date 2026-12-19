# ART_12 • Plaza ambience

18 December 2026. [Listen to an 18-second stereo demonstration](plaza.wav). This is a scripted listening comparison of the game synthesis at 80% with quick position changes. The in-game default is 55%.

| Seconds | What to listen for |
| --- | --- |
| 0–3 | Street murmur, then a flock takes off on the right |
| 3–5 | Water on the right, first bell on the left |
| 5–10 | Near the tower, a second bell with a lower pitch |
| 10–13 | Muffled exterior sound inside the nave |
| 13–16 | Back outdoors with rain |
| 16–18 | Mute |

The water has a broad rushing layer and lighter droplets. The two bell notes stand apart from the background, with a clear decaying tail. The murmur is intentionally indistinct. The rain and spray both have a hiss, distinguished by the localized fountain and the wider pattering rain. The wing sound is a short rhythmic approximation. No voice lines or real bell schedule are implied.

## Origin and delivery

All audio is original procedural synthesis in [ambience.ts](../../../src/ambience.ts), including noise, formants, strikes and wing envelopes. No samples, imported music, third-party audio, royalties or audio attribution requirements. The WAV is a local review render from that source and is excluded from the game. Source and preview follow the project's rights. The placement on the Cathedral's west side, pitches, timing, falloff and indoor attenuation are artistic estimates.

Dedicated audio asset transfer is **0 bytes**. Against UI_02 the production entry grew from 1154.64 to 1159.65 kB (365.85 to 368.43 kB gzip). The lazy rain chunk grew from 7.61 to 7.76 kB (3.73 to 3.78 kB gzip). During each production check there were 21 distinct local URLs, no external requests and no extra URLs at audio start.

## Results and reproduction

Headless Chrome, dawn at spawn, low texture setting. Desktop WebGPU 1280 × 720 and emulated touch WebGL 2 390 × 844. The live analyser detected sound after a trusted gesture, a stopped audio clock through pause, zero amplitude after mute and reload, and restored output at 100%. No context existed before input. Median frame intervals over 1.25 seconds held at 16.7 / 33.3 ms, with 211 / 134 median draws as in UI_02. Median frame CPU was 3.8 / 4.6 ms. These samples exclude audio thread cost and do not establish physical phone performance.

[Desktop before](../UI_02/after-desktop.jpg) · [After](after-desktop.jpg) · [Touch before](../UI_02/after-phone.jpg) · [After](after-phone.jpg) · [Landscape](landscape-phone.jpg). The new volume slider and percentage sit between sensitivity and resolution. The taller panel fits both orientations with the resume action visible, including 844 × 390.

The [offline per-second measurements](levels.json) give time, left and right RMS, and peak. Peak stayed below 0.29 and the last second was silent. Run from the repository root.

```sh
mkdir -p qa-output/ART_12
npm run build
node --test tests/ambience.test.mjs tests/settings.test.mjs
node tasks/evidence/ART_12/check.mjs
node tasks/evidence/ART_12/render.mjs
```

The render writes stereo signed 16-bit little-endian PCM at 24 kHz and the meter data to qa-output/ART_12.
