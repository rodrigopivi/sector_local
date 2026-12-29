# VEH_05 evidence

Rodrigo found that the bicycle sometimes cannot get over the edge of a sidewalk. Two rules did that. A kerb stopped a bicycle faster than 2.5 m/s, and cruise is 8 m/s. A rise of more than 12.5 cm counted as a flight of steps.

Now a single edge up to 20 cm is ridden over at any speed. Two or more risers the same way that add up to more than 12.5 cm are a flight and stop the bicycle. Garden beds stay closed, because they have hedges and flowers. At an edge the height and the pitch ease over about 0.05 s.

## The whole map

`PART=0/6 node edges.mjs` finds the edges in one of six strips and rides over each one up and down, from a standstill, at cruise and at a sprint, at 0, 45 and 65 degrees. [Counts](count.json) for 3,833 sidewalk edges with 1.3 m of room on both sides:

| | Got over | Stopped |
| --- | --- | --- |
| Before | 17,123 | 45,436 |
| Now | 61,808 | 751 |

The 751 stops are at 78 places on the climbs from La Marina. There the sidewalk is a staircase beside a sloping road. Its side is up to 49 cm high, or the bicycle meets several of its steps. The list left out 175 flights and 244 edges of garden beds.

## In the game

`MODE=webgpu|webgl WAY=... node ride.mjs` gets on a bicycle in the plaza and rides with real keys down to the road and up the sidewalk of the arcades, several times. WebGPU: no stop. WebGL 2: one stop, at a stone column. The largest lift in one picture was 1.6 cm. No page errors. [Pictures](ride.jpg).

Phones were not measured.
