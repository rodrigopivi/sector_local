# Files kept outside version control

What is left in `qa-output/` after the clean-up of 24 December 2026, and why. These files are only on Rodrigo's Mac. Git ignores the folder, so **they have no backup in the repository**. Nothing here is loaded by the game.

The clean-up removed 58 old working copies and the pictures, logs and builds of finished cards. Free space on the disk went from 234 to 375 GB. Every removed copy had no unsaved work and its commit is in main. Results that matter are in `tasks/evidence/`.

## At a glance

| Folder in `qa-output/` | Size | What | Keep because | Could it be deleted? |
|---|---|---|---|---|
| `DCC_01/Blender.app` | 812 MB | Blender 4.5.18 LTS | The only Blender on this Mac. It builds every 3D model of the game | No, while we model |
| `GEO_01/` | 87 MB | Private city drawing, converted | Made from a private original | Yes, it can be converted again |
| `KEPT/ART_14/` | 948 MB | Sources of the residents' bodies and faces | The faces cannot be made exactly the same again for sure | Not the faces |
| `KEPT/GEN_38/` | 242 MB | Anny body study | Rodrigo kept the body and head studies. GEN_45 may need it | After GEN_45 |
| `GEN_25/` | 234 MB | Google GNM head study | The same. GEN_46 may need it | Yes, after GEN_46 |
| `KEPT/GEN_40/` | 131 MB | Motion study | Source recordings and approved takes | Yes, once GEN_47 is decided |
| `REF_05` to `REF_09` | 136 MB | Snapshots of the street map and open photographs | They show the map as it was when we built the streets | Yes, but a new download will differ |
| `KEPT/dcc_18/layout.ts` | 12 KB | Early draft of the river streets | It was never saved in git. The game has a newer version | Yes |

## Details

**Blender.** From blender.org, version and checksums in `tools/blender/bootstrap/pin.json`. Free software under the GPL. The models we make with it are ours. The tools look for it in `/Applications`, so start them with `BLENDER_BIN=qa-output/DCC_01/Blender.app/Contents/MacOS/Blender`.

**Private city drawing.** `city.dwg` is a copy of Rodrigo's CAD file. `city.dxf` and `city.json` are conversions, and `libredwg` with `reader.tar.gz` and `formula.json` is the free converter (GPL). Its lines were only compared with ours. **Never commit, publish or trace it.** The steps to convert it again are in [GEO_01](evidence/GEO_01/README.md). The original is outside this folder and was not touched.

**Residents.** `src/` holds the MakeHuman bodies and clothes, CC0. `faces/` holds portraits of invented people, drawn on this Mac by Z-Image-Turbo (Apache-2.0) from text and fixed seeds. `facemap/`, `pca.npz` and `bake.npz` are steps in between. `face_landmarker.task` is Google's MediaPipe model. Steps and sources: `tools/residents/bake.py`, `tools/residents/faces.py` and [ART_14](evidence/ART_14/README.md).

**Anny.** Body model by NAVER, code Apache-2.0, body data CC0. Its `cache/` was removed on 26 December 2026. Anny writes it again. The study decided to keep our own bodies: [GEN_38](evidence/GEN_38/README.md).

**GNM head.** Google's head model, Apache-2.0, with one MIT part. Exact downloads and checksums: [GEN_25](evidence/GEN_25/README.md).

**Motion.** `src/` holds recordings of the CMU library and pages of other sources, read for their terms. `kept-takes/`, `again/`, `fix/` and the scripts are work on walking and sitting. Terms differ by source: see [GEN_40](evidence/GEN_40/README.md) and [GEN_48](evidence/GEN_48/README.md) before using any of it.

**Street maps and photographs.** Map data © OpenStreetMap contributors, ODbL. Photographs from Wikimedia Commons, each with its own licence. The ones we use are credited in `references/`.

## Before you run a tool

Two folders moved into `KEPT/`. The Python environment of the residents' tools was deleted, because its recipe is short. To make residents again, move `KEPT/ART_14` back to `qa-output/ART_14` and follow the first lines of `tools/residents/faces.py`. For the body study, move `KEPT/GEN_38` back and follow [its replay](evidence/GEN_38/README.md): its environment must also be made again.

## Open source

None of these files may go into the public libraries. MOD_16 checks every packed file.

## Keep it small

- `<ID>/work` is the working copy of an active card. `python3 tasks/dispatch.py finish <ID>` removes it when the card is closed or shelved. See [one task, one folder](../AGENTS.md#one-task-one-folder).
- 26 December 2026: the old copies in `AQP_2`, `~/.codex/worktrees` and `ART_28/work` were removed. The unfinished work of ART_28 is on the branch `codex/art_28-codex`, only on this Mac.
- Put anything that cannot be made again in `KEPT/` and add a line here.
- For a backup, copy `KEPT/ART_14/faces` first: it is small and the hardest to replace.
