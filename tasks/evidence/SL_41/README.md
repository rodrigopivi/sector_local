# SL_41 evidence

`node tasks/evidence/SL_41/review.mjs`, also with `MODE=webgl`. It puts the player beside each client; keys, the pause menu and the reload are real. All its checks passed on WebGPU and WebGL 2, with no page errors.

| Fault found in the review | Now |
|---|---|
| "Play again" could not be taken back, so the mark stayed | Q takes it back from anywhere; no card and no mark |
| Clients blocked the way before they appeared and after they left | Only people who are there block the way |
| People of a won mission stood still | They move until the player is 45 m away, then leave |
| A new difficulty waited for the next start | It applies to the repeated delivery |
| M03 always announced another job | Only when M04 is not won |

M04 was also played to the end again on foot, Normal, WebGPU: 4 deliveries, 1 frame over 50 ms (83 ms) of 6,510. `review.mjs` shows longer frames because it jumps across the city. The M03 text was not looked at on screen.
