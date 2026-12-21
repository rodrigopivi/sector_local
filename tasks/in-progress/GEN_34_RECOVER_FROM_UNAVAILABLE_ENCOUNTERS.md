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

- [ ] Test future schema, truncation, HTML, 404, wrong city, unregistered outfit, displaced counter and redirect with and without `&play` on both renderers. Compare the spawn, input and camera to ordinary `?play`. Test an unknown pilot name without a network request.
- [ ] Show a readable, politely announced error with Spanish and English copy. Allow dismissal or enough time to read. Keep field paths for authors and suppress raw exception text.
- [ ] Prove there are no surviving pilot objects, blockers, input locks, extra pilot requests or save changes. Include a failed mount after validation. Confirm valid encounters still work.

## Evidence and handoff

Pending. Reserve paths before dispatch. Record the revision, reproduction, focused checks and remaining limits in `tasks/evidence/GEN_34/`. Follow the [review protocol](../ROADMAP.md) for runtime and visual changes.
