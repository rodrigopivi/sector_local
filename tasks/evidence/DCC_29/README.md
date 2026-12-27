# DCC_29 • Cathedral interior in Blender

The game now draws the whole existing room from [one Blender export](../../../src/cathedralModel/nave.json). The scene contains 8,595 objects sharing 411 meshes. The four game finishes still respond to light and camera position. The previous geometry builder is gone.

![Morning view down the nave](after/gpu/Amanecer-Nave.jpg)

## What moved

[The scene recipe](../../../assets-source/blender/architecture/nave/nave.py) builds the entrance lining, floor and brass inlays, three vaults, ribs, colonnades, capitals, pews, pendants, side niches, figures, choir, sanctuary, apse, altar, candles and organ. [Geometry helpers](../../../assets-source/blender/architecture/nave/geometry.py) build linked Blender meshes in named collections. [The exporter](../../../assets-source/blender/architecture/nave/export_scene.py) uses the triangulated Blender faces, split normals, finish, tint, highlight strength and object locations. [The game](../../../src/nave.ts) fills four indexed buffers and shades each placement in local metres.

This preserves the estimated ENV_08/13/15 design reviewed in [DCC_28](../DCC_28/README.md). No new reference images, survey claims or speculative pulpit. The exterior still owns the open leaves. The group remains 12 m behind the front, with the same empty seal anchor and shared tint. The aisle, three door openings, overhead envelope, pew seat heights and pendant centres were checked. The walking blocks, dry path, camera, rain exclusion, visitors and pigeons are unchanged. No M27 locks or M29 combat were added. Those mission states still need their own implementation.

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

The Python recipe remains authoritative. Bring lasting changes back to the recipe before handoff. Generated scenes in scratch disappear on worktree cleanup. Both scripted exports matched and two exports after reopening the saved scene also matched, SHA-256 `eedb76b4f5b01529f96eca477362d5ea9871db16438d5de1af800c1d44fe1fa1`.

## Cost

| Interior only | Before | After |
|---|---:|---:|
| Triangles | 466,316 | 311,436 |
| Geometry bytes before compact | 61,553,712 | 13,265,968 |
| Geometry bytes after compact in Node 22.19 | 54,954,912 | 12,188,912 |
| Meshes | 4 | 4 |
| Model file bytes | 0 | 1,337,896 |

Triangles count indices or unindexed vertices divided by three. Bytes sum typed arrays including indices. The old totals come from DCC_28. Browser half-float support can change the packed figure. These are geometry arrays only. The JSON remains in the startup bundle. The Vite start chunk grew from 2,018,356 to 3,346,940 bytes, or 621,998 to 972,356 compressed with gzip level 6. The trade is about 350 KB more compressed for 33% fewer triangles and 78% less geometry storage before packing.

## Matched review

Base f0904353 and the candidate used headless Chrome 159 at 960 × 600, DPR 1, reduced motion. Both used the same tour settings. Each folder includes the original captures and raw frame intervals for six views. The same [review script](review.mjs) was run on each production build through the browser queue.

```sh
npm run build
# Run through the queue in tasks/PARALLEL.md, using a fresh output folder.
node tasks/evidence/DCC_29/review.mjs dist qa-output/DCC_29/review
```

| Renderer | Before median / p95 ms | After median / p95 ms |
|---|---:|---:|
| WebGPU | [16.7 / 16.8](before/gpu/frames.json) | [16.7 / 16.8](after/gpu/frames.json) |
| WebGL 2 | [16.7 / 16.7](before/gl/frames.json) | [16.7 / 16.8](after/gl/frames.json) |

One short check per build, 16 animation intervals per view after settling, 96 per renderer. No page or console errors. These intervals include display pacing and do not establish GPU speed or physical phone performance.

- [Aisle before](before/gpu/Amanecer-Nave.jpg) and [after](after/gpu/Amanecer-Nave.jpg) retain the warm vault pools and centred pendant reflections. Tiny leaves and pew finials are more angular. The floor now draws only tile tops over the continuous base.
- [Altar before](before/gpu/Amanecer-Altar.jpg) and [after](after/gpu/Amanecer-Altar.jpg) preserve the fan ribs, red frontal and fine repeating stars. The dark choir still masks some carving. The figures are stylised at close range.
- [Organ before](before/gl/Amanecer-Órgano.jpg) and [after](after/gl/Amanecer-Órgano.jpg) keep the three crowns, brass cartouche and pipe highlights. Thin edge highlights shift with Blender normals.
- [Entry at 35](after/gpu/Amanecer-Ingreso35.jpg), [entry at 75](after/gl/Amanecer-Ingreso75.jpg) and [night](after/gl/Noche-Nave.jpg) show the chapel surrounds and reflected lamp line. These views assess continuity with the current game. No claim of architectural accuracy beyond the original references.

## Checks

- Production build passed with the existing large-chunk warning. The first affected run exposed workspace package resolution and npm cache restrictions. Local workspace links, a writable npm cache and the normal isolated test temp directory resolved those failures.
- `npm run test:changed` passed 224, one optional body reproduction skipped for missing inputs. `npm run test:smoke` passed both renderers in the queue.
- `node --test tests/{dcc_09,follow,rain,passage,pedestrians}.test.mjs` passed 64. The debug placement check passed separately. [DCC_29 tests](../../../tests/dcc_29.test.mjs) cover the data layout, mesh budgets, bounds, organ, altar, lamp and seat positions. Existing nave and DCC_27 tests also passed.
- The Blender rebuild and saved-scene comparison exercise the Python files outside the TypeScript test graph. No full suite or physical device run.
