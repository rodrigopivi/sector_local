# FX_06 — Stable fountain veil candidate

Status: **plan committed; measurements pending.** This file is completed in the results commit.

## Candidate

- **Control:** the claim revision `d007e1e`, unchanged.
- **Candidate:** [`src/veilSampling.ts`](../../../src/veilSampling.ts), plus one call in [`src/fountainSpray.ts`](../../../src/fountainSpray.ts) after the veil's filters: `limitLevels(map)`.
- **Supported API:** the veil `DataTexture` gets an explicit chain `texture.mipmaps = [level 0, level 1]` and `generateMipmaps = false`.
  - three r180 allocates exactly `mipmaps.length` levels on both backends: WebGL 2 `texStorage2D(levels = 2)`, WebGPU `mipLevelCount: 2`.
  - It uploads both levels and skips mipmap generation.
- **Not used:** no GL interception, no global patch, no renderer or shared-file change, no dependency change.
- **Sampling:** the filter stays `LinearMipmapLinearFilter`.
  - Footprints between levels 0 and 1 interpolate.
  - Coarser footprints clamp to level 1, because the texture has no level 2. This is the effective sampling of QA_17's `TEXTURE_MAX_LOD = 1` arm.
- **Wrap:** S clamp to edge, T repeat. Both unchanged.
- **Alpha:** unchanged. The material is transparent, double-sided, `depthWrite: false` and single pass.
- **Level 1:** a 2×2 box average of the RGBA8 texels, rounded half up, with no colour-space conversion or premultiplication. Its hash is `42d67b1c`.
- **Revert:** set `VEIL_LEVELS = 0`, or remove the call. The texture then keeps three's generated chain.

## Predeclared plan

The plan is fixed in [plan.json](plan.json) and in `PLAN` in [`tools/veil-candidate.mjs`](../../../tools/veil-candidate.mjs). It was committed with the candidate, before any campaign run.

- **Primary:** candidate vs control, rainy Catedral, WebGL 2.
  - Design: 18 interleaved batches × 3 fresh launches × 48 captures per arm, giving 54 launches and 2,592 captures per arm.
  - Test: two-sided Fisher exact at launch level, α = 0.05.
- **Pileta:** rainy Pileta, WebGL 2, run separately in 6 batches of the same size. It is never pooled with Catedral.
- **Sparse controls:** a comparison is inconclusive unless the control has at least 6 of 54 launches with events (5 of 18 on Pileta).
- **Integrity:** no hooks in measurement builds. No retries, early stopping, masks for acceptance or baseline changes.
- **Preserved:** every failure, schedule, hash and alternative frame.
