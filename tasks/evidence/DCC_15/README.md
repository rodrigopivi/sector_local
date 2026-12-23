# DCC_15 • Two stone doorways from photographs

24 December 2026

**The two stone types of generated house now have real doorways, modelled in Blender after two houses in the centre.** They stand on 21 houses along Jerusalén, Moral, Ugarte and Zela, and on a few in the northern streets. `?doors=old` draws the plain ones. Rodrigo has not judged them yet.

![Before, after, and at night with rain on WebGL 2](doors.jpg)

## Sources

Both photographs are in [references/doorways](../../../references/doorways/README.md) (Pitxiquin, CC BY-SA 4.0). They were studied, not used as textures.

| Part | House type | Seen in the photograph | Estimated or left out |
|---|---|---|---|
| Door A | ochre with pilasters | Two leaves up to the lintel, raised panels, a moulded frame around the lower four | Bevel depth. The four panels of the photograph differ a little from each other and here they do not |
| Door B | bare stone | Three square panels a leaf, reeded rails, a rosette at each corner | The worn carving inside the panels is left out |
| Pilasters A | ochre with pilasters | Flutes, a capital with a row of eggs, a plain foot | Number of flutes. The game's are white, after `santa-catalina/ugarte.jpg` |
| Pilasters B | bare stone | Plain shaft, stepped capital | The frieze above, with its small grooved blocks, is not modelled |
| Guard stones | both | Sloped stones at the feet of the jambs, clear in A | B hides them behind two people. They are used there too |

## How it works

`doorway.py` builds seven parts with the same tools as the balcony, now shared in `shared.py`. The balcony comes out unchanged. The packaged file is `src/northPilot/doorway.json`, 70 KB. The parts join the street's own mesh, so there is no extra draw. Shallow panels vanished in shade, so their edges carry a little fixed shading, lighter towards the sky.

## Cost

| | Triangles before | After | Geometry before | After | Meshes |
|---|---:|---:|---:|---:|---:|
| Jerusalén to Zela | 380,288 | 399,914 | 30.9 MB | 32.7 MB | 12 |
| Northern houses | 67,999 | 70,135 | 4.7 MB | 4.9 MB | 4 |

The figures are before the packing of CORE_35. **Frame time was not measured, and no phone was used.**

## Tests

`tests/dcc_15.test.mjs`: every face points outward, the doorway fits every width, height and bay, and no other house type changes. All test files: 1,101 passed, 0 failed, 0 cancelled, 7 skipped (they need Blender or private files).
