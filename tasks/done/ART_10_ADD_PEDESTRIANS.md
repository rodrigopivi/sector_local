# ART_10 — Add pedestrians

Milestone: A3
Depends on: QA_03, ART_04
Priority: required
Owner: iris
Writes: src/pedestrians.ts, src/main.ts, src/walk.ts, tests/pedestrians.test.mjs, tasks/evidence/ART_10
Blocked by: none

## Outcome

Add a few residents who walk the mapped footpaths, sit on benches and pause at the arcade shops. Add quiet visitors in the nave. Reuse the procedural body with varied clothing and colours. Residents avoid the player and never block a stair, doorway or the route to the vendor. Expose a call that clears everyone safely before the disaster. Keep the Cathedral free of combat.

## Acceptance

- [x] Residents follow paths without passing through colliders or the player and clear the plaza on request.
- [x] Record draw calls and frame cost on Low and High with both renderers. Check variety, reduced motion and touch.

## Evidence and handoff

16 December 2026 • Iris ef76b6d reviewed with 4d595ae and integrated on eeed87b. Walkers now ease across turns and keep space at shared corners. Residents yield at exact overlap and ignore a player on the floor above. Pedestrians 13/13, npm test 255/255 before and after integration, dispatch checks 4/4. WebGPU and WebGL 2 replay had no page errors. WebGPU evacuation left zero people at 13 s and restored all 19. The production bundle omits the capture globals.

[Matched views and headless measurements](../evidence/ART_10/README.md) show readable silhouettes at plaza distance, with limited facial detail and some floating seated feet up close. Iris measured 13 extra draws, 16.7 ms median frames on Low and High for both desktop renderers and 33.3 ms on emulated touch. Final JS grew by 15,770 bytes. The guided tour settles into still poses. In play residents yield without physical blocking. FX_02 will trigger evacuation.
