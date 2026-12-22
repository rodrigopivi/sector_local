# QA_32 • Blender pipeline review

2026-12-22. Reviewed DCC_08 at 68f813b, then repeated the affected checks at cbf0357, which includes the flicker fix 768ec75. Headless Chrome on an Apple M4 Max. No physical phone or laptop screen was used.

## Decision

| Part | Verdict | Reason |
|---|---|---|
| Recipe, export, packaging and loading of untextured building parts | **Pass** | Reproducible, small, safe to switch off, no measurable cost |
| San Francisco portal, near level | **Hold** | Its ornament contradicts photographs of the real doorway |
| San Francisco portal, middle level | **Hold** | Same shape with less detail |
| Baked and compressed textures, characters, vehicles | **Not decided** | The portal uses none of them |

The ordinary game keeps the procedural door. I suggest that the coordinator releases DCC_06 for untextured architectural parts only, with a photograph of each part required before it is modelled. DCC_11 and DCC_12 stay blocked, because this study says nothing about rigs or vehicles.

The owner agreed on 2026-12-22. The study has done its job of validating Blender, and is richer in detail than the current door. The brick correction and further models wait until other priorities are done.

## Why the portal is held

Two photographers on Wikimedia Commons show the same doorway: [detail of the entrance](https://commons.wikimedia.org/wiki/File:Detalle_Portada_de_ingreso_de_la_iglesia_de_San_Francisco,_Arequipa.jpg) and [front view, 2023](https://commons.wikimedia.org/wiki/File:Arequipa,_Iglesia_de_San_Francisco,_2023_(01).jpg), both CC BY-SA 4.0. They were used to judge only. None is copied here and none may become a texture without its licence terms.

| | Photographs | Blender study |
|---|---|---|
| Material | Thin coursed brick with pale joints | Smooth red stone blocks |
| Arch | One ring of many thin radiating bricks | 21 blocks in two colours with flowers |
| Keystone | None | Projecting, with a flower |
| Jambs | Plain brick pilasters with a moulded brick cap | Eight flower panels a side |
| Above the arch | Two round brick rosettes | Nothing |
| Door | Outer leaves open in both, their face is not visible | Sixteen panels, a wooden fan and ring pulls |

DCC_08 states that these ornaments are estimates. They are well made, but they make the church less recognisable. Carved stone does exist on [another doorway of the church](https://commons.wikimedia.org/wiki/File:Portada_de_la_iglesia_de_San_Francisco,_Arequipa.jpg), whose plank door with rows of studs looks closer to the current procedural door. The procedural surround has the right layout, but also lacks the brick courses.

[Current door left, study right](doors.jpg), at cbf0357. The study gains clear depth and joinery within a few metres. From Zela the two look nearly the same.

**Smallest corrective study.** Change `portal.py` only: a ring of thin radiating bricks, coursed brick jambs with a moulded cap, no flowers and no keystone. Keep the size, sockets and levels. Ask the owner for a photograph of the closed outer door before modelling its leaves. Then repeat this review for the picture alone.

## What was checked

- **Rebuild.** Two runs of the pinned Blender 4.5.18 in empty folders gave the packaged file, byte for byte (`8270711d…`). The executable matches its pin and signature. The glTF validator reports no errors and no warnings.
- **Rights.** The recipe is original geometry without images, downloads or links.
- **Independence.** The game builds without Blender. The ordinary launch requests neither the study code nor the model.
- **Tests.** The five Blender tests that `npm test` skips were run here: 31 of 31 pass in their four files.
- **Comparison.** The DCC_08 matrix was captured again at 68f813b: 80 pairs, 8 distance sweeps, 80 rollbacks and 10 walks pass its verifier. The 10 walks also pass at cbf0357, including a missing file, a damaged file and a cancelled load. The matrix itself was not repeated there.
- **Switching**, `switch.mjs`. CORE_27 and CORE_29 changed shadows and first drawing on phones after the study. In 20 changes over phone and desktop settings on both renderers, no frame lacked a door, showed two, or had the wrong door in a shadow map. At rest at most 0.03 % of the pixels differ from a full redraw. The longest frame was 103 ms with the processor slowed four times, on returning to the old door. It rounds to the 100 ms gate and should be measured on a phone.
- **Cost**, `cost.mjs`. Three starts per renderer and setting. The median change of the 95th percentile is -0.6 to +1.2 %, against a gate of 10 %. Measuring the control against itself varies by -3 to +1.1 %. The study needs 8 fewer draws and 45,296 more triangles over all passes. A first version with too few samples gave changes from -64 to +153 %, all noise.
- **Flicker**, `shimmer.mjs`, share of doorway pixels that jump and return while the camera slides:

| | Current door | Study |
|---|---|---|
| Before 768ec75: threshold, forecourt, street | 2.08, 1.37, 0.99 % | 0.16, 0.47, 0.39 % |
| With 768ec75 | 0.01, 0.11, 0.20 % | 0.05, 0.15, 0.14 % |

The old door flickered because two stone faces shared one plane. Codex's fix removes that. Since then neither door has an advantage.

## Not tested

Real phone and laptop speed, heat and memory with the study. Cold network loading. Driver memory after repeated visits. Textured parts, transparent parts, moving doors, several Blender parts at once. Blender on Windows, Linux or Intel Macs. The authoring time was not recorded.

## Reproduce

```sh
node tasks/evidence/CORE_25/phone.mjs build "$PWD/qa-output/QA_32/dist"
node tasks/evidence/QA_32/switch.mjs qa-output/QA_32/dist
node tasks/evidence/QA_32/cost.mjs qa-output/QA_32/dist
node tasks/evidence/QA_32/shimmer.mjs qa-output/QA_32/dist qa-output/QA_32/pictures
```
