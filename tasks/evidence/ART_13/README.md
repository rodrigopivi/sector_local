# ART_13 • Detail resident appearance

Owner iris • Branch `agent/art_13-iris` • Base adf0863 • Code 065596d • 2026-12-16

## Delivered

`src/residentLooks.ts` holds the geometry builders and canvas textures. `src/pedestrians.ts` uses them in place of the ART_10 mannequin parts. Simulation, routes, avoidance, evacuation and the guided-tour hold are unchanged; all ART_10 tests, including the two added in review, still pass.

- **Heads:**
  - The skull is shaped: tapered jaw and forward chin, cheekbones, brow ridge, eye sockets, a fuller back and flatter sides. It has a nose with a tip, ears and a neck.
  - The face is painted into a skin atlas as darker tones over white, so each instance's skin colour sets the tone. It covers brows, upper lid lines, lips and soft shading under the brow, beside the nose and under the lip. Face uv is projected only on the forward-facing part of the head; the back and the hands use a plain-skin region.
  - The eyes are real eyeballs: white sclera, a brown iris and a pupil, as their own instanced mesh. Painting them would tint the whites with the skin colour.
- **Hair:**
  - Each style is a cap slightly larger than the skull, cut to a hairline at the forehead, temples and nape.
  - Styles: short; long, with a fall to the shoulders and tapered locks framing the face; or a bun. Hat wearers keep short hair under a brimmed hat with a band.
  - A strand texture is shared across all hair, tinted by each instance's hair colour.
  - About 30 % of eligible residents wear a moustache, never with long hair, a bun or a skirt.
- **Bodies:**
  - **Torso:** shaped from waist to chest to sloping shoulders, with a collar. Hips and seat join the waist to both thighs.
  - **Limbs:** tapered lathes. The upper arm has a rounded shoulder dome and stays full-width through the elbow; the thigh runs past the knee; the shin has a knee cap, calf and ankle. The overlaps hide the joint seams in motion and when seated.
  - **Hands:** palm, closed fingers and thumb.
  - **Shoes:** a rounded upper, heel and pale sole.
  - **Clothing:** an A-line skirt with a hem. A belt with a buckle for pants and shorts. A faint woven fabric texture on clothing.
- **Accessories:** about 22 % wear glasses (thin dark frames with arms and bridge). About 32 % carry a crossbody bag with a flap and a strap across the chest, in five leather and canvas colours. Nave visitors stay bareheaded.
- **Materials:** five shared materials (cloth, skin, hair, eyes, frames). Every part carries a colour channel, so painted details (sole, hat band, buckle, bag flap) share a material with plain parts.
- **Draw calls:** 20 in total whatever the head count, up from 13. Hidden alternatives (other hair styles, absent accessories) are written at zero scale, as before.

## Acceptance

**Compare close and play-distance views before and after on both renderers. Check variety, face readability and joint continuity in motion and seated.**

- **Before and after:** [stills/](stills) repeat the ART_10 framings exactly: `bench`, `walker`, `walker-side`, `browser`, `nave`, `nave-pews`, `plaza` and `plaza-tour`. Compare them with [ART_10 stills](../ART_10/stills); each has `webgpu-` and `webgl2-` versions. New face close-ups:
  - `face-hat`: a brimmed hat, moustache, eyes and nose;
  - `face-long`: long hair with locks, and glasses;
  - `face-walker`: grey hair, moustache, ears, mid-walk;
  - `back-bun`: a bun from behind, with shoulders blending into the arms.

  Also included: `evacuate-*` (WebGPU) and `touch-spawn`.
