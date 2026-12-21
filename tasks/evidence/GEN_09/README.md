# GEN_09 · Mercaderes conversation camera

Base 243ee15 with the authored [shot](../../../content/pilot/camera.json) in the GEN_31 revision 2 pack. This is an independent adapter. No normal startup route, controls, shader or lights changed.

## GEN_12 contract

Call conversation once with the live PerspectiveCamera, resolved scene, traversal blocks and a controls bridge. The bridge suspends the follow controller and returns a function that restores the caller's cursor, movement and input focus. Bind that cleanup to the same scene lifetime as the shot. An invalid binding or competing owner returns null. Pass feet in world metres and the current named gaze (or null if lost) to update once per frame, with delta in seconds. A false result hands back to follow. Pause releases control and resume reacquires it. A paused shot can be aborted. Complete, abort and skip are idempotent.

The camera frames the existing gaze from 0.9 m behind the player and 0.42 m to one side at a 1.62 m eye height. The right shoulder is preferred. Keep the clear shoulder until blocked. Test sightlines, near-plane clearance and the swept path including temporary vehicles. Both blocked, invalid pitch or lost target restore follow. The follow controller remains responsible for live character movement after handback. The adapter assumes an unparented camera and a suspended follow pose during pauses. Browser focus, pointer lock and actual gameplay handoff need GEN_12 verification.

## Reproduction

```
node --test tests/gen_09.test.mjs
node tasks/evidence/GEN_09/views.mjs
node tasks/evidence/GEN_09/views.mjs --fill
python3 tasks/dispatch.py scope GEN_09
python3 tasks/check.py
```

The captures use two existing residents as temporary stand-ins for player and keeper. The dev server relocates them without changing the population. At 960 × 600, low quality, seed 33, the shot runs 25 updates at 1/60 s and reaches (121.246, 1.610, −68.584), 57° vertical FOV, matching GEN_02. Images show the settled pose. A later update refreshes temporary vehicle bounds during playback, covered by the seventh test. No vehicle crosses the captured pose.

| Backend | GEN_02 rainy night | Dawn | Rainy night | Night with trial fill |
|---|---|---|---|---|
| WebGPU | [Reference](../GEN_02/views/ref-gpu-rain-pilot-ots.jpg) | [Day](gpu-dawn-pilot-ots.jpg) | [Normal](gpu-rain-pilot-ots.jpg) | [Trial](fill/gpu-rain-pilot-ots.jpg) |
| WebGL 2 | [Reference](../GEN_02/views/ref-gl-rain-pilot-ots.jpg) | [Day](gl-dawn-pilot-ots.jpg) | [Normal](gl-rain-pilot-ots.jpg) | [Trial](fill/gl-rain-pilot-ots.jpg) |

The player shoulder covers the left display but leaves the keeper's face against the stone pier and clear of the door. At dawn the eyes, nose and jaw are readable. At night the textile window dominates and the eyes nearly disappear. A warm, unshadowed 2.4 cd light with 2.6 m range improves face contrast but spills on the stone and player's hair. The trial adds a light at scene construction only in the capture harness. Check both GEN_07 outfits before deciding whether to budget a permanent fill. Avoid adding a new shader variant during interaction. Idle poses vary slightly between runs.

Headless Chrome recorded no page errors. Dawn had 145 draws, median frames 33.3 ms WebGPU and 16.7 ms WebGL 2. Both night runs had 150 draws and 16.7 ms medians on both backends, p95 ≤16.8 ms. The original GEN_02 WebGPU night sample had 279 draws under a different capture sequence. Compare the two new runs directly for lighting. These are short settled samples, with no GPU timing or phone result. The camera record is 163 bytes. The production build is byte-identical to the integrated GEN_04 build.

Seven focused tests passed including real city clearance at 16:9, 9:16 and 16:10, blocked paths, changing vehicles, target movement and loss, lifecycle, input bridge, instantaneous cuts and scenario framing.
