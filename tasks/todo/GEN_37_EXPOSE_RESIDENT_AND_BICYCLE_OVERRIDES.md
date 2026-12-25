# GEN_37 — Expose resident and bicycle overrides

Milestone: A3
Depends on: SZ_01
Priority: optional
Owner: unassigned
Blocked by: none

## Outcome

QA_28 B6. Use the GEN_04 scenario resolver for authored resident and display bicycle variations. Coordinate the packaging and pilot host changes with GEN_36. Keep gameplay bicycle handling unchanged.

MOD_22 removes the study and `src/generative/resolve.ts`, which this card names. Its evidence lists what went and the last commit that has it. Plan this card anew before it starts.

## Acceptance

- [ ] Document and test one validated data path for lean, steer, gesture, heightM and idleLook. Reject unknown properties and invalid ranges at the authored field. Demonstrate the night preset through the same path.
- [ ] Track the live gaze for height changes or reject differences over 3 cm from the anchor. Verify both shoulders, reduced motion and camera release.
- [ ] Capture each changed property against the default and verify seeded identity, crowd parity, unchanged shared assets and consistent casting data.

## Evidence and handoff

Pending. Reserve paths before dispatch. Record the revision, reproduction, focused checks and remaining limits in `tasks/evidence/GEN_37/`. Follow the [review protocol](../ROADMAP.md) for runtime and visual changes.
