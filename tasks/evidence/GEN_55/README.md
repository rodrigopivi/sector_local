# GEN_55 — Data streets anywhere in the city

26 December 2026 • Apple Mac, Chrome

A new district now needs a folder in [content/streets](../../../content/streets/README.md) and no code. Calle Santa Marta, 88 m east of Jerusalén, is the first one opened that way. Its line follows OpenStreetMap. Widths, heights and houses are guesses.

## What was checked

| Question | Result |
| --- | --- |
| Do the three streets of GEN_59 and GEN_60 stay the same? | Yes. Houses, walls, collisions, paving, people, lamp map and rules for drawing have the same fingerprints |
| What changed in the collisions? | One rail gone and five blocks added, all at Santa Marta. The other 1,752 are the same |
| Can it be walked and ridden? | Yes, both ways and from Jerusalén on, with people on both sidewalks |
| Does a view from outside miss a piece? | No, in 64 views from 16 places. The first rule missed the street in 8 views, from Jerusalén and Rivero, and was widened |
| WebGPU and WebGL 2 | Both without errors, by day, at night and in rain |

| | Before | After |
| --- | --- | --- |
| Start, three runs | 4.80–4.95 s | 4.82–4.88 s |
| Geometry | 256.8 MB | 257.4 MB |
| Code, compressed | 1,592 kB | 1,596 kB |

![Santa Marta with WebGPU](streets-webgpu.jpg)

[The same with WebGL 2](streets-webgl2.jpg)

## Ten more joints, tried and removed

`joints.mjs` puts a street of 40 m at ten other rails in a throwaway copy. This showed two faults that one street alone had hidden: a joint cut holes into the paving of others at the same X or Z, and changed their height, even 400 m away. Both are fixed.

![Trial streets](joints.jpg)

Seven joints are ready. San José is not, because the cars of Calle Moral leave through an archway there. At La Merced and Álvarez Thomas older fronts stand in the way until ENV_67 and ENV_68. The rails by the river, the oval and the bridges, and those without an ID, were not tried.

## Run it again

Copy `shots.mjs` and `cost.mjs` to `qa-output` with `hook.mjs` and `sheet.mjs` of [GEN_59](../GEN_59/README.md), and change `../../../tools` to `../tools`. `cost.mjs` compares the builds `qa-output/dist-old` and `qa-output/dist-new`.
