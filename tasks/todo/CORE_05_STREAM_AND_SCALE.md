# CORE_05 — Stream and scale

Milestone: A3
Depends on: ART_03, UI_01, QA_28, CORE_23
Priority: required
Owner: unassigned
Blocked by: none

## Outcome

Implement progress, retry and staged loading. Tune Low, Medium, High and sustained High-to-Medium auto-adjustment.

## Acceptance

- [ ] Cold startup transfers under 30 MB including dependencies before control. Test delayed assets and failures.
- [ ] Show stable switching under load, readable effects on Low and no external runtime requests.
- [ ] Show visible loading progress on a throttled cold load, then exercise retry after an interrupted request. Confirm the first usable view stays responsive as deferred scenery arrives.

## Evidence and handoff

Pending
