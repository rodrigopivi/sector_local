# QA_10 · Cold startup transfer · 14 December 2026

Owner iris. Base `1694ac8`. The reports below were produced by the tool at `beff47d` with a clean tracked tree; the final test commit changes only the test file. Measured on one Mac (Apple M4 Max, WebGPU adapter `apple / metal-3`) in headless Google Chrome 159.0.8154.59 driven by Playwright, against `vite preview` on 127.0.0.1. These are loopback measurements on one machine: byte counts carry over to other hosts only if the server compresses and caches the same way, and timings say nothing about real networks.

## Summary

A cold load of the plaza transfers **26,461,700 bytes (26.46 MB) through the first usable control**, 3.54 MB under the 30,000,000-byte target. The figure is identical across WebGPU and WebGL 2, desktop and compact, and two consecutive matrices. Every one of the 16 requests completes before the first control, so nothing is in flight and nothing streams afterwards. The rain module (2,209 bytes) loads only when Lluvia is pressed. Without HTTP compression, the same requests would cost 28,532,431 bytes, a 1.47 MB margin.

| Scenario | Renderer | Viewport | First control | Requests | Through control | Conservative | Warm reload |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WebGPU desktop | WebGPU, apple / metal-3 | 1280 × 720 | 2,069 ms | 16 | 26,461,700 | 26,461,700 | 2,774 |
| WebGPU compact | WebGPU, apple / metal-3 | 800 × 450 | 2,068 ms | 16 | 26,461,700 | 26,461,700 | 2,774 |
| WebGL 2 desktop | ANGLE Metal, Apple M4 Max | 1280 × 720 | 3,606 ms | 16 | 26,461,700 | 26,461,700 | 2,774 |
| WebGL 2 compact | ANGLE Metal, Apple M4 Max | 800 × 450 | 3,632 ms | 16 | 26,461,700 | 26,461,700 | 2,774 |

Times are from the first request in run A. All downloads finish by about 0.35 s; the rest of the wait before first control is scene construction, texture decode and the first draw. WebGL 2 is forced by removing `navigator.gpu`, as the existing tests do.

## Command

```sh
node tools/startup-budget.mjs
```

The tool builds the app with a Vite manifest into `qa-output/QA_10/report/dist`, serves it with `vite preview` and writes `qa-output/QA_10/report/startup-budget.json`. It exits 1 when any cold run reaches the limit, when a request fails or returns 4xx/5xx, when a cold request comes from cache, when the rain module loads before Lluvia or when the page logs an error.

| Variable | Effect |
| --- | --- |
| `STARTUP_DIR` | Output folder (default `qa-output/QA_10/report`) |
| `STARTUP_DIST` | Measure an existing build instead of building one, e.g. ART_03's optimized output |
| `STARTUP_LIMIT` | Gate in bytes (default 30000000) |
| `STARTUP_SCENARIOS` | Comma-separated subset of `WebGPU desktop`, `WebGPU compact`, `WebGL 2 desktop`, `WebGL 2 compact` |

## Method

- **Fresh context.** Each scenario opens a new browser context (no shared cache or storage), calls `Network.clearBrowserCache`, blocks service workers and keeps the cache enabled. The tool fails if any cold request reports a memory, disk, prefetch or service-worker cache hit; all 16 report wire status 200.
- **First usable control.** An init script watches the DOM with a `MutationObserver`. It records the first moment when the canvas carries `data-backend` (set right after the first frame is drawn), the Vista select has options and is enabled, and every Iluminación button is present, enabled and visible. The tool then clicks Tarde and waits for `aria-pressed="true"`; this took 41–53 ms in every scenario. The footer status timeline is saved too: `Preparando escena…`, `Cargando la plaza…` at about 0.1 s, then `Maqueta · WebGPU` or `Maqueta · WebGL 2` at first control.
- **Bytes.** Chrome's DevTools protocol reports every request. *Transfer* is `loadingFinished.encodedDataLength`: response headers plus body as received. Request headers are not counted. *Decoded* is the sum of `dataReceived.dataLength`, the body after content decoding. *MB* means 1,000,000 bytes; the gate uses this stricter reading of the brief's "30 MB".
- **In-flight requests.** Page and protocol clocks are joined through the document request's wall time. A request sent before the marker that has not finished is *in flight*. `throughControl` adds the bytes it had already received (headers, then body chunks by timestamp). `throughControlConservative` charges it in full, and the gate uses that. They are equal on this build because nothing is in flight.
- **Phases after control.** The tool waits until the network has been quiet for 2.5 s, presses Lluvia, follows the `Estudio →` link and reloads the plaza in the same context. Requests are assigned to a phase by send time. Phases are `cold`, `cold:afterControl`, `rain`, `study`, `warm` and `warm:afterControl`.

## Where the bytes go

| | Bytes |
| --- | --- |
| Distribution (`dist`, 19 files) | 28,541,854 |
| Decoded through control (16 requests) | 28,527,318 |
| Not requested at startup: `sunrise-*.js` 10,588, `rain-*.js` 3,590, `terrain.txt` 358 | 14,536 |
| Saved by gzip on the script, stylesheet and HDR | −2,070,731 |
| Response headers | +5,113 |
| **Transferred through control** | **26,461,700** |

