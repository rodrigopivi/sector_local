# SZ_25: count every pigeon

Rodrigo saw "le diste" without a change in the count. There were three causes.

1. Birds of a finished flock that were in the air kept circling over the plaza. They could be hit and never counted. A finished flock now flies off over the roofs and is gone within 6 s.
2. A shot that struck nothing gave no message, so the "le diste" of the shot before stayed on the screen. Every shot now clears the message, and a miss says so.
3. The large number showed finished flocks, which moves after three birds of the same flock. It now shows pigeons, 0 to 12. The message names the flock and what is left of it, and the marks stay in the scope.

`play.mjs` plays a replay with real input. Every other shot goes at a flying bird. It compares the message of each shot with the count.

| Run | Shots | Counted | Message and count disagree |
| --- | --- | --- | --- |
| Before cause 2 was fixed, WebGPU | 21 | 12 | 8 |
| Desktop, WebGPU | 23 | 12 | 0 |
| Phone, touch, WebGL 2 | 31 | 12 | 0 |

The script fires once more after it has won and reports that shot as a mismatch. It is left out here. After these runs only the order of the marks and the card changed, so that a mark no longer covers the card. No flying bird was hit in the last two runs. One was in the first run, and `tests/sz_25.test.mjs` covers the count.
