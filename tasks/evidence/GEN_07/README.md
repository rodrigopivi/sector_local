# GEN_07 · Persistent pilot shopkeeper

Base 18e42f2. Code at bf05520, harness trim a169524, captures from a169524 (clean tree).

`keeper.pilot` is resolved from the [measured revision 2 pack](../../../content/fixtures/gen31/mercaderes.json) and dressed through the [casting file](../../../content/pilot/keeper.json). It is assembled on the existing resident body, rig, gait stance, ANIM_05 idle and shared atlases.

This is an independent adapter:
- No startup, dialogue, camera, mission, bicycle, lighting or shader file changed.
- The production build is byte-identical to 18e42f2 (31 files, 27,343,843 bytes).

## Contract for GEN_12

The work splits into three layers.

| Layer | File | Role |
|---|---|---|
| Data | [content/pilot/keeper.json](../../../content/pilot/keeper.json) | The record exactly as in the pack, the cast (portrait 28 plus build) and the registered outfits `keeper.standard` and `keeper.market`, with `fallback`. |
| Adapter | [src/generative/adapters/resident.ts](../../../src/generative/adapters/resident.ts) | Pure data, with no three.js and no global random state. Turns the validated pack and resolved scene into a frozen `ResidentSpec`. |
| Runtime | [src/residents/pilot.ts](../../../src/residents/pilot.ts) | `createResident(spec, shared, {reduced})` assembles one skinned resident. |

The reusable cast and wardrobe helpers live in [src/residentLooks.ts](../../../src/residentLooks.ts): `Dress`, `Cast`, `misfits` and `castLook`. They are additive; `looks()` and the crowd are untouched.

### Adapter

Call `bindResident(pack, scene, 'keeper.pilot', casting, {gaze:true})` after `validatePack` and `resolvePack`.
- **Outfit resolution:** the record's `outfit` names a catalog resource. Its registered source key selects the casting entry. Local `.glb` outfits are rejected with `asset`.
- **Fit:** a dress that doesn't fit the body is replaced by the declared `fallback`, and `outfit.substituted` lists the reasons. With `{strict:true}`, or with no fitting fallback, it is a `PackError('outfit')` at `/records/<id>/outfit`.
- **Errors:** every casting error is a `PackError` at a `/casting/...` path.
- **Gaze:** `{gaze:true}` requires the `keeper.pilot.gaze` anchor. Generic residents may omit it.

### Runtime

`shared` is `{data, materials:[faceAtlas, clothingAtlas], shadow?}`. `sharedFrom(crowd, data)` borrows them from a loaded `pedestrians()` instance.

GEN_12 should parse `residents.bin` once and pass the same `data` to both `pedestrians({data})` and the keeper. The capture harness fetched the binary a second time from the HTTP cache because startup is out of scope.

Add `resident.root` to the scene and call `update(dt)` once per frame. The other calls:

| Call | Effect |
|---|---|
| `gaze()` | The live eye midpoint `{id:'keeper.pilot.gaze', x, y, z}`. GEN_09's `conversation().update(dt, feet, gaze)` accepts it directly. |
| `attend(point\|null)` | Look at a world point and, past 26°, turn in place to face it. `null` or non-finite points return to the authored yaw. |
| `greet()` | Play the authored `gesture` (`none`, `nod` or `wave`) once. |
| `reset()` | Replay the first frame exactly, as after a reload. |
| `dispose()` | Free the keeper's own geometry, skeleton, blob shadow and any scarf or backpack layer. It never frees the borrowed atlases or shadow material, and it is idempotent. |

Bind lifetime to the GEN_05 scene session.

## Identity and parity

- **Body source:** the keeper's body draws come from the record's own GEN_04 `body` stream; portrait and outfit come from the casting file.
- **Reorder and reload:** reversing records, anchors and resources and inserting another resident leaves the keeper's look, geometry and rest skeleton byte-identical. A fresh Node process reproduces the same fingerprint.
- **Seed changes:** changing the record seed changes only the drawn body proportions; portrait 28 and the outfit stay.
- **No cast:** without a cast, the `face` stream picks a fitting adult portrait deterministically.
- **Crowd parity:** existing pedestrians match 18e42f2 exactly. That covers `looks(130, 10)`, all 130 crowd looks, and the vertex buffers of five residents (pinned in the test).
- **Portrait choice:** portrait 28 (male, 58) is the face least seen near the shop. In a simulated minute of the full crowd its nearest twin stays 102 m away. The authored stature of 1.68 m puts the eyes 10.3 mm below the 1.58 m gaze anchor.
- **Height overrides:** `heightM` can be overridden from 1.45 to 1.95 m, but the gaze anchor is fixed. A tall override would aim GEN_09 above the eyes. `eyeOffset` reports the gap.

