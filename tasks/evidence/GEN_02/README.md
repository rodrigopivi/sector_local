# GEN_02 evidence: the pinned Mercaderes reference outputs

Owner iris · branch `codex/gen_02-iris` (base bafc06e) · 21 December 2026

## Reference and provenance

The reference was captured in a clean, detached worktree (`qa-output/GEN_02/ref`) at local main **4acb08b** (`GEN_01 Close contract review…`), which already includes ENV_58 (a2b6fcb, 1657ea6) and CORE_17. No runtime file was edited.
- **Runtime identity:** bafc06e and 4acb08b have the same runtime. `git diff bafc06e 4acb08b -- src index.html vite.config.js package*.json public` lists only `src/generative/contracts.ts`, a type-only module that no game code imports. The `src` tree at 4acb08b is `e0dec69`.
- **Cross-checkout check:** the test reruns the probe on this branch and matches the pinned digests exactly.
- **Fixture:** `content/fixtures/gen01/mercaderes.json` at 4acb08b (git blob 06c96ea, sha256 `812c8075…`). This branch predates it, so `mercaderes.fixture.json` here is a byte-identical copy. The tool prefers the checkout's own file.
- **Machine:** Node v22.19.0; Chrome 159 headless via Playwright; ANGLE Metal on an Apple M4 Max (WebGPU adapter `apple / metal-3`, not the fallback).
- **Run settings:** viewport 960 × 600, `?quality=low`, `Math.random` seeded with 33 (pack seed 33).
- **Photos:** `references/mercaderes/README.md`, downloaded 19 December 2026 from Wikimedia Commons (CC BY-SA 2.0–4.0, credited per image). They're used here only for critique and kept out of the bundle.

### Commands

```sh
git worktree add --detach qa-output/GEN_02/ref 4acb08b    # node_modules linked from this checkout
node tasks/generative/probe.mjs                           # in the reference checkout: as published
node tools/generative/baseline.mjs probe qa-output/GEN_02/ref > tasks/evidence/GEN_02/reference.json
node tools/generative/baseline.mjs views ref-gpu gpu qa-output/GEN_02/ref
node tools/generative/baseline.mjs views ref-gl gl qa-output/GEN_02/ref
node tools/generative/baseline.mjs timing ref-gpu gpu qa-output/GEN_02/ref   # serial, no other GPU work
node tools/generative/baseline.mjs timing ref-gl gl qa-output/GEN_02/ref
(cd qa-output/GEN_02/ref && npx vite build --outDir ../dist --emptyOutDir)
node --test tests/gen_02.test.mjs
```

## Exact outputs (`reference.json`)

`tasks/generative/probe.mjs` reproduces the published figures at 4acb08b:
- 54 parcels, 7 styles;
- JSON 11,398 bytes, gzip 2,395;
- 8 meshes, 54 lights, 29,364,576 buffer bytes;
- the JSON round trip is identical, and a seed change gives different geometry.

`baseline.mjs probe` pins the following digests (sha256 in `reference.json`):

| Output | Count | Digest |
| --- | --- | --- |
| Parcels (JSON) | 54 parcels, 11,398 bytes | `b14c39d7…` |
| Geometry buffers | 8 meshes, 29,364,576 bytes, 339,190 triangles | One digest per attribute and index |
| Lights | 54 wall-lantern records | `8435bd04…` |
| Collisions | 629 blocks from `collisionLayout` (the whole walking layout) | `a610aa3c…` |
| Floor around the pilot | 375 samples, 0.5 m grid, u ±6.2 m, v 0–7 m | `c1d482ec…`; 367 on the floor, all at −0.01 m |

Repeatability:
- Two snapshots in one process are identical.
- After the seed control is reverted, everything is identical again.
- A separate process on this branch (`tests/gen_02.test.mjs`) matches every pinned digest.

### Known seed-change control

The control changes `parcels[2].seed`, the pilot lot, from 7 to 8:
- **Parcels:** the JSON digest changes.
- **Geometry:** only mesh 0 (block one's masonry batch) changes, in position, normal, color, uv, stoneFinish and index, with 60 fewer triangles. Mesh 1 (block one's glass) changes only `paneInfo`, the lit pattern of the panes.
- **Unchanged:** the other six meshes, the 54 lights and the 629 collision blocks.
- **Revert:** restoring seed 7 brings back the exact reference.

## The pilot lot: block one north, X 116.6–129

**Lot:** parcel 2 is block 1 north. Its facade centre is at (122.8, −71.652) and it faces the street with normal (−0.056, 0.998). The street axis is at Z −64.853, and the ground is flat at y −0.01.

**Layout:** the lot is 12.42 m wide, split into three bays. In facade coordinates, u runs east along the elevation and v out toward the street:

