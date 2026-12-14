# Tuturutu and the fountain · 14 December 2026

[Compare the captures](index.html) · [Photo credits](../../../references/README.md)

Drag the divider in **Pileta** or **Tuturutu** and select **Play flow** to loop four frames from path level or overhead. The two recording runs have independent clocks. Playback shows changes in the water, with no attempt to reproduce its real-time speed.

| View | Photo references | Review |
| --- | --- | --- |
| Pileta | [411](../../../references/411.jpg), [417](../../../references/417.jpg) | Rounded lobes and a reflective wet band at the waterline. The scallops follow the mapped outline. |
| Cascadas | [420](../../../references/420.jpg) | Tapered water fragments spread between the bowls. The impact patches expand and break up. Fine spray can still sparkle at a distance. |
| Tuturutu | [415](../../../references/415.jpg) | Gathered sleeves, a weighted pleated hem, hand on hip, boots and chest ornament. Exposed copper contrasts with cooler oxidation. |
| Trompeta | [419](../../../references/419.jpg) | A rolled bell, narrow mouthpiece and supporting fingers read in profile. Blue light at dusk approximates the night photographs through material tinting. |

The bronze is a procedural interpretation. The dimensions and ornament are estimates. Keep the local yaw configurable until REF_02 supplies the measured direction. The pool uses a moving normal map and an environment texture. It lacks reflections of nearby buildings and physically simulated fluid interactions.

## Verification

The tests sample 116 jets with 28 falling drops and seven splash arcs each, at 21 points per trajectory. They check gravitational height, landing, clearance and foam extent on all three tiers. The outermost spray remains well inside the stone pool. The sightline test exercises five yaw values. The two dynamic draws cover the water fragments and instanced impact patches.

Run `npm run build`, then `FOUNTAIN=1 MATERIAL_DIR=/tmp/aqp-fountain node tools/material-route.mjs`. Run `node tools/check-material-viewer.mjs` to check comparison pages and playback at 390 and 1280 px.

## Rendering cost

Desktop Chrome 159 headless, 1280 × 720, DPR 1. Each row compares the ENV_11 baseline with ENV_12. Measurements cover the entire frame, including shadows and postprocessing. After three warmup callbacks, each pose records 12 samples. CPU time measures the animation callback, excluding asynchronous GPU work. The roughly 50 ms intervals in this setup are insufficient to establish interactive performance on target devices. Transfer rose from 26,445,865 to 26,447,234 bytes per renderer. No extra image downloads.

| Renderer | Lighting | View | Draws | Median CPU ms | Median interval ms |
| --- | --- | --- | --- | --- | --- |
| WebGPU | Amanecer | Pileta | 104 → 94 | 4.1 → 4.8 | 49.8 → 49.9 |
| WebGPU | Amanecer | Cascadas | 95 → 85 | 5.0 → 5.2 | 50.0 → 50.0 |
| WebGPU | Amanecer | Tuturutu | 91 → 81 | 3.7 → 4.3 | 49.9 → 49.9 |
| WebGPU | Amanecer | Trompeta | 85 → 75 | 4.2 → 4.1 | 50.0 → 50.0 |
| WebGPU | Ocaso | Pileta | 104 → 94 | 5.3 → 4.9 | 49.8 → 50.0 |
| WebGPU | Ocaso | Cascadas | 95 → 85 | 4.1 → 5.0 | 50.0 → 50.0 |
| WebGPU | Ocaso | Tuturutu | 91 → 81 | 4.7 → 4.3 | 49.9 → 50.1 |
| WebGPU | Ocaso | Trompeta | 85 → 75 | 4.4 → 4.2 | 49.9 → 50.0 |
| WebGL2 | Amanecer | Pileta | 104 → 94 | 4.6 → 4.9 | 49.8 → 50.1 |
| WebGL2 | Amanecer | Cascadas | 95 → 85 | 5.7 → 4.3 | 50.1 → 49.8 |
| WebGL2 | Amanecer | Tuturutu | 91 → 81 | 4.4 → 3.1 | 49.9 → 50.0 |
| WebGL2 | Amanecer | Trompeta | 85 → 75 | 3.8 → 4.2 | 50.0 → 49.8 |
| WebGL2 | Ocaso | Pileta | 104 → 94 | 4.0 → 4.4 | 49.8 → 49.6 |
| WebGL2 | Ocaso | Cascadas | 95 → 85 | 1.3 → 3.4 | 49.9 → 34.2 |
| WebGL2 | Ocaso | Tuturutu | 91 → 81 | 1.9 → 2.6 | 50.0 → 49.1 |
| WebGL2 | Ocaso | Trompeta | 85 → 75 | 2.5 → 4.3 | 49.9 → 50.0 |