## Garment and body rules

`misfits(face, dress)` applies the crowd's own rules:
- outfits are cut per body;
- young-only outfits have an age limit;
- hairstyles are fitted per portrait (braids for women, afro for afro portraits);
- the fedora fits bare male heads only;
- asset kinds must exist in the baked manifest;
- the style must be known;
- colours must be `0xRRGGBB`;
- the top must contrast with the skin (RGB distance 60).

Child portraits can't be cast as adults. The casting file is checked at load: the fallback itself must fit.

## Motion

The resident uses the crowd's stance and the protagonist's idle, seeded per ID. idleLook: false keeps breath and weight shifts but stops wandering glances.

### Attention and turning

- **Small offsets:** offsets below 26° stay in the eyes, head (±0.75 rad) and chest (±0.32 rad).
- **Larger offsets:** the body turns in place at up to 1.8 rad/s.
- **Smoothing:** goals ease in before critically damped springs follow them, so the jerk stays bounded.

### Feet

Feet are planted in world space and solved with an exact two-bone leg (hip twist, abduction, pitch and knee). The sole is kept flat at each foot's own facing.

The turn brakes smoothly as a planted foot winds from 0.25 to 0.5 rad, so long turns wait for the feet. Steps then go one foot at a time:
- each step lasts 0.42 s and lifts 4 cm, with zero vertical speed at lift-off and touch-down;
- it lands up to 0.45 rad toward the developing turn;
- it may be redirected during the first 30 % of the swing.

### Gestures and reduced motion

- **Wave:** raises in 0.55 s, lowers in 0.8 s, and lasts 2.6 s in all. The upper arm turns about its own axis first, so the forearm sweeps beside the head.
- **Nod:** lasts 0.9 s.
- **Reduced motion:** stops the idle sway and damps gestures (wave ×0.6, nod ×0.5).

### Measured in tests

| Case | Result |
|---|---|
| 20 s idle | No steps, no slip (< 0.1 mm per frame), soles within 8 mm of the pavement |
| Quarter turn and more | Faces the visitor within 0.01 rad; never both feet in the air; per-frame slip < 12 mm; soles within 1 cm |
| Interruptions (reversal mid-turn, new target mid-step, a wave during a turn, dismissal, a non-finite target) | Largest velocity change between frames < 0.03 rad. The lifted foot always lands and the resident settles home. |

The remaining sole dip of a few millimetres is linear-blend skinning: the lowest shoe vertex carries 20 % shin weight. The crowd shares this.

## Matched views

All views are 960 × 600, low quality, seed 33, in headless Chrome on this Mac's Metal GPU. They show GEN_02's dawn and the rainy night, with a fresh page per phase.
- **Player:** as in GEN_09, one shopper stands in for the player at the counter.
- **Keeper:** faces the player's eyes after a 4 s settle.
- **OTS:** GEN_09's conversation shot on the live gaze.
- **Face:** 1.2 m at eye level, 40°.
- **Full:** a three-quarter full figure.

Controls without the keeper come before and after each phase.

| Backend | Phase | Control | Standard OTS | Standard face | Standard full | Market OTS | Market face | Market full |
|---|---|---|---|---|---|---|---|---|
| WebGPU | Dawn | [ots](gpu-dawn-control-ots.jpg) | [ots](gpu-dawn-standard-ots.jpg) | [face](gpu-dawn-standard-face.jpg) | [full](gpu-dawn-standard-full.jpg) | [ots](gpu-dawn-market-ots.jpg) | [face](gpu-dawn-market-face.jpg) | [full](gpu-dawn-market-full.jpg) |
| WebGPU | Rain | [ots](gpu-rain-control-ots.jpg) | [ots](gpu-rain-standard-ots.jpg) | [face](gpu-rain-standard-face.jpg) | [full](gpu-rain-standard-full.jpg) | [ots](gpu-rain-market-ots.jpg) | [face](gpu-rain-market-face.jpg) | [full](gpu-rain-market-full.jpg) |
| WebGL 2 | Dawn | [ots](gl-dawn-control-ots.jpg) | [ots](gl-dawn-standard-ots.jpg) | [face](gl-dawn-standard-face.jpg) | [full](gl-dawn-standard-full.jpg) | [ots](gl-dawn-market-ots.jpg) | [face](gl-dawn-market-face.jpg) | [full](gl-dawn-market-full.jpg) |
| WebGL 2 | Rain | [ots](gl-rain-control-ots.jpg) | [ots](gl-rain-standard-ots.jpg) | [face](gl-rain-standard-face.jpg) | [full](gl-rain-standard-full.jpg) | [ots](gl-rain-market-ots.jpg) | [face](gl-rain-market-face.jpg) | [full](gl-rain-market-full.jpg) |

