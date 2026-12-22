# CORE_05 — Stream and scale

Milestone: A3
Depends on: ART_03, UI_01, QA_28, CORE_23, GEN_34
Priority: required
Owner: codex
Writes: src/loading.ts, src/quality.ts, src/main.ts, src/cities/arequipa/start.ts, src/plaza.ts, src/fountain.ts, src/renderer.ts, src/settings.ts, src/style.css, src/walk.ts, tests/core_05.test.mjs, tasks/evidence/CORE_05, README.md
Blocked by: none

## Outcome

Implement progress, retry and staged loading. Tune Low, Medium, High and sustained High-to-Medium auto-adjustment.

Use the [CORE_23 measurements and proposed stages](../evidence/CORE_23/README.md). Build on GEN_34 encounter recovery and verify shared environment fallback before deferring street builders. Reserve implementation paths before dispatch.

## Acceptance

- [x] Follow up on QA_28 first-visit stalls after GEN_33. Measure actual walking separately from 48 rapid debug jumps, cold and warmed, pilot on and off on both backends. Test startup cost before adopting block preparation. Check that debug jumps use the frame loop and add a cold WebGL 2 regression. Coordinate launch edits with GEN_34.
- [x] Cold startup transfers under 30 MB including dependencies before control. Test delayed assets and failures.
- [x] Show stable switching under load, readable effects on Low and no external runtime requests.
- [x] Show visible loading progress on a throttled cold load, then exercise retry after an interrupted request. Confirm the first usable view stays responsive as deferred scenery arrives.

## Evidence and handoff

2026-12-21 • 8f1f3fe integrated as e3accc2. Staged launch, retry, local environment fallback, graphics tiers and GL resident preparation. High under throttle 24.98 MB through completion. Cold spikes remain. Headless only. Combined build byte-identical, 21 focused passes. Full suite 742 passed, two skipped, both bicycle timing failures passed in isolation on main. [Evidence](../evidence/CORE_05/README.md).
