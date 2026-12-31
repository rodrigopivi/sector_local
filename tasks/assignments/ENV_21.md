Iris, implement ENV_21 for SectorLocal: Arequipa in https://github.com/rodrigopivi/sector_local. Your QA_12 findings were integrated and independently reproduced. Make the foliage texture deterministic. Codex owns ART_03, photographic review and integration.

Owner iris
Base 0ce3e26bd8ccaade4a23423c963060548cf0e47b
New branch agent/env_21-iris

Fetch origin and fast-forward local main without disturbing existing work. Use a fresh isolated checkout based on the exact commit above. Read AGENTS.md, TASK.md section 3, tasks/README.md, tasks/ROADMAP.md, tasks/PARALLEL.md, tasks/in-progress/ENV_21_STABILIZE_LEAF_TEXTURE.md and tasks/evidence/QA_12/integration/README.md. Confirm the committed owner and scope on main before editing.

Write only the following paths.

- src/gardens.ts
- src/leafTexture.ts
- assets/runtime/foliage/
- tools/check-leaf-texture.mjs
- tests/leaf-texture.test.mjs
- tasks/evidence/ENV_21/

Keep scratch work in qa-output/ENV_21/. Preserve gardens(pavement) and its return value. Do not edit shared loaders, package files, existing tests, diagnostic tools, baselines or the board.

Start by testing a local runtime copy of the project's own tasks/evidence/QA_12/images/leaf-A-6a8aae00fb41.png. Preserve sRGB, alpha coverage, filtering, orientation, placement and silhouettes. Verify the decoded pixels and asset hash. Keep runtime imports independent of tasks/evidence. Document provenance in your evidence. If this approach changes the appearance, quantify the difference and explain the alternatives.

Compare against A and B numerically at dawn and rainy night. Run the QA_12 replay across fresh WebGL 2 launches under both default and DRIFT_CLOCK=raf timing, with WebGPU controls. Keep exact comparisons and record unrelated changes separately, especially the known WebGPU wet Pileta transient. Measure cold transfer and frame cost separately from npm test. Save reports, matched images and reproduction commands. Leave artistic approval to Codex.

Run npm run build, focused tests, npm test, python3 tasks/check.py, git diff --check and python3 tasks/dispatch.py scope ENV_21. Check scope before and after committing. Stage explicit paths and run git diff --cached --check. Use an ENV_21 commit title. Push only agent/env_21-iris. Return the tested SHA, evidence paths, results, limitations and proposed card update. Do not merge or close the card.
