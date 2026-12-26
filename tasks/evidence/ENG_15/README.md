# ENG_15 — Own WASM

25 December 2026, at `6ef252f`. **Rejected: no calculation is left that is worth a second language.**

The profile of ENG_01 again, one round of 8 s per scene, both renderers, laptop (Apple M4 Max), High. A frame may take 16.7 ms.

| | Work per frame | Drawing (Three) | People, 271 | Largest function of our own |
|---|---:|---:|---:|---|
| Standing, plaza | 3.7 ms | 1.76 | 1.31 | spray of the fountain, 0.20 |
| Walking, plaza | 5.1 ms | 3.13 | 1.28 | spray of the fountain, 0.17 |
| Standing, Jerusalén | 3.5 ms | 1.56 | 1.33 | spray of the fountain, 0.20 |
| Walking, Jerusalén | 4.1 ms | 1.98 | 1.47 | spray of the fountain, 0.19 |
| Riding, plaza | 4.4 ms | 2.51 | 1.19 | spray of the fountain, 0.20 |

These are WebGPU; WebGL 2 is the same within 0.5 ms ([own.json](own.json)).

- The time of the people is spread over dozens of small functions, none above 0.1 ms. Each call into WASM and each copy of data would eat what it wins.
- Half of the rest is Three building the draw calls. WASM cannot do that for it.
- The spray is better not calculated where nobody sees it. That is CORE_52.
- The trials with maintained native libraries on this roadmap ended the same way. meshoptimizer, for one, was rejected in [ENG_07](../ENG_07/README.md).

Compared on paper only: no own WASM was written, because the first condition of the card, a remaining hotspot, does not hold. Open the question again if a single calculation takes more than about 1 ms per frame, on a phone too. Phones were not measured, and no code changed, so npm test was not run for this card.
