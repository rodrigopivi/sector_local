# Plaza material library

These are authoring sources. Import only what a scene needs. Vite does not copy this folder wholesale. Keep the raw maps out of the initial download where possible and prepare KTX2 derivatives during ART_03. The [photo library](../references/README.md) is for comparison only. Do not bundle its photographs as textures.

## Source catalog

Each texture folder contains three maps of the stated pixel dimensions. Physical dimensions describe one repeat in U × V. All five sets and the lighting panorama are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). See [Poly Haven licensing](https://polyhaven.com/license) for the four downloaded assets. The dedication for the generated maps applies to those six PNG files only.

| Local files | Source and creator | Pixels | Repeat or coverage |
| --- | --- | --- | --- |
| [Sillar](textures/sillar/) | [Original procedural approximation](../tools/materials.py), Codex for SectorLocal: Arequipa | 1024 × 1024 | 1 × 1 m |
| [Cobble](textures/square_cobblestone/) | [Square Cobblestone](https://polyhaven.com/a/square_cobblestone), Sơn Nguyễn | 2048 × 2048 | 2 × 2 m |
| [Bronze](textures/bronze/) | [Original procedural approximation](../tools/materials.py), Codex for SectorLocal: Arequipa | 1024 × 1024 | 0.5 × 0.5 m |
| [Palm bark](textures/palm_tree_bark/) | [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark), Dimitrios Savva (photography), Rico Cilliers (processing) | 1024 × 2048 | 1.3 × 2.6 m provisional |
| [Grass](textures/leafy_grass/) | [Leafy Grass](https://polyhaven.com/a/leafy_grass), Charlotte Baglioni | 1024 × 1024 | 2 × 2 m |
| [Dawn lighting](lighting/kiara_1_dawn_2k.hdr) | [Kiara 1 Dawn](https://polyhaven.com/a/kiara_1_dawn), Greg Zaal | 2048 × 1024 | 360° × 180° equirectangular |

## Renderer handoff

- Load `diff` as sRGB base color. Load `nor_gl` as an OpenGL tangent normal (+Y) and `arm` as linear data. ARM packs ambient occlusion in red, roughness in green and metalness in blue. Set material metalness to 1 when multiplying by the metalness map. Tile all channels identically.
- Sillar is an interpretation of pale, porous volcanic masonry. Add stone courses and joint shadows in geometry. Check it against photos 00 and 30 at sunrise and in shade. Bronze includes exposed metal and rougher oxidized patches. Check against 411 and 419. Neither comes from a plaza scan.
- Poly Haven reports a 1.3 × 1.3 m palm span. The images are portrait. Start with equal pixel density along both axes and compare bark bands against 48 before finalizing.
- Use the HDRI for indirect lighting and reflections only. Keep the local skyline independent. Match direct light direction and exposure in ENV_02.
- Regenerate the six PNGs with `python3 tools/materials.py` using NumPy 2.0.2. Verify the original 16 files from the project root with `shasum -a 256 -c assets/SHA256SUMS`. Regeneration with a different compression library may change byte hashes.

## Garden runtime copies

[Grass](runtime/grass.jpg) is a 1024 × 1024 JPEG derived from Charlotte Baglioni’s Leafy Grass diffuse map. [Bark](runtime/bark.jpg) is a 512 × 1024 JPEG derived from the Palm Tree Bark diffuse map by Dimitrios Savva and Rico Cilliers. Both retain the CC0 licensing above. The runtime uses base color only for these two materials. Original PBR channels remain available for ART_03.

Reproduce on macOS from the project root with `sips -s formatOptions 82 assets/textures/leafy_grass/leafy_grass_diff_1k.jpg --out assets/runtime/grass.jpg` and `sips -Z 1024 -s formatOptions 82 assets/textures/palm_tree_bark/palm_tree_bark_diff_1k.jpg --out assets/runtime/bark.jpg`.

## Volcanic skyline

[Ridges](terrain/ridges.png) and [peak positions](terrain/peaks.json) are derived from [Copernicus GLO-30](https://registry.opendata.aws/copernicus-dem/), tile S17 W072. See the [skyline review](../tasks/evidence/ENV_07/README.md) for reconstruction. Retain the [terrain notice](../public/terrain.txt) in the static build.

Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## Streamed cobblestone

ART_03 derives the three street maps from the CC0 Square Cobblestone set above. The initial 512 × 512 JPEGs use libjpeg-turbo 3.1.4.1 with 4:4:4 sampling. The 1024 × 1024 KTX2 maps use UASTC, Zstandard and 11 mip levels. The encoder flips the KTX2 images vertically to match Three's JPEG upload. Only diffuse is sRGB. Keep the linear normal and packed data maps aligned.

Rebuild with `BASISU=/path/to/basisu node tools/bake-scenery.mjs` with djpeg and cjpeg on PATH. The recorded macOS arm64 encoder was the basisu v1.16.3 binary from @gpu-tex-enc/basis 1.16.4. No encoder is needed at runtime. The local decoder JS and WASM come from the installed Three.js package. Vite includes the [Basis Universal license](runtime/scenery/basis-license.txt) as an asset. Check all sources and derivatives with `shasum -a 256 -c assets/SHA256SUMS`.

## Garden foliage

[Leaf cluster](runtime/foliage/README.md) is the project's fixed 256 × 256 sRGB canopy and hedge texture. Preserve the alpha channel and exact decoded pixels. Verify the shipped image with `node tools/check-leaf-texture.mjs` and the file manifest with `shasum -a 256 -c assets/SHA256SUMS` from the repository root.
