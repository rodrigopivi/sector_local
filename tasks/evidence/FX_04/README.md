# Night rain preview · 14 December 2026

[Compare dry and rainy nights](index.html) · [WebGPU samples](WebGPU/report.json) · [WebGL 2 checks](WebGL2/report.json)

In the plaza, choose **Noche** and toggle **Lluvia**. Start with **Catedral** for the long reflection across the paving. The effect starts off and clears when leaving Noche. No reload is needed. On WebGPU, append `?reflections=low` for the lighter version also used on WebGL 2. Leave Lluvia off for the dry fallback.

## Visual checks

- **Catedral** and **Pileta** show sparse, wind-slanted drops. WebGPU reflects the scene on wet slabs using a plane 7.2 cm above the plaza datum at 36% of the render width and height. Joint depth, patchy wetness and the normal map vary the reflection. The cobbles and lower-cost path use approximate lamp highlights. See the three ripple frames in the viewer, 100 ms apart.
- **Pórtico** shows wet stone outside the steps. **Bóvedas** shows rain beyond the covered walk. The preview uses four inward planes derived from the REF_01 frontage lines, with estimated overhang margins. Outdoor drops follow a bounded drift. Roofs and splash zones at individual openings are approximate. The effect does not simulate pooling or runoff over time.
- Each renderer sampled seven positions from 3 m inside to 5 m outside at the three doors and the central bays of Flores, Municipal and San Agustín. The viewer retains three frames per crossing. Geometry tests also cover every arcade bay and both ends of all drop trajectories.
- Both **Nave** and **Órgano** matched exactly between dry and wet captures on each renderer. All six views on both backends returned to their original dry PNG bytes after switching rain off with simulation time fixed. Motion was sampled separately. A single page per backend served the entire comparison.

## Cost

Chrome 159, 1280 × 720, DPR 1. WebGPU timestamps span the first to last render pass in each measured frame. Each condition uses four warmups followed by twelve distinct presentation frames. Rain adds one reflection pass in this study, including in indoor views where the result may be occluded. The sampled medians across all six views were 1.77 ms dry and 2.56 ms rainy, a difference of **0.79 ms**. The timings are noisy and exclude CPU work. The negative Pileta difference illustrates why individual runs should not be used to predict speedups. WebGL 2 received visual and restoration checks only. No physical phone timing was collected.

| View | Dry median ms | Rain median ms | Difference ms |
| --- | ---: | ---: | ---: |
| Pileta | 3.34 | 2.26 | −1.08 |
| Pórtico | 1.64 | 2.98 | +1.34 |
| Bóvedas | 2.13 | 2.72 | +0.59 |
| Nave | 1.05 | 1.41 | +0.36 |
| Órgano | 1.61 | 1.64 | +0.03 |
| Catedral | 1.90 | 3.87 | +1.97 |

Production files grew from 28,519,433 to 28,528,014 bytes, an increase of 8,581 bytes including controls and review hooks. The 3,590-byte rain module loaded once on demand. Chrome reported 2,138 additional transferred bytes per backend on the Vite preview server. No new textures were downloaded.

## Reproduce

Run `npm test`, then `RAIN_DIR=/tmp/aqp-rain node tools/check-rain.mjs` with timestamp-capable WebGPU and Chrome. Run `node tools/check-material-viewer.mjs` to verify the viewer. The harness uses `?rainAudit` for doorway camera placement and controlled frame submission. FX_01 can reuse `createRain` from `src/rain.ts` for later story and audio integration. ART_03 should review culling the reflection pass when outdoor paving is occluded.
