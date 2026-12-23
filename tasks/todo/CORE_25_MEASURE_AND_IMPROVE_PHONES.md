# CORE_25 — Measure and improve phones

Milestone: A3
Depends on: CORE_24
Priority: optional
Owner: unassigned
Writes: tasks/evidence/CORE_25
Blocked by: none

## Outcome

On 2026-12-22 the owner tried the game on an iPhone. It works, but needs a lot of optimisation. Find out what is slow on a real phone, then improve the largest costs first. The owner offered the phone for measurements on 2026-12-22. What bothers them most is the blurred picture.

## Acceptance

- [ ] Measure a physical iPhone before any change: loading time, transfer, frame times against the 30 fps target, memory, heat over ten minutes and touch controls. QA_31's `serve.mjs` shows how to serve a page to a phone over HTTPS.
- [ ] Agree on targets with the owner, then fix the largest measured costs under cards of their own.
- [ ] Repeat the same measurements and an owner playtest on the phone. Desktop results do not get worse.
- [ ] Compare `?play` with `?play&sectors` ([GEO_09](../evidence/GEO_09/README.md)) on a landscape phone, over a full lap of the streets and after a lost graphics context.

## Evidence and handoff

2026-12-22 • First measurements and the target of a steady 30 fps are in [evidence](../evidence/CORE_25/README.md), the improvement in CORE_27. Heat over ten minutes and the touch controls are still to be measured. Record device, system, revision, commands, results and limits in `tasks/evidence/CORE_25/README.md`.
