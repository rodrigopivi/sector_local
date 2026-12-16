# ART_10 • Add pedestrians

Owner iris • Branch `agent/art_10-iris` • Base 1afa596 • Code 65067fd • 2026-12-16

## Delivered

`src/pedestrians.ts` adds 19 seeded residents:

| Role | Count | Where |
| --- | --- | --- |
| Walkers | 8 | Seven routes built from the REF_01 footpaths, plus a walk under the Flores arcade |
| Seated | 5 | Garden benches, including a pair sharing one |
| Shop browsers | 3 | One per gallery, facing a shop front at local z −4 |
| Cathedral visitors | 3 | Seated in the pews, facing the altar. One is at prayer with bowed head and joined hands |

- **Bodies:** the protagonist rig costs 16 draw calls and about 138,000 vertices per person, so it is not cloned. Every resident instead shares 12 instanced body parts:
  - pelvis, torso, head, three hair or hat styles, a skirt option, upper arms, forearms with hands, thighs, shins and shoes;
  - plus soft blob shadows. That makes 13 draw calls whatever the head count.

  Joint offsets match the protagonist rig. Walkers run their own `createGait()` with the protagonist's leg solve, and each gait is pre-advanced by a seeded random time, so strides never line up.
- **Variety:**
  - 19 different outfits; neighbours never share a top colour, and a top must stand clearly apart from the wearer's skin tone;
  - heights from 1.55 to 1.85 m and builds from 0.90 to 1.12;
  - six skin tones, short or long hair or a sun hat, long or short sleeves, and pants, shorts or skirt;
  - individual cruise speeds from 1.05 to 1.45 m/s;
  - Cathedral visitors are always bareheaded.
- **Walkers:**
  - They keep to the right of their direction of travel and follow someone going their way.
  - They step further right for oncoming people and wait for anyone crossing in front.
  - They pause now and then to look around.
  - A player standing in their path makes them stop, look and turn back after 2.5 s.
- **Personal space:** standing residents and walkers step back, or sideways along a wall or shop front, so the player never ends up inside them. A step is only taken onto ground at least 0.3 m from every collider.
- **Idle behaviour:** breathing, slow weight shifts and head glances every 3–8 s. Residents glance at a player within 3 m. Reduced motion keeps glances within ±0.2 rad and softens breathing and sway.
- **Evacuation:** an `evacuate` event on the canvas, or `evacuate()`, clears everyone.
  - Walkers head out along their route at 1.7 m/s.
  - Seated people and browsers stand, turn away and step off.
  - People disappear once they are out of the camera's view, or after 12 s at most. Visitors in the nave stay seated and slip away unseen.
  - `residents-return`, or `restore()`, brings everyone back for a new game. FX_02 and STORY_06 can use these hooks.
- **Guided tour:** without a walking player, residents ease to a stop within 1.5 s and then hold still. That keeps tour views exactly repeatable, as `tests/plaza.test.mjs` requires: walking residents changed the nave return frames until this was added. Walking brings everyone back to life.
- **Placement and safety:**
  - Routes keep at least 0.6 m from every pigeon home, 0.35 m from colliders, more than 6 m from the provisional vendor spot, and out of every stairwell.
  - Route ends near the plaza boundary were pulled back so the lateral offset never reaches the street.
  - The pigeon simulation is untouched; residents never alarm the birds.
- **Integration in `src/main.ts`:**
  - Residents update after the pigeons with `walk.feet` and the camera.
  - `evacuate` and `residents-return` listeners are added on the canvas.
  - Development builds only: `window.__residents`, `window.__camera` and a `window.__residentsLive` capture switch that feeds a distant stand-in player.
  - `src/walk.ts` is unchanged; it already exposes `feet`.

## Acceptance

**Residents follow paths without passing through colliders or the player and clear the plaza on request.** `tests/pedestrians.test.mjs` has 11 tests, [log](focused-test.txt):

- **Routes:** every route point at 0.25 m spacing, with lateral offsets of −0.9, 0 and +0.9 m, is on its own floor, clear of colliders, clear of pigeon homes, away from the vendor and outside every stairwell.
- **Seats and shops:** seats are on benches or inside pew banks, off the aisle and the crossing. Browsers stand on clear gallery floor, away from the stairs and the vendor. The role counts are 8 walkers, 7 seated, 1 at prayer and 3 browsing.
- **Variety and determinism:** outfits are unique, neighbours' tops differ, tops contrast with skin, nobody wears a hat in the nave, and heights spread more than 0.15 m. Cruise speeds differ and the rendered stride angles differ. Two runs are deterministic.
- **Spacing:** in 120 s of walking, no walker enters a collider and no two walkers come closer than 0.45 m.
- **Player:**
  - A walker never gets inside a player standing ahead of them, waits for them, then turns back.
  - A player walking into a browser from behind pushes them sideways along the shop front, never into the wall.
