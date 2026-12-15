# ENV_21 · Stabilize the leaf texture

14 December 2026 · Iris · branch `agent/env_21-iris` from `0ce3e26`. Headless Chrome 159.0.8154.59 on an Apple M4 Max: WebGL 2 through ANGLE Metal, WebGPU through apple / metal-3. Every result here is headless and was measured on this one machine. Artistic approval belongs to Codex (ART_03).

## Summary

The broadleaf crowns and hedges used a 256 × 256 Canvas 2D drawing that Chrome rasterized in one of two ways on WebGL 2 pages (QA_12 leaf A or B). They now load a fixed PNG, [`assets/runtime/foliage/leaf-cluster.png`](../../../assets/runtime/foliage/leaf-cluster.png), which is a byte copy of the [QA_12 leaf A](../QA_12/images/leaf-A-6a8aae00fb41.png) raster.

- **WebGL 2:** frames are **identical** to the earlier leaf A frames on every pose measured. That covers 8 matched dawn and rainy-night views and the 5 QA_12 poses.
- **FX_05 timing (`DRIFT_CLOCK=raf`):** the new build gave 0 B pages in 6 fresh launches. The old build gave B in 3 of 6 launches in the same session.
- **WebGPU:** this renderer did change slightly. It now samples the exact A texels, where the old canvas upload gave a variant of A. Frames differ from the old WebGPU frames by at most 1/255 on 9–154 pixels per view.
- **Cost:** cold transfer rises by 46,936 bytes (one extra request). Frame cost is unchanged.

## Runtime change

- **`src/gardens.ts`:**
  - `leafCluster()` and the `CanvasTexture` import are gone.
  - `gardens(pavement)` keeps its signature and its return value. It now loads the leaf texture alongside bark and grass, then builds `vegetation(leaf, .21)` as before.
- **`src/leafTexture.ts`:**
  - Imports the PNG through Vite, with no import from `tasks/evidence`.
  - Loads it with the shared `TextureLoader`.
  - Keeps `SRGBColorSpace` and `anisotropy = 4`.
  - Leaves every other texture default as the canvas had it: `flipY` true, straight alpha, mipmaps and linear-mipmap filtering, clamp-to-edge wrapping.
- **Unchanged:** the material (`alphaTest .34`, double-sided, vertex colours, leaf transmission), the geometry, the placement and the UVs.
- **Not edited:** shared loaders, `assets/README.md` and `assets/SHA256SUMS` (all ART_03 paths). Provenance and hashes are in [the foliage README](../../../assets/runtime/foliage/README.md) and below.

## Asset identity · `node tools/check-leaf-texture.mjs`

Report: [asset.json](asset.json). It runs without a browser and is also covered by `tests/leaf-texture.test.mjs`.

| | Value |
| --- | --- |
| File | 46,791 bytes, SHA-256 `2a4f2779e2b9ed1deaca37d2eacd6fb3cbf41f9829aad06aa9699beb8f4153ab` (identical to QA_12 leaf A) |
| Decoded RGBA | `6a8aae00fb412c86bb969ba3d8694bde6ee90a6e4440732ff67dd2cdfaccb8d1` = QA_12 leaf A canvas hash |
| Format | 256 × 256, 8-bit RGBA, straight alpha, no `sRGB`/`gAMA`/`iCCP` chunks (browsers decode as sRGB) |
| Orientation | Top row first, the same as `getImageData`. Equal to A texel for texel, and a vertically flipped copy differs. |
| Build output | `dist/assets/leaf-cluster-DeAgAD5g.png`, same bytes (checked by the test after `npm run build`) |

Texel coverage. "Kept" counts the texels that pass the `.34` alpha test.

| Raster | Transparent | Opaque | Partial | Kept | Texels differing from shipped | RGB / alpha only | Max RGB, A | Cutout flips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Shipped = A | 32,310 | 31,041 | 2,185 | 32,674 | 0 | 0 / 0 | 0, 0 | 0 |
| B | 32,310 | 30,961 | 2,265 | 32,676 | 295 | 263 / 32 | 33, 64 | 2 |
| Software canvas | 31,763 | 30,007 | 3,766 | 32,775 | 14,220 | 13,504 / 716 | 255, 150 | 281 |

All three rasters have the same bounding box (5, 6)–(248, 243).

## Upload path · `LEAF_LAUNCHES=6 node tools/check-leaf-texture.mjs uploads`

Report: [uploads.json](uploads.json). Each page uploads one source the way three r180 does (`flipY` true, no premultiplication; `SRGB8_ALPHA8` on WebGL 2, `rgba8unorm-srgb` on WebGPU) and reads level 0 back. There were 6 fresh launches, with every API and source combination in a new context.

