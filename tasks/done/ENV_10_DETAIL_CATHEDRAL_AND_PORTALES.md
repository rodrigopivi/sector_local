# ENV_10 — Detail Cathedral and portales

Milestone: A2P
Depends on: ART_05
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Deepen portal recesses and refine tower silhouettes, pediments, carved capitals, cornices, balcony rails, shopfronts and the municipal flag using the gallery.

## Acceptance

- [x] Compare 00, 12 and 14 to Fachada and Campanario. Check tower openings, relief shadows and side returns from both corners.
- [x] Compare 10, 20, 21, 24, 30 and 37 to all three portals. Verify open sightlines under the arches, varied façades and convincing fabric folds.
- [x] Keep all three Cathedral thresholds clear. Rerun the layout tests with alternate bay counts. Use a scan only if supplied, aligned and cleared for use.

## Evidence and handoff

14 December 2026 · [Gallery](../evidence/ENV_10/index.html) · [Photo assessment, assumptions and cost](../evidence/ENV_10/README.md)

Changed src/cathedral.ts, src/portales.ts, src/municipalFlag.ts, src/plaza.ts and src/tour.ts. Updated the capture harness, route measurements, gallery checks and browser and mesh tests.

npm test passed 15 tests. The architecture route captured 13 views on WebGPU and WebGL 2. The comparison viewer passed at both widths. Matched draw-call counts stayed constant. Measured transfer increased by 2,363 bytes. The exterior is photo-guided with estimated side elevations and a static simplified flag. Keep REF_03 open. Continue with ENV_11 for gardens and streets.
