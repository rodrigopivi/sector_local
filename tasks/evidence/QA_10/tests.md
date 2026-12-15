# QA_10 · Test-suite runs

Full suite (`node --test tests/*.test.mjs`, after `npm run build`) on one Mac, run one at a time, each with a 900 s limit. "Pass" means exit 0 with every test passing. The `# failed 1 WebGL 2` line in each log is the `shell.test.mjs` diagnostic for its `failed` adapter mode, not a test failure.

| `tests/startup-budget.test.mjs` | Runs | Result |
| --- | --- | --- |
| Not included (base `1694ac8` tests only) | 5 | 5 pass (32/32) |
| Aggregation, fixture and full production-plaza measurement (`e62a108`) | 3 | 1 pass. 1 WebGL 2 timeout in `plaza.test.mjs` (`canvas[data-backend="WebGL 2"]`, 30 s). 1 hang in `shell.test.mjs`, killed after about 10 min |
| Aggregation and fixture, fixture on the GPU (`beff47d`) | 3 | 2 pass (34/34). 1 hang after test 31, in `sunrise.test.mjs` or `terrain.test.mjs`, stopped by the 900 s limit |
| Aggregation and fixture, fixture Chrome with `--disable-gpu` (final) | 4 | 4 pass (34/34) |

Each failure was in a browser test outside QA_10, and the QA_10 tests passed in every run. Extra GPU load running in parallel with the other files' browser tests appears to expose waits without timeouts in `shell.test.mjs` and `sunrise.test.mjs`; that is a reading of 3 failures, not a proven cause. The final test keeps its Chrome off the GPU. The production measurement runs through the tool (`runs/a`, `runs/b`) instead of the parallel suite.
