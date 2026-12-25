# ENG_03 • Load and time a WASM module

25 December 2026. Measured on `9913cea` plus the files of this card. No game code was changed.

**Verdicts**

- **(a) The loader: hold.** It works and is tested, but the game has nothing to load with it yet. Recast, Rapier and Jolt bring their own loaders, and ours would save them 1 to 5 ms, once, in a worker. It stays in `tools/engine/wasm` for the measurements of ENG_04 and ENG_05. There is no `src/engine/wasm`.
- **(b) WASM for our own code: reject.** With all 271 people asking at once it would save 0.007 ms of a frame of 16.7 ms. The grid of ENG_06 already made the same question about 8 times faster, in plain TypeScript.

## The work that was timed

Which of 469 real walls (Bolívar, Jerusalén, Grau, Morán) is nearest to each of many points? Two ways: ask every wall ("scan"), or only the walls listed for the square of 8 m around the point ("squares", the idea of `src/engine/spatial/nearest.ts`; about 5 walls in each). Every answer was equal to the last bit in all places, with plain and with SIMD WASM.

Milliseconds for one batch, median of 15 rounds in turns, forwards and backwards:

| Points | 1 | 16 | 271 | 4,096 | 65,536 |
|---|---|---|---|---|---|
| Scan, JS on the page | 0.0006 | 0.0097 | 0.162 | 2.41 | 38.5 |
| Scan, WASM on the page | 0.0007 | 0.0092 | 0.153 | 2.31 | 36.7 |
| Scan, WASM with SIMD on the page | 0.0005 | 0.0061 | 0.100 | 1.51 | 24.0 |
| Scan, JS in a worker | 0.022 | 0.029 | 0.181 | 2.46 | 38.7 |
| Scan, WASM with SIMD in a worker | 0.017 | 0.022 | 0.118 | 1.52 | 24.1 |
| **Squares, JS on the page** | 0.0001 | 0.0009 | 0.0127 | 0.184 | 2.92 |
| Squares, code of the game, on objects | * | * | 0.0213 | 0.310 | 5.03 |
| **Squares, WASM on the page** | 0.0002 | 0.0006 | 0.0060 | 0.083 | 1.25 |
| Squares, JS in a worker | 0.016 | 0.016 | 0.0315 | 0.209 | 2.99 |
| Squares, WASM in a worker | 0.016 | 0.015 | 0.0238 | 0.106 | 1.35 |

\* The game works out a square when it is first asked for. The two small sizes still contain that, so they say nothing.

- **A better method wins over a faster language.** Squares instead of a scan: 13 times faster in JS. WASM instead of JS: 1.0 times for the plain scan, 1.6 with SIMD, 2.1 to 2.3 with squares.
- **One question at a time is slower in WASM** (0.0002 against 0.0001 ms), because points and answers are copied in and out.
- **A worker** adds about 0.015 ms to each request and takes 0.002 to 0.005 ms of the page to send it (up to 0.025 for the largest scan). Receiving is not in that number. It frees the page just as well with JS as with WASM.
- Copying plain numbers from the game's objects into arrays is not counted. It would make WASM look worse.
- **A mistake worth knowing:** the first version asked about the same points again and again. The processor learned them, and JS looked up to 4 times faster than it is with new points. The bench now uses new points each time, and the faster of two ways to write the JS.

**When to ask again:** a job of pure numbers that takes more than some 50 ms after its method was improved, on plain arrays, in batches. Then compare with JS in a worker first.

## Loading

First use in a new browser, and again on a second visit. Medians of 7, milliseconds, server on the same machine:

| | New browser | Second visit |
|---|---|---|
| Fetch and compile (1.5 kB) | 1.39 | 1.03 |
| Start it and copy the walls in | 0.20 | 0.19 |
| First call, 271 points, scan | 0.34 | 0.35 |
| Second call | 0.26 | 0.27 |
| First call of the same work in JS | 1.21 | 1.17 |
| Start a worker until it answers | 2.84 | 2.37 |
| Start the module in it, already compiled | 0.24 | 0.23 |

