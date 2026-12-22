# UI_01 — Localize settings

Milestone: A3
Depends on: UI_02
Priority: required
Owner: codex
Writes: src/orientation.ts, tests/traversal.test.mjs, README.md, src/settings.ts, src/language.ts, src/main.ts, src/walk.ts, src/tour.ts, src/lighting.ts, src/sunrise.ts, src/cities/arequipa/start.ts, src/cities/arequipa/market.ts, src/generative/city/encounter.ts, src/style.css, tests/settings.test.mjs, tasks/evidence/UI_01
Blocked by: none

## Outcome

Build Spanish-first menus and English toggle, difficulty and readable prompts. Include the UI_02 camera, resolution and ART_12 volume controls in both languages.

## Acceptance

- [x] Switch language mid-session with no missing strings. Check long labels in mobile landscape. Require rotation before playing in mobile portrait and preserve state across rotation.
- [x] Settings apply immediately, survive reload when storage works and degrade safely otherwise.

## Evidence and handoff

2026-12-21 • 4680166 • Spanish and English controls, difficulty-based hints and a landscape requirement for mobile. Combined build matched and 32 focused checks passed. Three full-suite failures passed serially. Headless emulation only. [Evidence](../evidence/UI_01/README.md).
