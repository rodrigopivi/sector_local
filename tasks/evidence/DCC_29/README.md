# DCC_29 • Cathedral interior in Blender

The game now draws the redesigned room from [one Blender export](../../../src/cathedralModel/nave.json). The scene contains 10,583 objects sharing 1,087 meshes. The four game finishes still respond to light and camera position. The previous geometry builder is gone.

![Morning view down the nave](refined/gpu/Amanecer-Nave.jpg)

## What moved

[The scene recipe](../../../assets-source/blender/architecture/nave/nave.py) builds the entrance lining, floor and brass inlays, three vaults, ribs, colonnades, capitals, pews, pendants, side niches, figures, choir, sanctuary, apse, altar, candles and organ. [Geometry helpers](../../../assets-source/blender/architecture/nave/geometry.py) build linked Blender meshes in named collections. [The exporter](../../../assets-source/blender/architecture/nave/export_scene.py) uses the triangulated Blender faces, split normals, finish, tint, highlight strength and object locations. [The game](../../../src/nave.ts) fills four indexed buffers and shades each placement in local metres.

The second pass changes the design. The [furniture recipe](../../../assets-source/blender/architecture/nave/furniture.py) adds the hanging brass lamp, raised pulpit and canopy, sculpted figures, routed pew ends, candle stands and the arched shrine around the crucifix. Blender now samples how much nearby geometry blocks the light at each mesh corner. The game adds scroll relief along the vault bands, the diamond floor pattern, polished wood, reflected light and a warmer recess behind the cross. The shadows are static.

The [open reference list](../DCC_28/README.md) identifies 61 for the room, lamp and pulpit under CC BY-SA 3.0, and 610 for the sanctuary and 54 for the organ under CC BY-SA 4.0. All models and patterns are original. No photographs are included. The ENV_08/13/15 floor plan remains provisional. The new features, including the pulpit position, are visual estimates. The statues and decorative patterns are interpretations. No survey dimensions or specific identities are claimed.

The exterior still owns the open leaves. The group remains 12 m behind the front, with the same empty seal anchor and shared tint. The aisle, three door openings, overhead envelope, pew seat heights and pendant centres were checked. The walking blocks, dry path, camera, rain exclusion, visitors and pigeons are unchanged. No M27 locks or M29 combat were added. Those mission states still need their own implementation.

## Open, edit and rebuild

Run from the card worktree. Point BLENDER_BIN to the pinned 4.5.18 executable. In the main checkout the local app is under qa-output/DCC_01 instead.

```sh
export BLENDER_BIN="$PWD/../../../qa-output/DCC_01/Blender.app/Contents/MacOS/Blender"
node tools/blender/nave/build.mjs
```

The [builder](../../../tools/blender/nave/build.mjs) prints the path to a compressed, editable nave.blend in a fresh qa-output/DCC_29 folder. Open it in Blender. The scene uses metres and Z up. X runs from organ to altar. Hide a collection to inspect the layer behind it. The material colours help identify the parts. The game supplies the final light, stone finish, wood grain and reflected lamps.

Editing a linked mesh changes all its copies. Make the mesh single-user first for a one-off change. Preserve the mesh properties batch, rgb and shine. Apply modifiers, rotation and scale and leave the mesh unparented. The exporter reads every mesh, even hidden ones. An ordinary Blender material change alone will not update the game's tint.

```sh
# Compare a saved scene with the packaged game file.
node tools/blender/nave/build.mjs --from=qa-output/DCC_29/edited.blend
# Replace the game file from that saved scene after review.
node tools/blender/nave/build.mjs --from=qa-output/DCC_29/edited.blend --write
# Regenerate from the Python recipe, replacing manual changes in the game file.
node tools/blender/nave/build.mjs --write
```

The Python recipe remains authoritative. Bring lasting changes back to the recipe before handoff. Generated scenes in scratch disappear on worktree cleanup. Both scripted exports matched and two exports after reopening the saved scene also matched, SHA-256 `85420062c1289615e63527dbd86c4f5d4a1f2a8f7a256d27a5e42e9c1bb0fe30`.

## Cost