- **Evacuation:**
  - When watched, everyone leaves between 11 and 12 s and the plaza is cleared. When unwatched, it clears within a few seconds of leaving.
  - `restore()` brings everyone back.
  - Leaving residents never step into a collider outdoors.
- **Reduced motion:** smaller idle glances than normal motion.
- **Pigeons:** an hour of crowd simulation leaves every flock on the ground.
- **Rendering:** 13 instanced meshes (19 or 38 instances each), none casting shadows. Exactly one hair or hat style is shown per person. Gone residents are hidden. `dispose()` releases 13 geometries.
- **Guided tour:** in the tour, frames are identical after settling. A player revives the crowd, and an evacuation still completes.
- **Wiring:** a source check of the `main.ts` integration.

**Record draw calls and frame cost on Low and High with both renderers. Check variety, reduced motion and touch.** From [measure.json](measure.json), produced by [measure.mjs](measure.mjs): base 1afa596 against this branch, production builds, headless Chrome with SwiftShader allowed. Real draw calls were counted per rendered frame; there were 90 frames per phase.

| Configuration | Draws standing, base → branch | Draws walking, base → branch | CPU median standing / walking, base → branch (ms) | Frame median |
| --- | --- | --- | --- | --- |
| WebGPU Low | 130 → 143 | 415 → 428 | 2.2 → 2.4 / 6.5 → 6.5 | 16.7 ms both |
| WebGPU High | 130 → 143 | 415 → 428 | 2.5 → 2.3 / 6.6 → 6.7 | 16.7 ms both |
| WebGL 2 Low | 130 → 143 | 415 → 428 | 2.2 → 2.2 / 5.7 → 6.1 | 16.7 ms both |
| WebGL 2 High | 130 → 143 | 415 → 428 | 1.9 → 2.3 / 5.7 → 5.9 | 16.7 ms both |
| Touch, WebGL 2 Low, reduced motion, 844×390 | 133 → 146 | 419 → 432 | 4.6 → 5.1 / 6.4 → 6.8 | 33.3 ms both (30 fps pacing) |

- **Draw calls:** exactly 13 more per frame.
- **CPU:** the median rises by up to about 0.5 ms, within run noise in some rows.
- **Frame pacing:** unchanged.
- **Bytes:** the main JS goes from 986,520 to 1,001,864 B (+15.3 KB). There are no new asset files.
- **Errors:** zero page or console errors in every run.
- **Evacuation on the dev server:** all 19 cleared, and `residents-return` restored all 19.
- **Limits of these numbers:** they are headless measurements, not physical hardware.

Stills in [stills/](stills), 1280×720, with `webgpu-` and `webgl2-` pairs:

- **`spawn`:** production, High.
- **`bench`:** two residents on one bench with their hands on their thighs.
- **`walker` and `walker-side`:** mid-stride.
- **`browser`:** facing a shop front.
- **`nave` and `nave-pews`:** a bareheaded visitor in the pews.
- **`plaza`:** a wide sunrise view with walkers and sitters.
- **`plaza-tour`:** the same view in the guided tour after settling.

Also included:

- `evacuate-1s`, `evacuate-4s` and `evacuate-13s`: the plaza emptying, WebGPU.
- `touch-spawn`: emulated touch at 844×390.

## Checks

| Command | Result |
| --- | --- |
| `node --test tests/pedestrians.test.mjs` | 11/11 pass |
| `npm test` (typecheck, build, all tests including `tests/plaza.test.mjs` and `tests/pigeons.test.mjs`) | 253/253 pass |
| `python3 tasks/check.py` | OK |
| `git diff --check`, `git diff --cached --check` | clean |
| `python3 tasks/dispatch.py scope ART_10`, before and after each commit | in scope |

## Limits

- **Close-ups:** residents are stylized instanced mannequins with no faces or fingers. They read naturally at play distance, especially in motion, but not in close-ups. A detailed resident model would be an ART card.
- **Seated legs:** seated feet can float a few centimetres for short residents.
- **Guided tour:** residents hold still in the tour by design, to keep views repeatable. They move whenever the player walks.
- **Collision:** residents yield to the player, but the player capsule does not collide with them. Traversal is outside this card.
- **Walking blocks:** a resident can block only for the 2.5 s before turning back, and none stands in stairs, doorways or the vendor bay.
- **No triggers yet:** nothing in the game dispatches `evacuate` yet. FX_02 will.
- **Headless only:** frame timings are headless on one machine.
