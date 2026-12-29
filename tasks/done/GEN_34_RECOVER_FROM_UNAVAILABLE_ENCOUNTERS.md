# GEN_34 — Recover from unavailable encounters

Milestone: A3
Depends on: QA_28, GEN_33
Priority: required
Owner: iris
Writes: src/main.ts, src/generative/launchRecovery.ts, tests/gen_34.test.mjs, tasks/evidence/GEN_34
Blocked by: none

## Outcome

QA_28 B5. A failed pilot link currently leaves the player in the tour unless the URL includes `&play`. Handle the failure at the launch boundary in `src/main.ts`. Coordinate with CORE_05 on who owns startup. Keep ordinary tour launch unchanged.

## Acceptance

- [x] Test future schema, truncation, HTML, 404, wrong city, unregistered outfit, displaced counter and redirect with and without `&play` on both renderers. Compare the spawn, input and camera to ordinary `?play`. Test an unknown pilot name without a network request.
- [x] Show a readable, politely announced error with Spanish and English copy. Allow dismissal or enough time to read. Keep field paths for authors and suppress raw exception text.
- [x] Prove there are no surviving pilot objects, blockers, input locks, extra pilot requests or save changes. Include a failed mount after validation. Confirm valid encounters still work.

## Evidence and handoff

2026-12-21 • Accepted 7378983 (runtime c1c973b, test f739a5e) on combined main a08fc05 with SL_01 4a19ee8. [Evidence](../evidence/GEN_34/README.md). Build and focused GEN_03, GEN_12, GEN_34 and SL_01 checks passed 27/27. All 40 failed launches restored walking on WebGPU and WebGL 2. Development captures matched ordinary play for camera, objects, 629 blockers, prompts and storage. The bilingual notice is readable and dismissible at both captured sizes, with substantial upper-centre occlusion on portrait screens. ARIA markup checked only. Headless Chrome, no physical devices.

The combined check held the Portales residents binary until after the 15 s SL_01 crowd wait expired. Both renderers restored (0, 0.055, 35), accepted movement after the late response and kept the encounter inactive. The Portales display seed can remain after failed mount. The worker full run had two riding timing failures and the optional GNM skip.

The combined serial riding file passed 3/3 on both renderers and emulated touch. Timing sensitivity under load remains unresolved.
