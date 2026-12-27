# QA_37 — Check worker cancellation under load

Milestone: A3
Depends on: ENG_02
Priority: optional
Owner: unassigned
Writes: tests/eng_02.test.mjs, tasks/evidence/QA_37
Blocked by: none

## Outcome

Investigate the intermittent worker replacement seen during MOD_26 integration at 0aeab0ed. In the full suite, the cooperative cancellation test at tests/eng_02.test.mjs line 27 recorded two cancellations, one replacement and one worker. The expected replacement count is zero. All 12 checks passed in isolation.

## Acceptance

- [ ] Distinguish late startup from a worker that ignores cancellation. Preserve coverage for queued, cooperative and stubborn jobs.
- [ ] Demonstrate reliable results under contention and in isolation. If the runtime needs repair, scope that change separately.

## Evidence and handoff

Pending
