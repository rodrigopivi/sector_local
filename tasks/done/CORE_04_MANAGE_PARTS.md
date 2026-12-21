# CORE_04 — Manage parts

Milestone: A3
Depends on: CORE_07
Priority: required
Owner: iris
Writes: src/progression, tests/progression.test.mjs, tasks/evidence/CORE_04
Blocked by: none

## Outcome

Create explicit Part transitions, objective events, idempotent triggers and versioned start-of-Part checkpoints.

## Acceptance

- [x] Restore fixture states for Parts 1–5 with correct spawn, inventory, seals and world mood.
- [x] Test denied storage, corrupt data, repeated triggers and new game reset with try/catch.

## Evidence and handoff

2026-12-16 • Iris a01915c merged as f7b7351. Scope verified, node --test tests/progression.test.mjs 15/15, npm test 180/180, python3 tasks/check.py passed. [Review evidence](../evidence/CORE_04/README.md) and [fixtures](../evidence/CORE_04/fixtures.json). Coordinator also tested default localStorage in isolated headless Chrome via Vite. Called jumpTo for each Part, reloaded the page, created a fresh session and verified restored status and Part for all five. New game then reloaded empty. Safari private mode remains untested.

Accepted [story events](../../src/progression/README.md), yaw in radians facing −Z at zero, sector-zone-arequipa/progression key and save-before-notify with queued nested events. Keep the organ last for dusk and the fixed Part 5 starting inventory for consistent retries. Spawns and mood levels remain provisional, REF_02/03 facts null. STORY_01 will connect validated interactions to state. Restore spawn yaw through the turn controller when wiring placement. No scene or UI hookup in this card.
