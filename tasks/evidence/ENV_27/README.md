# ENV_27 • Evening light and rain behind the Cathedral

16 December 2026 · [Photo study](../../../references/pasaje/README.md) · [ENV_26 before lighting](../ENV_26/webgpu-lane.jpg)

## Visual review

The [dawn view](webgpu-dawn.jpg) uses the ENV_26 lane camera. As in photos 1 and 4, the two heads of each iron post read across the passage, above the chairs. Eight bases sit to one side of the centre path, offset from the planters. On [Santa Catalina](webgpu-side.jpg) and [San Francisco](webgpu-francisco.jpg) three pairs per street hang on brackets above the sidewalks. These are inferred positions and designs. The framing from the [San Agustín roof](webgpu-roof.jpg) shows the approach and shadowed parapet. The roofline obscures most of the terraces, so use the street views to judge their shadows.

The glow beneath the fabric and the pools of amber light on the slabs echo photo 2. The [reverse view](webgpu-reverse.jpg) shows the planting from photo 7 alongside the lamp row. The game has a cooler centre and more evenly spaced fixtures than the reference. The [table view](webgpu-table.jpg) shows the dry paving under the canvas and broken reflections in the open. The [rear gate](webgpu-gate.jpg) remains closed and the [nave](webgpu-nave.jpg) stays dry. The new fixtures use local light approximations. They do not cast dynamic light onto passing people. The 25 canopy footprints conservatively exclude streaks for their full height. There are no fabric runoff particles.

| Light | WebGPU | WebGL 2 |
| --- | --- | --- |
| Tarde | [Dry](webgpu-dry-1.jpg) · [Rain](webgpu-wet-1.jpg) | [Dry](webgl2-dry-1.jpg) · [Rain](webgl2-wet-1.jpg) |
| Ocaso | [Dry](webgpu-dry-2.jpg) · [Rain](webgpu-wet-2.jpg) | [Dry](webgl2-dry-2.jpg) · [Rain](webgl2-wet-2.jpg) |
| Erupción | [Dry](webgpu-dry-3.jpg) · [Rain](webgpu-wet-3.jpg) | [Dry](webgl2-dry-3.jpg) · [Rain](webgl2-wet-3.jpg) |
| Noche | [Dry](webgpu-dry-4.jpg) · [Rain](webgpu-wet-4.jpg) | [Dry](webgl2-dry-4.jpg) · [Rain](webgl2-wet-4.jpg) |

## Reproduce

Run `node tasks/evidence/ENV_27/review.mjs` from the root. Inspect `qa-output/ENV_27/review/`. The script checks both desktop renderers at 1280 × 720 High and emulated touch WebGL 2 at 844 × 390 Low with reduced motion. Each night sample runs for 3.5 seconds including a jump. The script clears button focus first and verifies that weather stays selected. An earlier run that allowed Space to activate a focused button was discarded. Dawn disables rain again. Static views use the same camera and lighting preset, while the drops and water move.

The entry grew from 1,019,964 to 1,022,504 bytes (+2,540). The lazy rain chunk is 5,619 bytes, previously about 4.55 KB. The single-channel 1,320 × 640 shelter mask is generated locally on first rain. It adds 844,800 bytes of texels with no asset transfer. The detailed renderer mirrors the scene on wet slabs. The fallback approximates reflections from nearby lamps. Draw counts are renderer snapshots and include any extra passes. Headless timing does not establish physical device performance.

| Night sample | Frames | Mean ms | P95 ms | CPU mean ms | Snapshot draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| [webgpu](webgpu.json) dry | 210 | 16.64 | 17.40 | 3.30 | 114 |
| [webgpu](webgpu.json) wet | 209 | 16.73 | 17.40 | 4.05 | 209 |
| [webgl2](webgl2.json) dry | 210 | 16.65 | 18.10 | 3.59 | 114 |
| [webgl2](webgl2.json) wet | 210 | 16.65 | 17.80 | 3.63 | 115 |
| [touch](touch.json) dry | 107 | 33.32 | 35.10 | 4.21 | 124 |
| [touch](touch.json) wet | 106 | 33.34 | 34.90 | 4.21 | 125 |