Motion frames on WebGPU at dawn:
- [mid-turn](gpu-dawn-turn-full.jpg): 0.57 s after a call from behind the left shoulder;
- [wave](gpu-dawn-wave-mid.jpg): 0.83 s into the gesture.

### Outfits

- **keeper.standard:** `male_casualsuit05`, a brown jacket over a patterned shirt with navy trousers.
- **keeper.market:** `male_casualsuit02`, a cream banded knit with earth trousers. It is a second author's scenario override of `outfit`, plus one registered catalog resource.

## Critical assessment

### Face

At dawn on both backends the eyes, brows, moustache and jaw read clearly at 1.2 m and in the OTS shot. The portrait's skin matches the body tint at the neck.

At rainy night in the face view the face stays readable on both backends but loses about half its contrast. In the OTS shot the face is small and dim: the eyes and moustache are visible but low in contrast. The keeper stands against the dark stone pier, not the textile window. This is better than GEN_09's stand-in, but below what a dialogue close-up needs.

### Clothing

Both garments fit the cast body without clipping in any view.
- **Standard jacket:** lapels, pockets and the inner shirt pattern read well by day.
- **Market knit:** the banded pattern reads as a knit, not as a print. By day the cream tint shows as warm grey, with white bands.

### Silhouette

- **Day:** both outfits separate clearly from the stone.
- **Rainy night:** the standard brown jacket and navy trousers merge with the dark pier and doors, so the keeper reads mainly by the face and hands. The market knit keeps a strong silhouette on both backends. Prefer `keeper.market` for night scenes, or lighten the standard jacket's tint (data only).

### Ground contact and posture

- **Ground contact:** shoes sit on the pavement in every full view. The blob shadow is faint at dawn and visible in rain. No foot slides in the motion frames.
- **Posture:** a relaxed standing stance with soft knees, breath and weight shifts. The turn leads with the eyes and head; the wave is open-palmed beside the head.
- **Crowd limitations:**
  - The hands have no finger bones, so the fingers look slightly splayed.
  - The arms hang a little away from the hips.
  - The short grey hair (`short02`) reads somewhat helmet-like at 1.2 m.

## Lighting (report only, nothing changed)

No shared lighting or shader was modified. Rainy-night readability in dialogue framing needs a light change. In order of preference:
1. **A warm fill tied to the conversation shot:** owned by GEN_09 or GEN_12, unshadowed, about 2–2.5 cd with a range under 3 m, placed in front of and above the keeper's eyes.
   - Turn it on only while the shot owns the camera, and pre-create it to avoid a new shader variant during interaction. GEN_09's trial light confirms the gain.
   - Budget the frame cost on both renderers.
2. **Brighter street light near the counter:** let the textile window's spill reach the pier face, or raise the nearest street lamp. This changes the shared rain look and needs the lighting owner.
3. **Content only:** prefer the light knit at night. This improves the silhouette but not the eyes.

## Cost

| Item | Result |
|---|---|
| Draw calls | +3: the face-atlas group, the clothing-atlas group and the blob shadow. Dawn 145 → 148 on both renderers; WebGL 2 rain 150 → 153 (standard) and 156 (market). |
| WebGPU rain | 150 → 285. The trailing keeper-absent control reached 273, so the jump is the rain reflection pass ramping up over time; the keeper's own share is about +8 to +18 there, since reflections draw it too. |
| Textures | 0 added (57 and 61, or 58 on WebGL 2 rain). Both atlas materials are the crowd's own objects. |
| Geometries | +2 (the skinned mesh and the blob) |
| Triangles | 22,479 standard and 21,585 market; 16,079 and 15,412 vertices; 1,228,246 geometry bytes (standard); 14 bones |
| Frame time | Median 16.7 ms and p95 ≤ 16.8 ms in every view on both backends (vsync-limited headless). Median CPU per frame 3–4.6 ms, the same as the controls within noise. |
| Data | Casting file 787 bytes. No new runtime asset; the 4,033,072-byte `residents.bin` and both atlases are already loaded by the crowd. |
| CPU, Node 22 ([cost.json](cost.json)) | Bind 0.27 ms. Assembly 10.5 ms. `update()` 11 µs idle and 8 µs turning (median), 0.28 ms worst. |
| Assembly in the browser | 6.3–14.6 ms. Do it in the GEN_05 prepare phase, not on interaction. |
| Leaks ([cycles-gpu](cycles-gpu.json), [cycles-gl](cycles-gl.json)) | Ten create, show and dispose visits per renderer, alternating outfits. Each visit shows +2 geometries and +3 draws, and release returns to the starting 267 geometries on nine visits. After the tenth, both renderers read the same +1 geometry and +2 draws, which doesn't match the keeper's 2 geometries; it matches the crowd drift seen in the keeper-absent controls (the crowd walks during the run). Textures stayed at 57 throughout. |

