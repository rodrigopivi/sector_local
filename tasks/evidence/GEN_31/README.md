# GEN_31 • Measured Mercaderes placement

Base a877884, claim 06cffce. Use [content revision 2](../../../content/fixtures/gen31/mercaderes.json) for GEN_04 and the pilot adapters. Schema and generator remain v1. Revision 1 is the GEN_01 conformance input and the GEN_02 negative placement control. Its yaw puts three anchors off the floor. Preserve both original copies and all reference digests.

The new pack uses the [GEN_02 proposal](../GEN_02/README.md#candidate-anchors). The facade origin has zero clearance and is a coordinate frame only. The counter moves 15 cm toward the street. The stand includes its quarter-turn already. Use its resolved yaw directly. The older probe reports that rotation separately under bike.yaw.

The GEN_03 compiler normalizes both revisions. Tests require identical records and catalog data except for the approved pose fields. The independent GEN_02 transform resolves all five compiled anchors against marketFloor within 0.51 mm and 0.000051 rad of the rounded reference. All four corners of the parked footprint using current BIKE dimensions lie on level pavement beyond the 2.2 m pedestrian strip.

The day view shows two shoppers by the textile window and an open approach to the central door. The rainy over-the-shoulder view shows a dark pier against lit merchandise. Check the actual keeper in GEN_07 and GEN_09. This fixture adds no runtime character, light or startup binding. The 31 production files still match the preserved 4acb08b build.

```sh
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python node --test tests/gen_*.test.mjs tests/mercaderes*.test.mjs
python3 tasks/dispatch.py scope GEN_31
python3 tasks/check.py
```

Combined tests passed 99/99 with the offline GNM input enabled. Scope and board checks passed.
