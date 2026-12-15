# QA_13 integration · 15 December 2026

Iris's 8dcea4a merged as 7a2e8fb. All 32 paths passed the claim check. The archive scan confirmed the two archived image hashes and five in-page changes. The eight focused tests and all 72 tests on combined main passed.

I counted frames whose hashes differed from the reference for their renderer and pose within each of the nine [original reports](../runs/). The single build produced 16 differences in 2,592 frames, eight strict failures and no page errors. Fifteen differences fall on water. The first rainy Catedral frame on WebGPU in sim1500 differs on bronze and hedges and should be tracked separately. One dry observation did not have a subsequent frame to establish recovery. Matching submission counts do not establish draw order. The presence of variation under both conditions of a comparison rules out a necessary condition, but a factor could still change the rate.

[Integrated replay](report.json) used the production build from npm test.

```sh
node tools/fountain-drift.mjs archive
node --test tests/fountain-drift.test.mjs
npm test
FOUNTAIN_DIR=qa-output/QA_13/integration/replay FOUNTAIN_LAUNCHES=2 FOUNTAIN_REPEATS=4 node tools/fountain-drift.mjs
```

Two fresh launches per renderer × three poses × four frames yielded 48 captures, six distinct renderer/pose images, zero variation within each group and zero errors. This checks integration only. It cannot establish that the original issue has disappeared. Keep strict comparisons, preserve transient frames and use QA_09 settling at QA_03. QA_14 can test the transparent layers in isolated builds.
