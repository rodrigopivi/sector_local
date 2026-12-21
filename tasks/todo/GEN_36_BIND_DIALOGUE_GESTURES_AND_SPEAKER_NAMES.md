# GEN_36 — Bind dialogue gestures and speaker names

Milestone: A3
Depends on: SZ_01
Priority: optional
Owner: unassigned
Blocked by: none

## Outcome

QA_28 B1 and B2. Wire GEN_10 dialogue cues into the GEN_07 resident and resolve resident labels from casting data and player labels from the installed city. Keep this independent of optional voice recordings.

## Acceptance

- [ ] Play wave and nod exactly once on their lines. Stop on advance, skip, cancellation and departure. Preserve the GEN_07 interruption bound below 0.03 rad and reduced-motion scales of 0.6 for wave and 0.5 for nod.
- [ ] Reject gestures on unsupported speakers before building actors. Identify the authored line. Test a data-only change and capture the resulting gesture.
- [ ] Validate bounded plain-text names. Fall back from English to Spanish to the ID. Verify long names at 320 × 568 and in landscape touch. Preserve existing packs.

## Evidence and handoff

Pending. Reserve paths before dispatch. Record the revision, reproduction, focused checks and remaining limits in `tasks/evidence/GEN_36/`. Follow the [review protocol](../ROADMAP.md) for runtime and visual changes.
