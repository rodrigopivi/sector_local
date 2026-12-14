# ENV_02 — Build sunrise sample

Milestone: A1
Depends on: ART_01, ENV_01
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Finish one representative arcade bay, adjoining pavement and a façade sample under calibrated sunrise light.

## Acceptance

- [x] Close and distant views show stone pores, joints, contact shadows and believable scale.
- [x] Capture an eye-level frame with exposure and GPU cost recorded.

## Evidence and handoff

2026-12-14 • [Portal](../evidence/ENV_02/Portal.png) · [Pier](../evidence/ENV_02/Piedra.png) · [Gallery](../evidence/ENV_02/Galería.png) · [Distance](../evidence/ENV_02/Conjunto.png) · [Entrance](../evidence/ENV_02/Fachada.png)

SUN_DIR=tasks/evidence/ENV_02 npm test passed all three suites. Chrome 159.0.8154.58 headless, WebGPU, 1280 × 720 DPR 1, 1.65 m eye, 54° vertical FOV. Portal GPU timestamp median 2.13 ms across ten renders after four warmups (2.03–2.42 ms). Software rendering allowed. These are isolated GPU pass costs, not hardware frame rates. WebGL 2 fallback loaded without console errors.

ACES exposure 0.86, dawn environment 0.075, hemisphere 0.72, directional intensity 3.35. Compared with 30, 24 and 00. Added transverse ribs, corrected ground extent, reduced magenta cast and checked joints and pier contacts. Local west portal study uses provisional spacing from REF_01 and ENV_01. This is a separate scene, with simplified capitals, repeated doors and no adjacent city. QA_02 should assess repetition, contact shadows and proportions before reuse. Keep raw textures deferred until ART_03.