- **A call** that does almost nothing: 1.9 ns into WASM, 4.3 ns into a JS function made from text. Neither matters. A new view of the memory costs 20 ns.
- **Memory of a worker:** about 303 kB, and 216 kB more with the walls and both kernels in it. After its end 7 to 16 kB remain (3 runs).

The real libraries, fetched and compiled by our loader, medians of 7, milliseconds. They were read from their published packages, outside the repository. Nothing was installed.

| | Raw | gzip | brotli | New browser | Wrong type | Second visit | In a worker | Handed to a worker |
|---|---|---|---|---|---|---|---|---|
| Trial module | 1,451 | 903 | 863 | 1.3 | 1.4 | 0.9 | 0.9 | 0.08 |
| Recast 0.44.0 | 340,097 | 131,797 | 105,092 | 2.1 | 2.3 | 1.7 | 1.3 | 0.14 |
| Rapier 0.21.0 | 3,082,103 | 1,175,669 | 852,125 | 6.2 | 9.3 | 5.2 | 4.5 | 0.14 |
| Jolt 1.1.2 | 2,027,832 | 753,161 | 511,895 | 5.3 | 6.4 | 4.5 | 3.6 | 0.34 |

Chrome may finish translating a function only when it is first called. The first real calls of these libraries can therefore cost more, and were not timed.

## Faults

Checked in Chrome, and in `tests/eng_03.test.mjs` with a real server:

| Case | What the caller gets |
|---|---|
| Right type, wrong type, no type | It loads |
| 404, no server, broken connection | `missing` |
| A web page with "200 OK" instead of the file | `missing`, "a web page came instead" |
| Cut short, noise, empty file | `malformed` |
| Expected function not there, import not given | `mismatch` |
| Its own start fails | `start` |
| No WebAssembly in the browser | `unsupported`, before anything is fetched |
| Given up by the caller | The reason of the caller |

- **Fallback:** the loader refuses, and the caller goes on with its JS version, as ENG_02 does. The JS kernel gives the same bits.
- **Memory growth:** when it grows, every older view becomes empty (length 0). `nearest.ts` makes its views after each request for room and keeps none. Answers after growth, and after a refused request beyond 64 MB, are right.

## For ENG_04 and ENG_05

- **Their own loaders are enough** to start with. The code of Recast and Rapier also handles the wrong type.
- **Choose the version with a separate `.wasm` file.** The default ones carry it as text inside the script. Bytes to download, script and module together, gzip:

| | Separate file | Inside the script (default) |
|---|---|---|
| Recast | 192,102 (`@recast-navigation/wasm/wasm`) | 236,734 |
| Jolt | 891,853 (`jolt-physics/wasm`) | 920,266 |
| Rapier | 1,209,393 (`rapier3d`, without its other scripts) | 1,644,109 (`rapier3d-compat`, everything) |

- If a page and a worker both need one, compile once and post the module. All three started in Node from a module compiled by our loader: Recast and Jolt through their option `instantiateWasm`, Rapier through the start function of its inner script (`rapier_wasm3d.js`), which its public package does not offer.
- `modules.mjs` times any `.wasm` file.
- **Move `load.ts` to `src/engine/wasm`** only when the game adopts a module that has no loader of its own, or one that both page and workers use.

## Limits

- One laptop, Apple M4 Max, on its charger, Chrome 159 headless. **No phone, no Safari, no Firefox.**
- The network was the same machine, so download time is missing. Sizes are given instead.
- 15 rounds and 7 starts are few. p95 and p99 in the files are nearly the worst value.
- The game itself does not run in this bench. In the game the chip shares its caches with everything else.

## Tests

`npm test` with the code of this card: 1389 of 1396 pass, 7 are skipped, none fails. Seven of them are new, in `tests/eng_03.test.mjs`.

## Repeat it

    node tools/engine/wasm/build.mjs --check                 # are the stored modules what the source gives?
    node tools/engine/wasm/places.mjs OUT.json               # tables 1 and 2, faults, memory
    node tools/engine/wasm/modules.mjs OUT.json FILE.wasm... # any module

`nearest.c` is the source. The two modules (1,172 and 1,451 bytes) came from Homebrew clang 22.1.7, which was already on this machine, and building twice gives the same bytes. Playing and testing need no compiler. Numbers: [places.json](places.json), [modules.json](modules.json).
