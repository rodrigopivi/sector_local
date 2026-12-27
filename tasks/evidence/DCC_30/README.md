# Cathedral flicker repair

All 11 side chapel backings and both shoulders of the sanctuary arch had two surfaces at the same depth. The game could show fragments of either one as the camera moved. The Blender recipe now extrudes each outline once. The arch crown and rectangle share an edge, and the two wider marble caps are part of the supports. The visible front planes stay in place.

The [geometry test](../../../tests/dcc_30.test.mjs) found two hits at its first chapel sample on the old build. It now finds exactly one at the expected depth at all 41 points. Two pinned Blender exports matched. The file shrank from 2,625,871 to 2,622,512 bytes and the room from 386,216 to 385,528 triangles. Geometry arrays before packing fell from 20,305,416 to 20,271,680 bytes.

## Matched game views

- Chapel [before](before/gpu/Amanecer-Ingreso35.jpg) and [after](after/gpu/Amanecer-Ingreso35.jpg). The recess behind the halo has a continuous dark field. The warm band at the crown is shading.
- Altar [before](before/gl/Amanecer-Altar.jpg) and [after](after/gl/Amanecer-Altar.jpg). The marble above the columns has no competing rectangular patches. The stepped outline remains.

The [DCC_29 capture script](../DCC_29/review.mjs) ran through the browser queue on the original eaf6b2b3 build and the repair. Headless Chrome 159 at 960 × 600, DPR 1, matching light and camera, reduced motion. Median and p95 frame intervals across 96 samples held at 16.7 and 16.7 ms on WebGPU and 16.7 and 16.8 ms on WebGL 2. No browser errors. These are paced intervals on this machine. Still images cannot establish flicker during motion, so the geometry test checks its cause directly. The supplied screenshots stayed outside the repository.

Production build passed. The affected run passed 226 with one optional skip after linking the existing TypeScript compiler for the package check. Both queued smoke checks passed.
