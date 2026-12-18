# CORE_11 — Smooth street entry, rain and bench transitions

Milestone: A3
Depends on: CORE_10, ENV_44
Priority: required
Owner: codex
Writes: src/plaza.ts, src/main.ts, src/renderer.ts, src/lighting.ts, src/rain.ts, src/pedestrians.ts, tests/rain.test.mjs, tests/sanFranciscoWalkers.test.mjs, tasks/evidence/CORE_11
Blocked by: none

## Outcome

Address the reported first-entry and rain stalls and the disappearing bench visitor before localization.

## Acceptance

- [x] Measure the plaza exit and rain toggle before and after on both renderer paths.
- [x] Fade in rain and wet paving while preserving dry dawn and sheltered areas.
- [x] Verify continuous bench transitions including the descent and return to standing.

## Evidence and handoff

5d97290 • No gap over 45 ms at the street boundary in either headless renderer. First rain peak 33–34 ms. Verified gradual wetting, dry dawn cancellation, ENV_45 clearance and continuous bench contact. npm test 437/439, both failing browser files passed isolated reruns. Remaining early WebGL hitch at spawn. See [measurements and poses](../evidence/CORE_11/README.md).