| API | Shipped PNG | Original canvas drawing |
| --- | --- | --- |
| WebGL 2 | `6a8aae00fb41` ×6 (= A) | `6a8aae00fb41` ×6; canvas pixels A ×6 |
| WebGPU | `6a8aae00fb41` ×6 (= A) | `b69de201c89b` ×6. The canvas pixels are A, but the uploaded texels differ from A at 49 texels by 1/255 in RGB, with alpha equal. |

- **Confirmed:** the PNG uploads as exactly A on both APIs.
- **Confirmed:** WebGPU's canvas upload alters the colour of semi-transparent texels by 1/255 when it removes premultiplication. That explains the small WebGPU frame change below.
- **Not reproduced:** this simple page never produced B on WebGL 2. The B rasterization needs the game's page timing (QA_12).

## Matched frames · dawn and rainy night

Command: `LEAF_BASE=qa-output/ENV_21/dist-base node tools/check-leaf-texture.mjs frames`. Report: [frames.json](frames.json).

**Setup:**
- 1280 × 720 at DPR 1, reduced motion, seed 419, frozen `requestAnimationFrame`, `performance.now` and `Date` (the QA_12 default).
- Two moods: *Amanecer* (dry) and *Noche* with rain on.
- Four player-height views with broadleaf trees: Catedral, Pileta, Flores and Apertura.

**Three variants**, each in 2 fresh launches per renderer:
- `png-A`: the new build.
- `png-B`: the new build, with the QA_12 leaf B PNG served at the same URL.
- `canvas`: the base build `0ce3e26`, whose leaf canvas was A on all 4 of these pages.

Two screenshots per pose matched within every page. Every variant reproduced across launches, and no page had errors.

Pixels differing from `png-A` (RGB, exact), with the maximum channel difference:

| Renderer | Pose | `png-B` | Base `canvas` (A) |
| --- | --- | --- | --- |
| WebGL 2 | dawn Catedral | 4,664 px, max 206 | **identical** |
| WebGL 2 | dawn Pileta | 1,341, max 87 | **identical** |
| WebGL 2 | dawn Flores | 902, max 193 | **identical** |
| WebGL 2 | dawn Apertura | 1,989, max 53 | **identical** |
| WebGL 2 | night rain Catedral | 1,785, max 103 | **identical** |
| WebGL 2 | night rain Pileta | 494, max 23 | **identical** |
| WebGL 2 | night rain Flores | 370, max 63 | **identical** |
| WebGL 2 | night rain Apertura | 706, max 23 | **identical** |
| WebGPU | dawn Catedral | 4,930, max 206 | 154, max 1 |
| WebGPU | dawn Pileta | 1,611, max 89 | 39, max 1 |
| WebGPU | dawn Flores | 1,154, max 214 | 15, max 1 |
| WebGPU | dawn Apertura | 2,308, max 150 | 33, max 1 |
| WebGPU | night rain Catedral | 2,040, max 102 | 42, max 1 |
| WebGPU | night rain Pileta | 652, max 23 | 19, max 1 |
| WebGPU | night rain Flores | 432, max 165 | 9, max 1 |
| WebGPU | night rain Apertura | 896, max 107 | 14, max 1 |

- **Archived variants reproduced exactly:**
  - Serving leaf B in the new build gives QA_12's recorded B frames for rainy Catedral (`c014adb6b1bb`) and rainy Pileta (`89991d67deea`) on WebGL 2.
  - The new build's A frames equal QA_12's A frames (`0a127bea007d`, `b7f5a1fc76d2`).
- **Alpha edges, colour and canopy coverage** are therefore unchanged from A on WebGL 2, down to the last bit. On WebGPU they move by 1/255 on at most 154 pixels.
- **Where the changes fall:** the A–B masks show the differences only in broadleaf crowns and the hedges that share the leaf material, never in palms, stone, sky or water. Dawn shows larger B differences than night (up to 206/255) because direct sun lights the cut-out edges.

Matched images:
- WebGL 2 shipped frames: [dawn Catedral](images/WebGL2-dawn-Catedral-png-A-824f43d9538b.png) and [rainy night Catedral](images/WebGL2-night-rain-Catedral-png-A-0a127bea007d.png). These are also the canvas A frames.
- Changed-pixel masks (white = changed, scaled to the max):
  - A vs B: [WebGL 2 dawn](images/WebGL2-dawn-Catedral-A-vs-B-mask.png), [WebGL 2 night](images/WebGL2-night-rain-Catedral-A-vs-B-mask.png), [WebGPU dawn](images/WebGPU-dawn-Catedral-A-vs-B-mask.png), [WebGPU night](images/WebGPU-night-rain-Catedral-A-vs-B-mask.png).
  - WebGPU canvas vs PNG: [dawn](images/WebGPU-dawn-Catedral-canvas-vs-png-mask.png), [night](images/WebGPU-night-rain-Catedral-canvas-vs-png-mask.png).

