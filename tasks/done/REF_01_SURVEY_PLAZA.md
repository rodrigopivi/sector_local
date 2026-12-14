# REF_01 — Survey plaza

Milestone: A1
Depends on: none
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Map the four frontages, paths, fountain and camera positions against the photo index. Use metres, north and an explicit origin.

## Acceptance

- [x] Publish an annotated plan with photo IDs, estimates and confidence.
- [x] Separate the 105 m frontage estimate from road widths and walking distances.

## Evidence and handoff

2026-12-14 • [Annotated layout, source notes and camera table](../evidence/REF_01/README.md) · [Geometry](../evidence/REF_01/plan.json)

Ran `python3 tasks/evidence/REF_01/check.py`. Seven camera origins clear the mapped footprints. Four frontage lengths and central extent checked. ENV_01 can use the local coordinates. REF_04 must verify skyline framing. Street widths and camera heights remain estimates.
