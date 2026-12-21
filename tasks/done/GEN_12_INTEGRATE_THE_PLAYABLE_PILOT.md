# GEN_12 — Integrate the playable pilot

Milestone: A3
Depends on: GEN_05, GEN_06, GEN_07, GEN_08, GEN_09, GEN_10, GEN_11
Priority: required
Owner: codex
Writes: public/pilot, src/lighting.ts, src/generative/pilot.ts, src/generative/pilotCity.ts, src/main.ts, src/plaza.ts, src/traversal.ts, src/walk.ts, src/input.ts, src/pedestrians.ts, src/ambience.ts, src/style.css, content/pilot/index.json, content/pilot/catalog.json, content/pilot/variants, tools/generative/packagePilot.mjs, tests/gen_12.test.mjs, tasks/evidence/GEN_12
Blocked by: none

## Outcome

Wire the six existing records into one opt-in local pilot from a single entry point. Validate before construction, prepare ahead of interaction and return cleanly to exploration. Keep normal startup unchanged.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Keeper integration decisions

- Codex owns the trusted city policy in `src/generative/pilotCity.ts`. Register `keeper.market` there and in the authored catalog. Keep the GEN_03 test inventory separate. Never infer host permissions from pack contents.
- Default to the standard jacket by day and the cream `keeper.market` knit for the night preset through data. Respect explicit outfit choices and keep the selected outfit stable throughout the session, including weather changes.
- Budget one warm, unshadowed local light. Prewarm it before interaction. Start with the [GEN_09 trial](../evidence/GEN_09/README.md) at (120.42, 2.04, −69.89), 0xffdfbc, 2.4 cd and 2.6 m range. Fade it in for night conversation and clear it on every exit. Check eyes, stone and hair spill on both renderers with both outfits.
- Share one parse of residents.bin and the crowd atlas and materials. Frame the live `gaze()` after height overrides. Keep the entrance clear, route pedestrians around the keeper and release both the keeper collider and bicycle obstacle on teardown.

## Acceptance

- [x] Walk and use touch to approach, speak, switch view, skip or finish and reload. Cancel at each stage, revisit ten times and prove one shopkeeper, one bicycle obstacle and one reward. Preserve free walking and riding outside.
- [x] Run a second valid pack using only data changes. Test invalid pack fallback, actor and camera cleanup, no debug hooks in production and no unrequested pilot resources on the ordinary route.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • caf2cc2, 0393752 • [Playable route, matched views, commands and measurements](../evidence/GEN_12/README.md). Two pack revisions plus a night preset, isolated pilot save, reversible camera, inspection, keyboard and touch, ten cancellations and ten teardown cycles. Build and four focused tests passed. Final concurrent run 674/677, all three failures passed individually. Headless only. Check cold WebGL 2 startup, debug teleport timing and device coverage at QA_28 before adoption.
