# DCC_02 · Offline exchange contract

Base 107f36e. Implementation 28d6440. [Contract and reproduction](../../../tools/blender/contract/README.md)
and [input](../../../content/fixtures/dcc02/door.json). Node 22.19.0 on macOS arm64.
The contract and demo require local read access only. The optional native suite used
the verified DCC_01 installation in offline background mode outside the agent sandbox.

```sh
node tools/blender/contract/demo.mjs
node --test tests/{dcc_01,dcc_02,gen_01,gen_05}.test.mjs
DCC_01_TEST_BIN="$PWD/qa-output/DCC_01/Blender.app/Contents/MacOS/Blender" node --test tests/{dcc_01,dcc_02,gen_01,gen_05}.test.mjs
python3 tasks/dispatch.py scope DCC_02
python3 tasks/check.py
```

Nine DCC_02 checks passed. The combined selection passed 68/68 with Blender,
66 passes and two native skips without it. No runtime, dependency, schema or visual
change. The full game suite was not rerun for this tools-only card.

The control uses the [DCC_01 normalized report](../DCC_01/report.json) and recipe
at ff54ea1. The measured handle extends toward negative engine Z. Local bounds
are [−0.6, 0, −0.12] to [0.6, 2.4, 0.04] m. The hinge at [−0.6, 1.2, 0]
lands at [10, 4.2, −7.4] with parent [10, 3, −8] and yaw π/2. Forward becomes
[−1, 0, 0]. Three.js world transforms independently match the calculation.
Two door consumers shared two material loads and released both registry entries.

The trusted demo key is study.door.left. The 185-byte measurement control represents
two boxes. Triangle and draw values are illustrative until export. This is neither a
shipped asset nor a visual approval. DCC_03 must export and validate actual GLBs,
check imported geometry against these anchors, measure real costs and keep the
last approved revision on failed export.
