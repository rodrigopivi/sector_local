# QA_20 — Verify the San Francisco round trip

Milestone: A3
Depends on: ART_19, QA_19, ENV_41, ENV_42, ENV_43
Priority: required
Owner: codex
Writes: tools/sanFranciscoLoop.mjs, tools/cathedralLoop.mjs, tests/sanFranciscoLoop.test.mjs, tasks/evidence/QA_20
Blocked by: none

## Outcome

Verify the combined production build before QA_05. Follow real controls from spawn past Flores, the passage, Moral, Ugarte and Zela to the church and park. Return through the passage and Santa Catalina. Repeat in reverse.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Cover walk, automatic run, sprint, jumps, camera orbit, pause and focus recovery with keyboard and simulated touch. Test both sidewalks, central route, crossings with traffic, park access and all new barriers. Rerun the original Cathedral loop.
- [x] Match 02–10, 12–13 and 16–18 with fixed cameras in dry daylight and wet night on WebGPU and WebGL 2. Review distant church visibility, close corner flashes, pedestrian safety, gates and indoor rain exclusion.
- [x] Compare pre-extension and final cold transfer, worst reveal, sustained fps, p95 frame time, draws and console logs on High and Low. Report physical device gaps separately. Fail on leaks, stalls blocking traversal or broken routes and attach passing reruns.

## Evidence and handoff

18 December 2026 • Driver 85f6ff5, evidence 7675d45. Two production round trips, original Cathedral loop and 110 focused tests passed. 112 fixed views on WebGPU and WebGL 2, dry and rainy. Maximum transfer 24,823,079 B. Headless only. First-view freezes of up to 6.72 s recovered without blocking route completion. CORE_10 must address them before QA_05. [Evidence and limitations](../evidence/QA_20/README.md).