| Bay | Use | u (m) | Night |
| --- | --- | --- | --- |
| 0 | Window, knitwear (TEXTILES La Vicuña sign) | −5.85 to −2.43 | Lit |
| 1 | Door | −1.10 to 1.10 | — |
| 2 | Window, antiquarian books (LIBROS La Merced sign) | 2.43 to 5.85 | Unlit; only the transom glows |

**Surroundings:**
- **Wall collider:** its face is at v +0.2, the allowance for projecting stone.
- **Clear strip and drain:** the clear walking strip runs v 0–2.2 m. A flush dark drain, 13 cm wide, runs along v 2.2.
- **Furniture:** the furniture line is at v 2.99, but this lot has none. The nearest pieces are a tub at X 133 and a lamp post at X 109.
- **Shoppers:** two static figures stand at X 118 and 118.89, at v 0.83–0.94, in front of the west window.
- **Pedestrians:** the walking route (`market-0-walk`) follows the axis 4–6 m out. The shopping route uses the south side.
- **Lights:** the lot's own wall lantern is at u 5.49, v 1.14, y 3.27. The west neighbour's lantern is at u −6.87.
- **Parked bicycles:** there are none in Mercaderes today.

### The frozen anchors face into the building

The contract's forward direction is −Z at yaw 0, and a child anchor adds (cos a·x + sin a·z, −sin a·x + cos a·z). With `market.north.pilot` at yaw 0, local −Z points north, into the shop.
- As frozen, the entry, counter and stand all land behind the facade, with no floor under them.
- Facing the street needs yaw = atan2(−nx, −nz) = **3.0856 rad** (π − 0.056). In this frame local +X is west (u = −x) and local −Z is out to the street (v = −z).

Studies, from `reference.json` (`studies[0..2]`). Clearances are horizontal distances in metres: from the body (radius 0.32) for the keeper, from the 1.73 × 0.6 m footprint for the bike, and from the point otherwise. "Solid" is the distance to the nearest collision block.

| Anchor | Study | World X, Y, Z (m) | Yaw (rad) | Face u, v (m) | Ground (m) | Solid | Door apron | Drain | Shoppers | Walk route | Nearest light |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `market.north.pilot` | frozen | 122.8, -0.01, -71.652 | 0 | 0, 0 | -0.01 | -0.2 | 0 | 2.135 | 3.976 | 6.299 | 5.607 |
| `shop.pilot.entry` | frozen | 122.8, —, -73.652 | 0 | -0.112, -1.997 | off floor | 0.197 | 0 | 4.132 | 4.763 | 8.299 | 6.42 |
| `shop.pilot.counter` | frozen | 124.6, —, -72.452 | 0 | 1.752, -0.899 | off floor | -1.221 | 0.332 | 2.714 | 5.589 | 6.79 | 4.257 |
| `shop.pilot.stand` | frozen | 120.3, —, -72.752 | 0 | -2.558, -0.958 | off floor | -0.96 | 0.577 | 2.745 | 1.615 | 6.581 | 4.808 |
| `keeper.pilot.gaze` | frozen | 124.6, —, -72.452 | | | absolute +1.58 | | | | | | |
| `market.north.pilot` | street yaw | 122.8, -0.01, -71.652 | 3.0856 | 0, 0 | -0.01 | -0.2 | 0 | 2.135 | 3.976 | 6.299 | 5.607 |
| `shop.pilot.entry` | street yaw | 122.688, -0.01, -69.655 | 3.0856 | 0, 2 | -0.01 | 1.8 | 1 | 0.135 | 4.007 | 4.302 | 5.557 |
| `shop.pilot.counter` | street yaw | 120.958, -0.01, -70.954 | 3.0856 | -1.8, 0.8 | -0.01 | 0.28 | 0.38 | 1.015 | 1.748 | 5.271 | 5.079 |
| `shop.pilot.stand` | street yaw | 125.235, -0.01, -70.414 | 3.0856 | 2.5, 1.1 | -0.01 | 0.6 | 0.535 | 0.735 | 5.499 | 4.732 | 2.99 |
| `keeper.pilot.gaze` | street yaw | 120.958, 1.57, -70.954 | | | absolute +1.58 | | | | | | |
| `market.north.pilot` | proposed | 122.8, -0.01, -71.652 | 3.0856 | 0, 0 | -0.01 | -0.2 | 0 | 2.135 | 3.976 | 6.299 | 5.607 |
| `shop.pilot.entry` | proposed | 122.688, -0.01, -69.655 | 3.0856 | 0, 2 | -0.01 | 1.8 | 1 | 0.135 | 4.007 | 4.302 | 5.557 |
| `shop.pilot.counter` | proposed | 120.95, -0.01, -70.804 | 3.0856 | -1.8, 0.95 | -0.01 | 0.43 | 0.38 | 0.865 | 1.744 | 5.121 | 5.07 |
| `shop.pilot.stand` | proposed | 125.733, -0.01, -68.583 | 3.0856 | 3.1, 2.9 | -0.01 | 2.4 | 1.962 | 0.335 | 6.321 | 2.904 | 2.968 |
| `keeper.pilot.gaze` | proposed | 120.95, 1.57, -70.804 | | | absolute +1.58 | | | | | | |