There is no phone or physical-device result; these are headless samples.

## Reproduction

Run from the root.

```
node --test tests/gen_07.test.mjs                        # 16/16
node --test --test-concurrency=1 tests/gen_*.test.mjs tests/pedestrians.test.mjs tests/idle.test.mjs   # 151 pass, 1 skip (GNM_INPUT)
npx tsc --noEmit -p .
npx vite build --outDir qa-output/GEN_07/dist            # byte-identical to 18e42f2
node tasks/evidence/GEN_07/views.mjs tasks/evidence/GEN_07 gpu gl   # refuses to overwrite gpu.json or gl.json
node tasks/evidence/GEN_07/cycles.mjs tasks/evidence/GEN_07 gpu gl
node tasks/evidence/GEN_07/cost.mjs
python3 tasks/dispatch.py scope GEN_07
python3 tasks/check.py
```

### Full suite

`npm test -- --test-concurrency=1` passed 659 of 662, with 1 skip and 2 failures.
- **Skip:** GNM 4, because `GNM_INPUT` wasn't set.
- **Failures:** the two keyboard riding checks, with frame interval riding 40.9 ms against 17.6 ms (default renderer) and 29.8 ms against 17.2 ms (WebGL 2). Load average reached 8.8 during the run.
- **Reruns alone at load average 3.5–5:** `riding.integration.test.mjs` passed 3/3 on a clean 18e42f2 checkout and 3/3 on this branch.

GEN_07 can't affect riding: the bundle is unchanged and nothing in the game imports the new modules.

### Tests

`tests/gen_07.test.mjs` covers:
- the measured record and binding, and GEN_06 parity;
- identity across reorder, an inserted resident and a fresh process;
- crowd parity with the base;
- both outfits on one body and the shared head;
- fallback and strict substitution, and the garment and body rules;
- structured casting and catalog errors;
- portrait choice without a cast;
- the borrowed atlases and owned disposal, including a scarf layer;
- grounded idle, turning in place and interruptions;
- gestures and reduced motion;
- deterministic frames and reset;
- GEN_09 framing on the live gaze;
- binding without global random state, and poses that don't depend on it.

## Limitations and risks

- **Shared interface needs for GEN_12, at the coordinator's call:**
  - The second outfit needs `keeper.market` installed in the city policy (`content/fixtures/gen03/cities.json`) and declared as a catalog resource in the pack. The tests and captures add it in the test host only.
  - Production startup must create the keeper, share one `residents.bin` parse and drive `update`, `attend` and `greet`. Drive `attend` from the player's head and `greet` from GEN_11's interact step.
- **Collision:** the keeper isn't in traversal collision or the crowd's avoidance. The counter anchor's 0.6 m clearance and GEN_02's checks keep shoppers about 2 m away, but GEN_12 should add a standing collision block if the player can walk through the keeper.
- **No mouth or eye animation:** that belongs to the GEN_25–30 facial track. Gaze aims the head and eyes as a whole.
- **Gaze anchor:** `keeper.pilot.gaze` stays at 1.58 m. A `heightM` override moves the eyes, not the anchor (see Identity).
- **Shared crowd limitations:** the hands have no finger bones and linear-blend skinning sinks the shoes by a few millimetres.

## Proposed card update

Move GEN_07 to done and tick all three acceptance boxes.

Evidence: `tasks/evidence/GEN_07/README.md`, commits bf05520, a169524 and the evidence commit.

Next consumers are GEN_12 (startup, the city policy for `keeper.market`, collision and the light decision) and GEN_14 (generalise `Dress`, `Cast` and `misfits` into wardrobes).

## Coordinator review on combined main

Reviewed 7adb156 against d98afc6. The committed scope covers 44 files. The worker's untracked dependency symlink stayed outside the merge. The original 16 keeper tests passed, along with all 154 combined framework and pedestrian tests with GEN_25 inputs enabled.

The adult-only casting helper originally borrowed the crowd's age 13 threshold. With a compatible outfit this admitted portrait 27 (age 17). A regression reproduced the error before correction and now checks the boundary at 18. The selected portrait 28, its two outfits and ordinary crowd generation are unchanged. After correction all 17 keeper tests and 155 combined tests passed. The production build matched the combined GEN_04 baseline byte for byte.

Verify with the GEN_25 fixtures installed.

```
node --test tests/gen_07.test.mjs
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python node --test --test-concurrency=2 tests/gen_*.test.mjs tests/pedestrians.test.mjs
npm run build
```
