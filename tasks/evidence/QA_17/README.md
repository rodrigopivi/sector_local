# QA_17 — Veil LOD limit

Status: analysis plan and instrumentation check committed before any campaign data. Results follow in a later commit.

- Claim: `f0296c1`; starting revision `f0296c1c17538102280b7fb35e9f105abb8705f4` (origin/main).
- Tool: `tools/fountain-lod.mjs`; tests: `tests/fountain-lod.test.mjs`.
- Machine: headless Chrome via Playwright, WebGL 2 through three r180's WebGPURenderer fallback backend. WebGPU is out of scope.

## Method

Every arm serves the same production bundle (`builds.json`: production build = `dist/`; each arm differs only in `index.html`, and removing the injected tag gives the production file back). The tag is one classic script, `lodHook(mode)`, placed first in `<head>`. It:

1. Selects the veil texture: a 64×256 `texStorage2D` with 9 levels, RGBA8, and a level-0 upload whose FNV-1a hash is `3ca90ac1` (QA_16 inspection).
2. Right after three's `generateMipmap` on that texture, issues the same two calls in every arm with arm values:

   | Arm | `TEXTURE_MIN_FILTER` | `TEXTURE_MAX_LOD` |
   | --- | --- | --- |
   | control | three's value (`LINEAR_MIPMAP_LINEAR`) | 1000 (GL default) |
   | lod-0-1 | three's value | 1 |
   | base-only | `LINEAR` | 1000 |

   The GPU-generated chain is the same in all arms. No CPU chain is used.
3. Before each draw whose program samples the veil (shadowed bindings plus sampler uniforms), checks the expected state. On veil draws 1–4 and every 32nd after that, it also queries the real GL state: bound texture identity, sampler object, filters, LOD range, base and max level, immutable levels, and the sampler uniform. Mismatches go to `console.error`, which the QA_13 replay counts as page errors. A plain-data summary is kept on `window.__gpu.lod`, which the replay copies into each page's marks.

three r180's fallback never writes `TEXTURE_MIN_LOD`/`TEXTURE_MAX_LOD` and binds no sampler objects. The hook also counts any parameter write on the target after the override.

## Instrumentation check (`inspect.json`)

`node tools/fountain-lod.mjs inspect` ran rainy Catedral and Pileta with each arm. It records the real state, reads back every level through a framebuffer, and renders `textureLod(veil, uv, lod)` probes for lod 0, 1, 2, 4 and 8 offscreen, using the texture's own state. Each probe is then matched against a CPU bilinear sample of every read-back level.

| Arm | Real state | Draw-time state | Probe: lod → level sampled |
| --- | --- | --- | --- |
| control | MIN `LINEAR_MIPMAP_LINEAR`, MAX_LOD 1000 | same; no sampler; bound | 0→0, 1→1, 2→2, 4→4, 8→7/8 (1×2 and 1×1 indistinguishable) |
| lod-0-1 | MIN `LINEAR_MIPMAP_LINEAR`, MAX_LOD 1 | same | 0→0, 1→1, 2→1, 4→1, 8→1 |
| base-only | MIN `LINEAR`, MAX_LOD 1000 | same | 0→0, 1→0, 2→0, 4→0, 8→0 |

- Common to all arms and both views: one target, level-0 hash `3ca90ac1`, one generation, one override, no later writes, no sampler binds, no hook failures, MIN_LOD −1000, base 0, max level 1000, 9 immutable levels, unit 0 sampled by `nodeUniform1`.
- About 94 veil draws per page, with 6 real checks.
- Probe error against the matched level: at most 0.5.
- The read-back chains are byte-identical across all three arms and both views, and identical to QA_16's GPU levels.
- **Verdict: the limit is effective and isolated, so the campaign may proceed.**

## Predeclared analysis (`plan.json`)

- **Primary:** lod-0-1 vs control, launch level (launches with any capture off the arm's own reference), Fisher exact two-sided, α = 0.05.
- **Secondary:** base-only vs control (benchmark, same test). lod-0-1 vs base-only is descriptive. Capture-level tests are secondary.
- **Sample:** 18 batches × 3 launches × 48 captures per arm, rotated. Fixed in advance: no early stopping, retries or dropped batches.
- **Sparse control:** with 54 launches per arm, a reduction can reach p < 0.05 only if the control has at least 6 launches with events. Below that the result is inconclusive.
- **Pileta confirmation:** run when lod-0-1 has fewer launches with events and p ≤ 0.25. The confirmation is 6 batches, control vs lod-0-1, reported separately and never pooled.
- **Overlap and instrumentation sensitivity:** contested or ineffective runs are excluded in a sensitivity pass. A changed category is reported as contested.
- **Water classification** uses the no-veil mask of the same pose.

## Commands

```sh
npm run build
node tools/fountain-lod.mjs inspect                      # qa-output/QA_17/inspect.json
LOD_DIR=tasks/evidence/QA_17 node tools/fountain-lod.mjs plan
node --test tests/fountain-lod.test.mjs
```
