# QA_19 — Verify Cathedral loop

Milestone: A3
Depends on: ENV_26
Priority: required
Owner: unassigned
Writes: tests/cathedralLoop.test.mjs, tools/cathedralLoop.mjs, tasks/evidence/QA_19
Blocked by: none

## Outcome

Verify the whole extension independently before QA_05. Exercise both street approaches, the complete lane, the rear entrance and all front returns on the combined production build. Preserve original comparisons and publish separate route evidence.

Use the [REF_05 map and review views](../evidence/REF_05/README.md) and [photo study](../../references/pasaje/README.md).

## Acceptance

- [ ] Record continuous keyboard and touch loops in both directions at walking, running and sprint speeds. Check pause, camera orbit, jump, reduced motion, player recovery and containment at every barricade end.
- [ ] Compare the five REF_05 views in dry daylight and wet night on both renderers. Check lighting, physical scale, readable routes, seated visitors, weather boundaries and rear-door story safeguards. Record any unverified real-world detail.
- [ ] Run npm test and the startup budget check. Compare bytes, frame times, calls and browser errors to the pre-extension build. Check existing plaza, interior and rooftop views. Report headless and device evidence separately.

## Evidence and handoff

Pending
