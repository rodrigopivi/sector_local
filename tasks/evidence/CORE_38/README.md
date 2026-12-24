# CORE_38 • Only the people near the player have a body

23 December 2026

**The page holds about 170 MB less from the start. The 271 residents still walk their routes, but only those within 140 m of the camera have a body, usually 20 to 65.**

## Change

- `src/pedestrians.ts`: with `keep`, a person gets a body within 140 m and loses it past 170 m. People are drawn up to 110 m, so nobody appears or vanishes in sight. One body is made per frame, nearest first, and more only when someone in view has none, as after a jump. Phones rest as long as each body took.
- Three r180 never lets go of a mesh that was drawn with a shared material. So a mesh and its bone buffer are used again for the next person.
- On WebGL 2 the vertex arrays of a dropped person are deleted as well, or the driver would keep the buffers (as in GEO_09).

## Memory

Phone settings, headless Chrome on a MacBook, one run each. "Page" is array memory in the page.

| WebGPU | Before | After |
|---|---:|---:|
| People's shapes at the start | 188 MB | 33 MB |
| Page at the start | 675 MB | 504 MB |
| Page after 20 jumps between five places | 691 MB | 554 MB |
| Vertex and index buffers after the same jumps | 469 MB | 392 MB |

Over 60 jumps the page stays between 540 and 548 MB after the tenth, so nothing leaks (WebGPU). WebGL 2 was followed for 20 jumps: 550 MB, with 1,065 vertex arrays.

The long lap of ENV_87 (Bolívar, Moral, San Agustín, Cruz Verde, Puente Bolognesi, La Marina), WebGPU, buffers on the graphics card. The figures before are from ENV_88:

| | Peak before | Start now | Peak now | End now |
|---|---:|---:|---:|---:|
| Ordinary game | 595 MB | 206 MB | 416 MB | 413 MB |
| With `&sectors` | 572 MB | 206 MB | 380 MB | 362 MB |

Triangles stay at a median of 2.99 million and 6.00 million at 95 %. Draws are 195 and 364.

These figures were taken before the last correction below, which adds one body at the start. They were not repeated.

## One body before the first frame

The shopkeeper of `?pilot=mercaderes` and the visitor borrow the crowd's materials. The scene is set up before the first frame, when nobody had a body yet, so the shopkeeper failed to appear. One browser test caught it. One body is now made before the first frame, and the materials are lent directly, whoever is near.

## Speed

A ride up San Francisco at 9 m/s, frames limited to 30 per second. Milliseconds:

| | Median | 99 % | Longest |
|---|---:|---:|---:|
| WebGPU before | 33.3 | 34.9 | 40 |
| WebGPU after | 33.3 | 38.8 | 42 |
| WebGL 2 before, two runs | 33.3 | 34.9 and 35.8 | 248 and 96 |
| WebGL 2 after, two runs | 33.3 and 33.4 | 39.8 and 39.2 | 128 and 46 |

Making a body takes 6 ms here (5 to 8 ms). A phone will take longer.

## Tests

`tests/core_38.test.mjs`: a person who comes back has exactly the same shape; one with a used mesh stands exactly as with a new one; nobody within 112 m is without a body during a ride at 9 m/s; the evacuation and the return work.

All unit test files: 1,236 passed, 0 failed, 0 cancelled, 7 skipped (they need Blender or private files). All browser test files: 68 of 68 passed, on the final code.

## Limits

No phone was used. After a jump to a far place, people in view arrive over the first moments.
