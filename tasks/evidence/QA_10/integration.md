# QA_10 · Integrated startup baseline

14 December 2026 · [Combined report](runs/integrated/startup-budget.json) · [Iris’s original measurements and method](README.md)

Iris’s tested commit 0dd75c8 merged into a5f7d45 as 9d95964. The original matrices used beff47d. Only tests and evidence changed between beff47d and 0dd75c8. Use 9d95964 as the enhanced scene baseline for ART_03.

Run `STARTUP_DIR=qa-output/QA_10/integrated node tools/startup-budget.mjs` separately from browser tests. The combined run used headless Chrome 159.0.8154.59 on macOS arm64, a local Vite production preview and four fresh contexts. All four loaded the requested renderer and responded to Tarde. These timings are local observations. Production network conditions and physical phones remain unmeasured.

| Scenario | First control | Cold transfer | Margin below 30,000,000 bytes |
| --- | ---: | ---: | ---: |
| WebGPU 1280 × 720 | 2,088 ms | 26,463,317 | 3,536,683 |
| WebGPU 800 × 450 | 2,200 ms | 26,463,317 | 3,536,683 |
| WebGL 2 1280 × 720 | 3,850 ms | 26,463,317 | 3,536,683 |
| WebGL 2 800 × 450 | 3,599 ms | 26,463,317 | 3,536,683 |

All 16 cold requests finished before first control with no cache hits, duplicates or failures. The main script accounts for the entire 1,617-byte increase since the original report. Decoded bodies totaled 28,531,266 bytes. The estimated transfer without content encoding was 28,536,379 bytes, leaving 1,463,621 bytes. The full distribution totaled 28,546,597 bytes.

The initial view stayed dry. After first control no scenery streamed during the observation window. Rain loaded only on Lluvia (2,616 bytes). The study used a warm cache (7,886 bytes) and reloading the plaza transferred 2,774 bytes.

## Decisions

- ART_03 should compare the three cobblestone maps first. Together they cost 12,039,885 bytes, or 45.5% of startup. Check the paving at walking height and in rain before changing formats. Keep track of which scenery can arrive later.
- CORE_05 owns loading progress, retry and responsiveness while scenery streams. Text stage labels currently give no quantitative progress.
- REL_01 should verify compression, cache revalidation and update behavior on the deployment host. The preview server alone cannot establish production behavior.
