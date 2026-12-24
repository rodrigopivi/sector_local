# GEN_54 — Describe houses in data files

Milestone: A3
Depends on: CORE_40, MOD_02
Priority: optional
Owner: unassigned
Writes: content/houses, content/schema/houses.v1.schema.json, src/generative/architecture, src/northPilot/build.ts, src/jerusalen/street.ts, tools/houses, tests/gen_54.test.mjs, tasks/evidence/GEN_54
Blocked by: none

## Outcome

The rules choose every house on the newer streets, and nobody can say that a given lot is a yellow house with an iron gallery without changing code. Let a JSON file for each street set any of type, floors, height, colour, doors, windows, balcony and trade for a lot by its stable ID. The rules fill in what is left out. This is the way to put the houses of the photographs in their places. It does not save memory by itself.

## Acceptance

- [ ] With no entries every street is identical to today (geometry hash). One entry changes that house and no other.
- [ ] A tool lists the lots of a street with their IDs and positions, and prints the current choice as JSON to start from.
- [ ] Bad entries are refused with the file, the lot and the reason. Each entry says whether it comes from a photograph or is a guess. No real business names or faces.
- [ ] Set five real houses from photographs with an open licence or by Rodrigo, and compare pictures.

## Evidence and handoff

Pending.