The OTS study for `shot.keeper` (57° vertical FOV):
- **Setup:** the player stands 1.3 m out from the keeper. The camera is 0.9 m behind the player, 0.42 m to the right, 1.62 m up, looking at the gaze point.
- **Proposed placement:** eye at (121.246, 1.61, −68.584), 2.24 m from the gaze point. Nothing blocks the sightline in 19 samples, and the eye is 2.95 m from any solid.
- **Follow camera:** the real `follow.ts` clearance test leaves both booms at full length (walking 3.461 m and riding 4.548 m, after pitch).

### Candidate anchors

The lot passes once the yaw is fixed. These are the candidates for GEN_06–09, in local coordinates of the frozen contract:

| Anchor | Proposed | World position, yaw | Evidence |
| --- | --- | --- | --- |
| `market.north.pilot` | world (122.8, 0, −71.652), yaw **3.0856**, ground `sample` | 122.8, −0.01, −71.652 · 3.0856 | It's a frame origin on the facade line, inside the wall collider's 0.2 m allowance, so `clearanceM` 0.6 can't hold there. Suggest 0 |
| `shop.pilot.entry` | (0, 0, −2), unchanged | 122.688, −0.01, −69.655 · 3.0856 | Centred on the door, 1.8 m from solids, 1 m beyond the door apron. The flush drain passes 0.14 m away, which is harmless for a trigger |
| `shop.pilot.counter` | (1.8, 0, **−0.95**) | 120.950, −0.01, −70.804 · 3.0856 (faces the street) | In front of the west door pier, beside the lit window. The body clears the wall by 0.43, the door apron by 0.38, the shoppers by 1.74 and the walk route by 5.1. At −0.8 the wall margin would be 0.28 |
| `shop.pilot.stand` | (**−3.1**, 0, **−2.9**), local yaw **1.5708** | 125.733, −0.01, −68.583 · −1.6268 (front wheel east) | On the furniture line, as ART_20's bicycles are, outside the clear strip. The bike clears solids by 2.4, the door by 1.96, the drain by 0.34, the walk by 2.9, the keeper by 4.0 and the entry by 2.3. At (−2.5, −1.1) it would sit in the strip, 0.54 from the door |
| `keeper.pilot.gaze` | (0, 1.58, 0), absolute, unchanged | 120.950, 1.57, −70.804 | 2.24 m from the OTS eye, with a clear line of sight |

## Matched views

The views use the tool's `views` command (`views/ref-{gpu,gl}-{dawn,dusk,rain}-<pose>.jpg`, with frame and draw statistics in `views/ref-{gpu,gl}.json`).
- **Phases:** Amanecer (0), Ocaso (2) and Noche with rain (4). Each phase loads a fresh page, because otherwise the WebGPU wet-paving reflection pass depends on which phase ran before (see the ENV_58 evidence).
- **Poses:** `[eye, target, fov]` as listed in the json:
  - `env56-first`: ENV_56's existing "first" study of this block, reproduced, not overwritten;
  - `pilot-front`: 6.2 m out;
  - `pilot-approach`: 13 m west, at the strip;
  - `pilot-ots`: the proposed shot;
  - `pilot-stand`: looking back at the proposed stand.
- **Draws:** identical on both renderers in dawn and dusk (67–179 per pose). In rain, WebGPU adds its local wet-paving reflection pass (pilot-front 134, ots 279, stand 334) while WebGL 2 stays at 66–174. Triangle counts match too.
- **Frames:** median 16.7 ms and p95 at most 16.8 ms at every pose on both backends. One dawn WebGPU `env56-first` frame took 33.3 ms. No console or page errors.

### Visual critique

Against `night.jpg`, `dawn.jpg`, `walk.jpg` and `axis.jpg`:
- **Dawn:** the lot reads as a plausible three-bay frontage. The dressed knitwear window and the book wall are clear from the street, and the two shoppers give human scale at the west window. The empty pavement in front of the door suits the outdoor counter.
- **Dusk:** warm backings lift both windows. Unlike the busy, mixed-light street in `night.jpg`, this frontage has no wall lamp over the door bay; the lot's own lantern is at the east corner.
- **Rainy night:**
  - The west window glows strongly, but the door pier where the keeper would stand stays in shadow, so the OTS study will silhouette the keeper against the lit window. Worth an authored fill or rim light in GEN_09, or a keeper outfit tone chosen in GEN_07 with this in mind.
  - The unlit antiquarian window behind the proposed stand will keep the bicycle dark at night unless the wall lantern at u 5.49 reaches it; it's 2.97 m away.