| Interior only | Original | First migration | Redesign |
|---|---:|---:|---:|
| Triangles | 466,316 | 311,436 | 386,216 |
| Geometry bytes before packing | 61,553,712 | 13,265,968 | 20,305,416 |
| Geometry bytes after packing in Node 22.19 | 54,954,912 | 12,188,912 | 18,699,168 |
| Meshes | 4 | 4 | 4 |
| Model file bytes | 0 | 1,337,896 | 2,625,871 |
| Startup chunk bytes | 2,018,356 | 3,346,940 | 4,636,316 |
| Startup gzip bytes, Node level 6 | 621,998 | 972,356 | 1,356,692 |

Triangles count indices or unindexed vertices divided by three. Bytes sum typed arrays including indices. The original totals come from DCC_28. Browser half-float support can change packed geometry size. Textures and the decoded model are extra. Compared with the first migration, the startup download grew by 384,336 bytes using Node gzip. The model still ships in the startup bundle. Consider loading it separately if startup becomes a problem.

I raised this card's initial regression limits from 320,000 to 400,000 triangles, 15 to 22 MB for geometry and 1.5 to 2.8 MB for the model. The added sculpture, second texture coordinates and shadow samples exceeded the first migration budget. The redesigned room still uses 17% fewer triangles and 67% less unpacked geometry memory than the original game.

## Matched review

Base f0904353, first migration cf31aeb0 and the redesign used headless Chrome 159 at 960 × 600, DPR 1, reduced motion. Both used the same tour settings. Each folder includes the original captures and raw frame intervals for six views. The same [review script](review.mjs) was run on each production build through the browser queue.

```sh
npm run build
# Run through the queue in tasks/PARALLEL.md, using a fresh output folder.
node tasks/evidence/DCC_29/review.mjs dist qa-output/DCC_29/review
```

| Renderer | Before median / p95 ms | First migration ms | Redesign ms |
|---|---:|---:|---:|
| WebGPU | [16.7 / 16.8](before/gpu/frames.json) | [16.7 / 16.8](after/gpu/frames.json) | [16.7 / 16.7](refined/gpu/frames.json) |
| WebGL 2 | [16.7 / 16.7](before/gl/frames.json) | [16.7 / 16.8](after/gl/frames.json) | [16.7 / 16.8](refined/gl/frames.json) |

One short check per build, 16 animation intervals per view after settling, 96 per renderer. No page or console errors. These intervals include display pacing and do not establish GPU speed or physical phone performance.

- **Aisle** • [Original](before/gpu/Amanecer-Nave.jpg), [migration](after/gpu/Amanecer-Nave.jpg), [redesign](refined/gpu/Amanecer-Nave.jpg). The hanging lamp, carved arches, capital lights, statues and dark pulpit bring the silhouette closer to 61. The visible grain and reflected lamp pools help separate the pews from the stone. The bank of pews still looks very regular.
- **Altar** • [Migration](after/gl/Amanecer-Altar.jpg), [redesign](refined/gl/Amanecer-Altar.jpg). The half dome, relief sprays, pitched canopy, flanking columns and recessed crucifix follow 610. The carving is more uniform and the choir is darker than the photograph. The foreground altar hides part of the lower sanctuary.
- **Organ** • [Migration](after/gpu/Amanecer-Órgano.jpg), [redesign](refined/gpu/Amanecer-Órgano.jpg). The grouped pipe mouths, curved runs, smaller lower pipes and swags better match 54. The case and angels still need finer individual carving for close views.
- **Entry and evening** • [35](refined/gpu/Amanecer-Ingreso35.jpg), [75](refined/gl/Amanecer-Ingreso75.jpg), [night](refined/gl/Noche-Nave.jpg). Repeated faces and folded robes are simplified up close. The warm interior lamps dominate both lighting settings.

## Checks

- Production build passed with the existing large-chunk warning. The first affected run exposed workspace package resolution and npm cache restrictions. Local workspace links, a writable npm cache and the normal isolated test temp directory resolved those failures.
- `npm run test:changed` passed 225, one optional body reproduction skipped for missing inputs. `npm run test:smoke` passed both renderers in the queue.
- `node --test tests/{dcc_09,follow,rain,passage,pedestrians}.test.mjs` passed 64. The debug placement check passed separately. [DCC_29 tests](../../../tests/dcc_29.test.mjs) cover the data layout, mesh budgets, bounds, organ, altar, lamp clearance, pulpit, shadow count and seat positions. Existing nave and DCC_27 tests also passed.
- The Blender rebuild and saved-scene comparison exercise the Python files outside the TypeScript test graph. No full suite or physical device run.
