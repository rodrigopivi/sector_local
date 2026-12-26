# QA_35 — The game before and after the two roadmaps

25 December 2026. Before: `a454301`, the last version without the engine and modules roadmaps. After: main at `c8971c89`.

**In short:** the game starts faster, needs about half the processor time in each frame and no longer freezes at the first steps. The first visit on WebGPU shows its loading card longer. The first walk into Calle Mercaderes still stops for a moment, but shorter.

## What got worse, or is still not good

- **First visit on WebGPU: the loading card stays 9.8 s instead of 6.1 s.** The old game let the player go after 6.1 s and then froze for 9.4 s. Now it moves smoothly from the first step. All in all it is ready 5.9 s earlier.
- **The first walk into Calle Mercaderes still stops**, for 0.6 s at its longest. Before it was 1.5 s on WebGPU and 0.9 s on WebGL 2. On WebGL 2 this stop comes back on every visit, and a ride there still has one stop of 0.18 s (before 0.20 s, not a sure difference).
- **The graphics chip takes longer for a picture while the player stands still**: 4.9 → 8.4 ms on WebGPU, 9.5 → 12.8 ms on WebGL 2. Riding on WebGL 2 shows it too (8.4 → 11.2 ms). The limit is 16.7 ms, so nobody sees it. This is probably not more work, see below.

## The numbers

Middle of five rounds. Every difference in this table was the same way in all five, unless it says "same".

| | WebGPU before | after | WebGL 2 before | after |
|---|---:|---:|---:|---:|
| First visit: the picture moves for good | 15.6 s | **9.8 s** | 16.3 s | **10.3 s** |
| Return: the picture moves for good | 8.7 s | **4.0 s** | 7.2 s | **4.1 s** |
| Return: longest stop in the first 2 s | 1.35 s | **0.07 s** | 0.26 s | **0.07 s** |
| Processor for a frame, standing | 8.3 ms | **4.5 ms** | 8.2 ms | **4.5 ms** |
| Processor for a frame, walking | 10.4 ms | **5.3 ms** | 10.6 ms | **5.2 ms** |
| Processor for a frame, riding | 9.8 ms | **4.5 ms** | 9.8 ms | **4.4 ms** |
| Triangles in a frame, walking | 9.4 M | **7.0 M** | 9.4 M | **7.0 M** |
| Graphics chip for a frame, walking | 10.0 ms | same | 10.7 ms | same |
| First visit, longest stop on the way to Mercaderes | 1.48 s | **0.58 s** | 0.92 s | **0.60 s** |
| Return, longest stop on the way to Mercaderes | 0.53 s | same (0.12 to 0.50 s) | 0.88 s | **0.57 s** |
| Graphics memory after going there and back | 2.8 GB | **2.4 GB** | 2.1 GB | same |
| Memory of the page after going there and back | 641 MB | **622 MB** | 538 MB | **512 MB** |

| | Before | After |
|---|---:|---:|
| Download of a first visit, packed | 27.8 MB | 27.6 MB, practically the same |
| of it before the player can walk | 27.5 MB | 23.5 MB |
| Lines of the game | 38,648 | 35,285 |
| Lines of the two packages | 0 | 2,125 |
| Lines of the tests | 22,826 | 21,907 |
| Lines of the tools | 16,261 | 13,426 |

## Not measured

- **No phone.** All numbers come from one fast laptop (Apple M4 Max, on its charger), without a visible window, at 1440 × 900 with doubled points and high quality. On a phone the times are longer, and the gain may be larger or smaller.
- The time of the download itself. It comes on top of a first visit.
- Rain, night, other streets, battery and heat.

## For those who want to know more

**The chip while standing.** Draws (245 and 247) and triangles (2.95 and 2.98 million) are nearly the same. A chip with little to do lowers its clock, and a picture then takes longer. Two tests fit this, but the clock itself was not read:

- With four times as many points and no limit the chip has to work as hard as it can. WebGL 2 is then faster in all five pairs (53 → 59 frames a second). WebGPU is equal in four (within 4 %) and slower in one (80 → 58). The old game also fell to about 60 in some runs. Why is not known.
- With 4 ms of useless work for the processor in each frame, the time of the chip in the new game falls to about that of the old one: 7.6 → 5.3 ms on WebGPU (old: 5.3) and 11.1 → 10.0 ms on WebGL 2 (old: 9.8). In the old game, which is busy already, the same extra work makes the time longer (8.5 and 11.7 ms).

**A frame of 83 ms on WebGL 2, about 3.5 s after the start,** is in both versions. In the table "standing" of [numbers.txt](numbers.txt) it shows only for the new one, because that starts earlier and the frame falls into the measured seconds. The page waits there for two shader programs. In some earlier runs WebGPU had one like it, in both versions.

**Method.** [measure.mjs](measure.mjs) looks at both versions from outside with the same code ([page.js](page.js)): keys, frames, the canvas and the calls to the graphics chip. The versions lie unpacked in `qa-output/QA_35/before` and `after`, built with `npx vite build`, unchanged. Only the test without a limit uses builds of `tools/engine/profile/build.mjs`.

- First visit: an empty browser, and shaders that the system has never seen (CORE_49). Return: the same browser once more.
- Old and new in turns, the first one changing each round. Each round went separately through the queue and waited until processor and graphics chip were free. Rounds that others disturbed were repeated, five in all.
- "Stop" is the longest time between two frames. "Moves for good" is the end of the last stop over 0.2 s in the first two seconds of walking.
- Lines without empty ones, counted by [lines.mjs](lines.mjs). The packages have 79 more in examples.

All values with their spread: [numbers.txt](numbers.txt). All rounds: [rounds.json](rounds.json). A small difference in every round, such as two draws, is still a small difference.

    node tasks/evidence/QA_35/lines.mjs a454301 c8971c89
    QUEUE=env sh tasks/evidence/QA_35/rounds.sh fill
    QUEUE=env sh tasks/evidence/QA_35/rounds.sh large 0 4
    node tasks/evidence/QA_35/measure.mjs size webgpu 0
    QUEUE=env sh tasks/evidence/QA_35/rounds.sh all 0 4
    node tasks/evidence/QA_35/measure.mjs sum