- **References:** these give mood and material only. The lot coordinates are the model's, not a surveyed street number.

## Timing (`timing/ref-{gpu,gl}.json`)

**Method:**
- Same machine, seed, viewport and quality. Three fresh paired starts per renderer, run serially. Before starting, `pgrep` found no other headless browser on the machine. I can't confirm what else was using the GPU.
- These are dev-server timings with CORE_17's marks injected through a Vite transform, so they compare with CORE_17's numbers but aren't production transfer measurements.
- **Cold entry:** a fresh browser, with walking requested on the first frame after setup.
- **Direct start:** `?play`, also in a fresh browser.
- **Repeat:** leave walking and enter again on the settled direct page.
- **Route:** `walkHook().place` puts the player at X 80 on the Mercaderes axis facing the entry anchor, then W is held until they're within 1.6 m of the entry. Two legs per page: a first visit and a repeat.

Median (range) in milliseconds:

| | WebGPU | WebGL 2 |
| --- | --- | --- |
| Cold: navigation → first walking draw | 2786 (2776–2864) | 3733 (3616–4010) |
| Cold: first tour render | 2258 (2251–2337) | 3139 (3042–3144) |
| Cold: toggle → draw | 44.3 (38.0–44.3) | 62.2 (59.3–336.5) |
| Cold: longest callback gap | 119 (118–120) | 373 (225–379) |
| Direct: navigation → draw | 2768 (2754–2794) | 3627 (3588–3671) |
| Direct: toggle → draw | 38.4 (37.6–44.1) | 61.0 (60.9–61.0) |
| Direct: longest gap | 116 (116–118) | 240 (224–382) |
| Repeat: toggle → draw | 0.9 (0.8–0.9) | 0.8 (0.7–0.9) |
| Repeat: longest gap | 13.5 | 13.4 |
| Route X 80 → entry (≈ 42 m): first visit | 7884, 7878, 7878 | 7878, 7878, 7880 |
| Route: repeat visit | 7890, 7880, 7880 | 7882, 7880, 7880 |
| Route frames: p95 / max | 16.8 / 16.8 | 16.8 / 16.8 |
| Route: draws (median) / CPU per frame, median and worst p95 | 394 / 7.5 and 15.9 | 394 / 7.5 and 8.4 |

All 12 route legs arrived, ending at (121.15, −69.49), with zero errors.

**Variance:** an earlier WebGPU attempt with the same code, run while the machine's load average was about 6, gave a cold toggle → draw of 158 ms (41–160) and a peak gap of 158 ms (kept in scratch, not pinned). The early WebGL stall is consistent with CORE_17. A repeat visit costs the same as a first visit, so the route shows no first-visit penalty.

## Build bytes

`vite build` of the reference: 31 files, **27,343,798 bytes**; gzipped JS (level 6) 455,038 bytes. GENERATIVE.md recorded 27,343,795 for the combined build. The 3 bytes difference is unexplained at this precision (likely build-path or timestamp noise), and the file count matches.

## Tests and checks

- `node --test tests/gen_02.test.mjs`: 6/6, in a separate process on this branch:
  - contract transform;
  - exact digests;
  - seed control;
  - lot shape;
  - frozen-yaw failure;
  - proposed clearances.
- `python3 tasks/check.py` and `python3 tasks/dispatch.py scope GEN_02` pass before and after committing.
- CORE_17's captures are untouched (`git status` shows no changes under `tasks/evidence/CORE_17`). ENV_56's harness wasn't run in place; its "first" pose is recomputed inside `baseline.mjs`.

## Limitations and risks

- **Headless only:** every frame time is headless Chrome on one Apple-silicon laptop and is vsync-capped at 60 Hz. There's no phone or physical-display measurement, and GPU memory wasn't read.
- **The test is deliberately strict:** any change to Mercaderes parcels, geometry, lights or the walking collision layout fails it until someone re-pins `reference.json` on purpose.
- **Digests may vary by platform:** they're float buffer hashes, so a different Node or V8 `Math` implementation could change them. They're pinned on Node v22.19.0, macOS arm64.
- **The fixture needs a coordinator fix:** the frozen fixture places all three standing anchors inside the building. GEN_06–08 must not bind to it until the coordinator applies the yaw (and preferably the counter and stand values above) to the fixture.
- **Keeper lighting:** at rainy night the keeper spot is in shadow beside a bright window. That needs a shot or outfit decision in GEN_07 and GEN_09.
- **Route timings are synthetic:** they come from a scripted teleport and a held W key over the dev server. They don't cover the plaza-to-Mercaderes transition itself.
