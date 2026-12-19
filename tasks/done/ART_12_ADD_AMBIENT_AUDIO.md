# ART_12 — Add ambient audio

Milestone: A3
Depends on: UI_02
Priority: required
Owner: codex
Writes: src/ambience.ts, src/main.ts, src/settings.ts, src/walk.ts, src/plaza.ts, src/rain.ts, src/style.css, tests/settings.test.mjs, tests/ambience.test.mjs, tasks/evidence/ART_12
Blocked by: none

## Outcome

Add spatial fountain water, city murmur, pigeon wings and Cathedral bells from local, licensed assets. Track asset rights.

## Acceptance

- [x] Audio starts after a user gesture, respects pause and volume, and changes inside the nave.
- [x] Record transferred bytes and confirm no external requests.

## Evidence and handoff

2026-12-18 • e285941 • npm test 444/444. Original procedural sound, saved volume, sheltered rain and nave attenuation. Chrome desktop and emulated touch passed activation, pause, mute and reload. No audio downloads or external requests. [Stereo preview and checks](../evidence/ART_12/README.md). Physical phone listening still open.
