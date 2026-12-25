# QA_33 — Browser tests that never ended

25 December 2026. **Repaired: a Chrome that locks up at its start is ended after 30 s and another one started, three at most.**

## Cause

Twice that day `tests/capture.test.mjs` waited for ever, 18 and 15 minutes until somebody stopped it. Chrome lived, used no processor time and had no page. In the second case its main thread stood in macOS itself, in `rbs_acquire_appnap_assertion` and `-[RBSConnection acquireAssertion:error:]`, called from its event loop. So neither the game nor the test was at fault (macOS 15.6.1, Chrome 159, headless). In the first case nobody looked at the thread. Playwright gives `newPage` no time limit.

Such a lock may also explain earlier failures of the kind "Chrome did not start". That was not checked.

## Change

- `tools/chrome.mjs` has the one `launch` for tests and for the capture, start-up and profile tools. It opens and closes a trial page within 30 s. Chrome gets a mark of its own on the command line, so that exactly this one can be ended, since a locked Chrome does not hear `close()`.
- `plaza` waits 60 s for its first picture instead of 10. A start with a driver that knows no shaders takes about 11 s alone since CORE_49.
- Each run of the capture tool inside its test may take 5 minutes. A usual one takes well under one.

Other tools still start Chrome directly. They run by hand, where a hang is seen.

## Checks

`tests/qa_33.test.mjs` freezes a real Chrome right after its start. The launcher ends it and hands over a working one. The first version failed this test, because `pkill` took the mark for an option.

Full run at `a282710`: unit tests 1356 pass, 7 skipped, none fails. Browser tests 58 of 58. No Chrome locked up in that run, so the real lock has not been met with the repair in place yet.