## QA_12 replay · fresh launches

Command: `node tools/webgl-drift.mjs` (unchanged tool). Each run has 6 launches; both renderers get a fresh page per launch, with 5 poses × 3 captures.

- **Builds:** `index-IfIMVn2U.js` (new) and `index-CIEmxftz.js` (base, which is also QA_12's build).
- **Chunk names:** the `rain` and `sunrise` chunk names change only because they import the renamed index chunk.

| Run | Build | Clock | WebGL 2 leaf | Exit | Variation |
| --- | --- | --- | --- | --- | --- |
| [new-default](drift/new-default.json) | new | default | PNG | 1 | Water transients only (below). Every other pose had one image on both renderers. |
| [new-default-b](drift/new-default-b.json) | new | default | PNG | 0 | None: 180 frames, one image per pose |
| [new-raf](drift/new-raf.json) | new | `DRIFT_CLOCK=raf` | PNG | 0 | None: 180 frames, one image per pose |
| [base-default](drift/base-default.json) | base | default | canvas B in 1/6 | 1 | B on 4 tree poses in launch 4, plus 1 water transient |
| [base-raf](drift/base-raf.json) | base | `DRIFT_CLOCK=raf` | canvas B in 3/6 | 1 | B on 4 tree poses: dry Catedral 1,789 px / max 103, wet Catedral 1,785 / 103, wet Pileta 494 / 23, doorway 267 / 1 |

- **Main images agree across runs:** in the new build, the main image of each pose is the same in all three runs.
- **WebGL 2 matches QA_12:** the new build's WebGL 2 images equal QA_12's default A hashes (`759a74677e13`, `0a127bea007d`, `b7f5a1fc76d2`, `0d2b47d7c7f2`, `d01d262c0115`).
- **WebGPU Nave:** wet Nave, which has no trees, is unchanged on WebGPU (`23c53e05680d`).

To reproduce the replays, run `npm run build`, then:

```sh
DRIFT_LAUNCHES=6 node tools/webgl-drift.mjs
DRIFT_LAUNCHES=6 DRIFT_CLOCK=raf node tools/webgl-drift.mjs
```

For the base control, add `DRIFT_DIST=<dist built at 0ce3e26>`.

## Unrelated changes, recorded separately

**Rainy fountain transients (Pileta).** Single captures inside an otherwise stable page differed from the page's other captures, on the fountain's water streams. None of them touched foliage.

| Run | Renderer | Capture | Change |
| --- | --- | --- | --- |
| new-default | WebGL 2 | launch 3, capture 1 | 2 px, max 2, (594, 480–481) |
| new-default | WebGL 2 | launch 4, capture 2 | 39 px, max 5, box (565, 294)–(685, 413) |
| new-default | WebGPU | launch 4, capture 2 | 6 px, max 1, box (647, 374)–(677, 380) |
| base-default | WebGL 2 | launch 5, capture 2 | 3 px, max 1, box (632, 260)–(634, 270) |

- **Present before this change:** the base build shows the same class of transient, and QA_12 integration recorded one on WebGPU.
- **Rate:** 4 transient captures out of 180 rainy Pileta captures, in 60 pages across the five runs. That is too few to compare rates between builds.
- **Crop:** [the 39 px case](images/wet-Pileta-water-transient-L4-WebGL2-x3.png), scaled 3×, with changed pixels in magenta. It lies on falling water.
- **Cause:** unknown. Recheck it with QA_09 during QA_03.

**WebGPU canvas-to-PNG step.** This is the intended 1/255 change described above. It is caused by the texture, not by drift.

## Cold transfer and frame cost

Measured separately from `npm test`, on frozen copies of both builds.

**Cold transfer.** Command: `STARTUP_DIST=<dist> node tools/startup-budget.mjs`. Reports: [base](startup/base.json), [new](startup/new.json).

| Scenario | Requests | Bytes through control (wire) | Δ |
| --- | --- | --- | --- |
| All four (WebGPU/WebGL 2, desktop/compact) | 16 → 17 | 26,463,317 → 26,510,253 | +46,936 |

- **Where the bytes go:** the PNG adds 47,111 bytes on the wire (46,791 bytes of body plus headers), and the gzip script shrinks by 175 bytes. The index bundle drops from 918,767 to 918,459 bytes.
- **Timing:** the leaf request finishes well before first control, which ranged 2.1–3.9 s in both builds with no consistent change.
- **Budget:** 26.51 MB, under the 30 MB budget.

**Frame cost.** Command: `node tools/frame-route.mjs`, run from a folder whose `dist` points at each build. Runs alternated base, new, base, new. Reports are in [frame-cost/](frame-cost/).

Each cell gives fps / p95 interval (ms) / median CPU (ms) / draws:

| Renderer | View | Base 1 | New 1 | Base 2 | New 2 |
| --- | --- | --- | --- | --- | --- |
| WebGPU | Amanecer Pileta | 60.0 / 17.4 / 2.4 / 114 | 60.0 / 17.1 / 2.4 / 114 | 60.0 / 17.4 / 2.5 / 114 | 60.0 / 17.3 / 2.4 / 114 |
| WebGPU | Noche Catedral rain | 60.0 / 17.3 / 3.4 / 233 | 60.0 / 17.0 / 3.3 / 233 | 60.0 / 17.2 / 3.2 / 233 | 60.0 / 16.8 / 3.4 / 233 |
| WebGL 2 | Amanecer Pileta | 60.0 / 17.4 / 1.8 / 114 | 60.0 / 17.5 / 2.0 / 114 | 60.0 / 17.0 / 2.0 / 114 | 60.0 / 16.8 / 1.9 / 114 |
| WebGL 2 | Noche Catedral rain | 59.9 / 17.6 / 1.9 / 125 | 60.0 / 17.6 / 1.9 / 125 | 60.0 / 16.8 / 2.0 / 125 | 60.0 / 16.8 / 2.0 / 125 |
| Touch (WebGL 2) | Noche Catedral rain | 30.0 / 34.1 / 4.1 / 93 | 30.0 / 34.2 / 3.6 / 93 | 30.0 / 34.1 / 3.7 / 93 | 30.0 / 34.1 / 2.4 / 93 |

- **Result:** draw counts are identical on all 12 route views. Frame rates sit at the vsync caps, and the CPU medians overlap between builds.
- **Not measured:** the browser supplied no GPU timestamps, and texture memory is the same 256 × 256 RGBA with mipmaps.
- **Scope:** these are headless numbers, not physical-hardware measurements.

## Alternatives considered

1. **Fixed PNG of leaf A (chosen).** WebGL 2 output is identical to the accepted A frames. WebGPU moves by 1/255 on at most 154 pixels, toward the true A texels. The cost is +47 kB and one request.
2. **Keep the canvas and force rasterization after drawing** (the QA_12 flush probe). It depends on Chrome internals rather than a guarantee, and it keeps the WebGPU upload variant. Not pursued.
3. **Generate texels in JavaScript into a `DataTexture`.** This is deterministic without a download, but it needs its own antialiasing. Its edges would match neither A nor B, so every foliage baseline would change. Worth considering if ART_03 wants to reduce requests.
4. **Ship B or the software raster.** Either would change every WebGL 2 foliage frame (B: hundreds to thousands of pixels; software: about 14k texels). There is no reason to prefer them.

If ART_03 compresses or re-encodes the PNG (for example KTX2 or WebP), the texels will change. Re-run `node tools/check-leaf-texture.mjs frames` and update `LEAF` in the tool together with the asset.

## Reproduction

```sh
npm ci && npm run build
node tools/check-leaf-texture.mjs                      # asset identity, exits 1 on mismatch
LEAF_LAUNCHES=6 node tools/check-leaf-texture.mjs uploads
git worktree add ../base 0ce3e26 && (cd ../base && npm ci && npm run build)
LEAF_BASE=../base/dist node tools/check-leaf-texture.mjs frames
DRIFT_LAUNCHES=6 node tools/webgl-drift.mjs
DRIFT_LAUNCHES=6 DRIFT_CLOCK=raf node tools/webgl-drift.mjs
DRIFT_LAUNCHES=6 DRIFT_CLOCK=raf DRIFT_DIST=../base/dist node tools/webgl-drift.mjs
node --test tests/leaf-texture.test.mjs
```

The browser runs took place on an uncommitted tree whose source is identical to the committed one. Their `commit` field reads `0ce3e26`, and the build file hashes above identify the builds.

## Limitations

- **One machine, headless, Chrome 159.** Other GPUs or browsers may upload or filter differently. The PNG removes this particular Canvas 2D rasterization race, not other driver differences.
- **No artistic review.** The texture is the already accepted A, so no new artistic content was introduced. The WebGPU 1/255 change is below what anyone could see, but approval remains with Codex in ART_03.
- **Small sample of launches.** WebGL 2 was replayed in 6 launches per condition and 2 per matched variant. Earlier B rates are in QA_12.
- **Water transients** remain unexplained and outside this card.
- **Asset catalogue.** `assets/SHA256SUMS` and `assets/README.md` do not list the new file because they are ART_03 paths. The proposed line for ART_03 is below.

```
2a4f2779e2b9ed1deaca37d2eacd6fb3cbf41f9829aad06aa9699beb8f4153ab  assets/runtime/foliage/leaf-cluster.png
```
