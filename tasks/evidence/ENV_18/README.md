# Weather and street exits · 14 December 2026

[Comparison gallery](index.html) · [Earlier rain study](../FX_04/README.md) · [Photo 417](../../../references/417.jpg)

The first eight comparisons per renderer use the pre-change 5da94a1 build with identical study cameras. The last four compare the revised dry and wet scene in each supported preset. The Noche button and three additional presets share one rain state. Amanecer clears it. Rain still loads on demand.

The paving and palms are easier to distinguish under cool sky light. The Cathedral and warm lanterns remain the main highlights, as in the evening reference. The photograph does not establish exact exposure or rainy colors. Wet WebGPU paving reflects the Cathedral. WebGL 2 uses the cheaper lamp and environment approximation.

Two rows of portable red and white rails close the streets at each corner. These are gameplay boundaries, not surveyed street furniture. The tour checks each route step against the same footprints used to position the panels. CORE_03 still needs to connect them to free walking, gravity and jumping. The covered walks and route to the Cathedral remain open.

Run `npm test` then `node tools/check-streets.mjs --weather` with local Chrome. Use WEATHER_DIR for a fresh output folder. The --baseline option skips the new rain modes on the old build. Open `/?weatherAudit` for the four extra corner cameras.

## Cost

Headless Chrome at 1280 × 720 with reduced motion. Compare the eight common views, using the median of each view's 12 timed callbacks after discarding three. First-frame transfer excludes the on-demand rain module. Individual route.json files include browser, assets, timings, draw calls and errors. Hardware frame rates remain unverified.

| Renderer | CPU before → after (ms) | Interval before → after (ms) | Added draws | Transfer change (bytes) |
| --- | --- | --- | --- | --- |
| WebGPU | 3.15 → 4.20 | 49.90 → 50.00 | 2–8 | 653 |
| WebGL 2 | 1.95 → 4.25 | 49.45 → 49.95 | 2–4 | 653 |
