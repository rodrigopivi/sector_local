# QA_19 — Verify Cathedral loop

Milestone: A3
Depends on: ENV_27
Priority: required
Owner: iris
Writes: tests/cathedralLoop.test.mjs, tools/cathedralLoop.mjs, tasks/evidence/QA_19
Blocked by: none

## Outcome

Verify the whole extension independently before QA_05. Exercise both street approaches, the complete lane, the closed rear gate and all front returns on the combined production build. Preserve original comparisons and publish separate route evidence.

Use the [REF_05 map and review views](../evidence/REF_05/README.md) and [photo study](../../references/pasaje/README.md).

## Acceptance

- [x] Record continuous keyboard and touch loops in both directions at walking, running and sprint speeds. Check pause, camera orbit, jump, reduced motion, player recovery and containment at every barricade end.
- [x] Compare the five REF_05 views in dry daylight and wet night on both renderers. Check lighting, physical scale, readable routes, seated visitors, weather boundaries and rear gate containment. Record any unverified real-world detail.
- [x] Run npm test and the startup budget check. Compare bytes, frame times, calls and browser errors to the pre-extension build. Check existing plaza, interior and rooftop views. Report headless and device evidence separately.

## Evidence and handoff

16 December 2026 • Iris 19a6896, integrated 1370189. [Original 14 production loops, REF_05 views and comparisons](../evidence/QA_19/README.md) cover ENV_27. [Integration review](../evidence/QA_19/integration/README.md) updates the route, rail contact checks and speed sampling for ENV_29. All paces and directions passed simulation. Two opposite production sprints passed, one keyboard and one emulated touch after a timing correction. No browser errors. Startup budget 14,915,451 of 30,000,000 bytes. Focused 16/16, npm test 290/292 with canvas timeout and empty temporary label. Both files passed serially 16/16. Board and scope checks passed. Headless only. Open findings include the first rear gate view stall, empty terraces, west turn visibility, load variation and physical phone testing.