- **Readability at play distance:** in the wide plaza view, people read as clothed adults with heads and hair rather than mannequins. Faces read from about 3 m.
- **Joint continuity:** the tests check that the thigh extends 3 cm past the knee and the shin starts above it, that the upper arm extends past the elbow and the forearm starts above it, and that each hand meets its wrist. In the walking and seated stills, no gaps open.
- **Tests:** `tests/pedestrians.test.mjs` has 15 tests, [log](focused-test.txt). New or changed:
  - 20 instanced draws, none casting shadows. Per resident: exactly one hair style (hat wearers also show short hair), and glasses, moustache, bag, skirt and belt shown exactly as their look says. Hidden when gone. `dispose()` releases 20 geometries.
  - Every part has position, normal, uv and colour. The overlapping joints hold. Face uv appears only on the front of the head. The eyes sit on the face. Under 16,000 triangles per resident, counting both sides of each limb.
  - Features vary: some residents have each of glasses, moustache and bag, and some don't. All four hair styles appear, and the moustache rules hold.
  - The existing tests keep their checks on paths, spacing, the player, evacuation, reduced motion, pigeons, the tour hold, turns and the upstairs player.

**Record draw calls, triangles, bytes and frame cost on Low, High and touch. Confirm tour stillness and all existing tests.** From [measure.json](measure.json), produced by [measure.mjs](measure.mjs): base adf0863 (ART_10 merged) against this branch, production builds, headless Chrome with SwiftShader allowed, real draw calls counted over 90 frames per phase.

| Configuration | Draws standing, base → branch | Draws walking, base → branch | CPU median standing / walking, base → branch (ms) | Frame median |
| --- | --- | --- | --- | --- |
| WebGPU Low | 143 → 150 | 428 → 435 | 2.7 → 2.3 / 6.6 → 6.9 | 16.7 ms both |
| WebGPU High | 143 → 150 | 428 → 435 | 2.7 → 2.2 / 6.7 → 6.9 | 16.7 ms both |
| WebGL 2 Low | 143 → 150 | 428 → 435 | 2.3 → 2.4 / 6.0 → 6.0 | 16.7 ms both |
| WebGL 2 High | 143 → 150 | 428 → 435 | 2.2 → 2.3 / 5.7 → 6.0 | 16.7 ms both |
| Touch, WebGL 2 Low, reduced motion | 146 → 153 | 432 → 439 | 3.0 → 2.9 / 7.0 → 7.1 | 33.3 ms both |

- **Draw calls:** exactly 7 more per frame.
- **CPU time:** differences are within run noise.
- **Frame pacing:** unchanged.
- **Triangles:** see [triangles.txt](triangles.txt). The head has 2,428, hair 693–931 and each limb part 256–484. All instanced triangles together, with hidden alternatives counted, come to at most 244,093 per frame. The scene renders about 1.7–2 million triangles.
- **Bytes:** the main JS goes from 1,002,290 to 1,010,304 B (+8.0 KB). Textures are drawn at runtime, so there are no new asset files.
- **Errors and evacuation:** zero page or console errors. On the dev server, evacuation cleared all 19 and restore brought all 19 back.
- **Tour stillness:** `tests/plaza.test.mjs` and the pedestrian tour test pass.
- **Limits of these numbers:** they are headless measurements, not physical hardware.

## Checks

| Command | Result |
| --- | --- |
| `node --test tests/pedestrians.test.mjs` | 15/15 pass |
| `npm test` (typecheck, build, all tests) | 257/257 pass (second run). The first run had one timing failure in `tests/traversal.test.mjs` "Caminar accepts keyboard and touch…": its 4 s notice had already cleared during the slower touch path. The test passed alone twice and the whole suite passed on rerun. |
| `python3 tasks/check.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope ART_13`, before and after each commit | in scope |

## Limits

- **Realism level:** residents are believable stylized people, at roughly the protagonist's level of detail. They are not photographic. There is no skin shading, no hair cards or strands with transparency, no finger articulation and no facial animation. Faces are one shared painted design, so variety comes from skin, hair, glasses, moustaches, build and clothing.
- **Photorealism:** this would need licensed scanned or rigged human assets and a skinned-mesh budget, which is a separate decision.
- **Long hair:** the side locks are still somewhat stiff in close-ups.
- **Level of detail:** none was added. At about 244,000 triangles in 20 draws, the measured cost did not justify a second set of meshes and the extra draw calls it would bring.
- **Headless only:** results come from headless Chrome on one machine.