`vite preview` gzips JavaScript, CSS and the `.hdr`, and serves images, `index.html` and everything else uncompressed. By category through control:

| Category | Requests | Transfer | Decoded |
| --- | --- | --- | --- |
| Images (JPEG and PNG textures) | 12 | 21,463,158 | 21,459,275 |
| Environment (Radiance HDR) | 1 | 4,727,090 | 6,149,550 |
| Script | 1 | 268,951 | 914,819 |
| Style | 1 | 1,478 | 2,901 |
| Document | 1 | 1,023 | 773 |

## Late and repeated downloads

| Phase | Requests | Transfer | Contents |
| --- | --- | --- | --- |
| After control, before any input | 0 | 0 | Nothing streams after first control |
| Rain (Lluvia after Tarde) | 1 | 2,209 | `rain-*.js`, 3,590 decoded; enabled after 57–1,193 ms |
| Study route (`?sunrise`, warm cache) | 11 | 7,888 | The page 1,023, `sunrise-*.js` 5,298 and 9 revalidations |
| Warm reload of the plaza | 16 | 2,774 | All 16 revalidated with 304 |

No URL is requested twice during the cold load. The only repeats are the later revalidations. `vite preview` sends `Cache-Control: no-cache` even for content-hashed assets, so a warm visit makes 16 conditional round trips instead of reading from cache. On the study route, the bronze textures, ridges and vegetation are not requested.

## Ranked candidates for ART_03

Ranked by bytes on the wire through first control. Brotli figures are measured at quality 11 on the built file. The format notes are leads only: no other format was tested.

| Rank | File (source) | Transfer | Share | Measured note | Lead |
| --- | --- | --- | --- | --- | --- |
| 1 | `assets/lighting/kiara_1_dawn_2k.hdr` | 4,727,090 | 17.9% | gzip; Brotli would save 650,903 | Loaded by `src/fountain.ts` for the bronze. Review resolution, prefiltering or a compressed HDR format |
| 2–4 | `square_cobblestone_{diff,nor_gl,arm}_2k.jpg` | 12,039,885 | 45.5% | Already JPEG; compression saves ≤ 65,330 | Largest group. Review resolution or a GPU-compressed format |
| 5–10 | `textures/bronze/{arm,nor_gl,diff}.png` | 4,308,046 | 16.3% | Lossless PNG; compression saves nothing | Fountain only. A lossy or GPU-compressed format may be much smaller |
| 5–10 | `textures/sillar/{nor_gl,diff,arm}.png` | 3,637,485 | 13.7% | Lossless PNG; compression saves nothing | As above |
| 11 | `assets/terrain/ridges.png` | 624,012 | 2.4% | Brotli would save 44,631 | Skyline panorama |
| 12–13 | `assets/runtime/{grass,bark}.jpg` | 853,730 | 3.2% | Already JPEG | Gardens |
| 14 | `index-*.js` (Three.js and app) | 268,951 | 1.0% | gzip; Brotli would save 51,648 | Split rarely used code if needed |

The per-file list, including Brotli and gzip sizes, is in `startup-budget.json` under `candidates`. Two observations fall outside compression and are for the coordinator:

- The brief asks for a loading screen with progress and for the rest to stream. All 26.46 MB load before the first control, and the footer shows text stages only, not byte progress.
- Hosting decides about 2.07 MB of compression savings and the warm-visit revalidations. If production hosting skips compression, the margin falls to 1.47 MB.

## Acceptance

| Criterion | Result |
| --- | --- |
| Fresh context, production preview, first usable control defined and verified | Yes. Definition in the report; Tarde click confirmed in every scenario |
| Commit, renderer, viewport, cache conditions, requests and bytes by type | `runs/*/startup-budget.json`: `commit`, `dirty`, `runs[].renderer`, `viewport`, `cache`, `requests[]`, `phases.cold.byCategory` |
| Compared with the 30 MB target | 26,461,700 < 30,000,000 in all 8 scenario runs |
| Transfer vs decoded vs dist explained | See *Where the bytes go* |
| Late downloads listed separately, including rain | See *Late and repeated downloads*. Rain only in the `rain` phase |
| Aggregation tested with a repeated request and a late resource | `tests/startup-budget.test.mjs`. A synthetic case, and a fixture page in Chrome with a repeated no-store request, a response in flight at first control, a request after control and an on-demand module |
| Gate fails over budget | `STARTUP_LIMIT=20000000` exits 1 with `Over budget: 26461700 >= 20000000` |
| Command, machine-readable output, ranked candidates | Above; `runs/a`, `runs/b` |

## Files

- `runs/a/startup-budget.json`, `runs/b/startup-budget.json`: the two consecutive full matrices on `beff47d`.
- `runs/limit.txt`: the forced over-budget run.
- `tests.md`: test-suite runs, including flaky browser tests outside QA_10 under extra GPU load.

## Limits

- Loopback server, one machine, headless Chrome only. No throttling, so the timings mean nothing for real networks.
- `vite preview` is the server. Production hosting may compress, cache and use HTTP/2 or HTTP/3 differently. Header bytes depend on the server; they total 5,113 bytes here.
- Upload bytes and TLS overhead are not counted.
- The study route was measured with a warm cache after the plaza, not on its own cold load.
- The format leads are untested. Compression and runtime were left unchanged for ART_03.
