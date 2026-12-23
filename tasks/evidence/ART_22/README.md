# ART_22 · Street conversations, seen in the game

22 December 2026 · merged with main fc8c60d (140 residents)

**Residents now stop, talk and walk on.** Pairs form by themselves on San Francisco, Santa Catalina and in the park. One trio talks on the first block of San Francisco. Frame times in the browser are still pending.

![The trio](trio.jpg)

## What people do

- **Speakers** use one hand at a time: offering, opening, marking a point, calming, showing something. In about a third of these the other hand joins later, lower and with another shape. Short replies and some longer ones use no hands. Some people raise a hand as they leave.
- **Listeners** change their weight from leg to leg every few seconds, nod, and sometimes fold a forearm across the front. Heads follow the speaker with short looks away. Adults look down to a child, and [children look up](child.jpg).
- **Feet** stay on one spot. When the body turns, the shoes follow one step at a time, on arrival and on [departure](departure.jpg).
- **The trio** waits. Nobody would see a 30 second talk that starts with the game, so these three keep talking until the player has been within 25 m for 20 s. Then they finish, say goodbye and rejoin their routes.

## What changes for everyone else

| Who | Change |
| --- | --- |
| Plaza residents | None. Path, timing and glances are identical after three minutes |
| Seated people and shoppers | Same place and pose. On these streets and Mercaderes their idle glances come at other moments, because the walkers share one random sequence with them |
| Three walkers of the trio | Two start on the cobbles instead of the sidewalks beside them. The third already started there |
| Other walkers on San Francisco, Santa Catalina, the park and Mercaderes | Same people, looks, pace and rules. Their starting places are the same. Within seconds they choose other turns and pauses than before, for the same reason |
| Greeter, and the ten residents of Jerusalén | Never asked to stop. The ten share the random sequence too, so their turns also differ |
| Tour views | Nobody talks if the tour comes first |

## Checks

| Point | Result |
| --- | --- |
| Two groups through stop and departure | The trio and the Santa Catalina pair were followed in the game. In tests the trio resumes route and direction, each at a different moment, while people pass in both directions |
| Planted feet | While they stand, both shoes move less than 0.5 mm a frame in over 90 % of frames. The rest are steps, one shoe at a time |
| Eye lines | Listeners face the speaker, within 0.22 rad, more than 72 % of the time. The rest is noticing a new speaker late and glancing away |
| Hands and clothes | Sampled twice a second against the dressed body: never more than 32 mm inside. In two minutes at five samples a second the deepest was 14 mm, and only two people touched at all. The same measure gives up to 96 mm for residents who stand without talking, unchanged by this card |
| Tour freeze | Hands go down in 1.5 s, the pose then holds exactly, and the talk goes on afterwards |
| Evacuation, return, player stepping in | Tested in mid-gesture. Hands come down without a jump, everyone gets away, and the restored crowd matches its start |
| Reduced motion | Smaller gestures, no beats or folded arms, a third of the weight shift. The plan is the same |
| Renderers | [Viewed](webgl2-night-reduced.jpg) by day on WebGPU and WebGL 2, on a wet night on WebGL 2, and with reduced motion on WebGPU. No console errors. The trio was viewed again on both after the merge. The pictures here are from just before it |
| Doors | San Francisco doorways are now listed and refused. Santa Catalina's are listed nowhere, so only its kerb side is offered |
| Jerusalén | Tested for four minutes: its ten residents keep walking and are never asked. With `?jerusalen=off` the same trio meets |
| Soak, 30 simulated minutes over three seeds, 140 residents | [94 groups](soak.txt). No talker on a carriageway, sent back to the wrong route, or closer than 0.5 m to anyone |
| Tests | `tsc` clean. New file 8/8, ART_21 12/12. `npm test`: see below |

`npm test` before merging main: 1,033 passed, 0 failed, 7 skipped. On the final merge, on a very busy machine: 1,046 passed, 4 failed, 7 skipped. The failures were browser tests in `capture`, `gen_34`, `riding.integration` and `sunrise`: three timeouts and one frame comparison. Run alone, all four files pass. `gen_34` first hung alone for nine minutes without using the processor, then passed. `sunrise` hung once in an earlier full run. A picture tool that does not load the game hung the same way, so Chrome on the busy machine is the likely cause, but this was not proven.

## Cost

CPU time of one crowd update in Node on a shared laptop at 60 Hz, middle of three runs. Measured with 130 people before the merge, while the machine was fairly quiet:

| Milliseconds | Mean, without | Mean, with | p95, without | p95, with | Worst, without | Worst, with |
| --- | --- | --- | --- | --- | --- | --- |
| Movement only | 1.05 | 1.00 | 1.24 | 1.32 | 1.61 | 3.33 |
| Camera beside the trio | 1.13 | 1.14 | 1.35 | 1.37 | 1.71 | 3.19 |
| Every resident posed | 1.56 | 1.59 | 2.06 | 2.12 | 2.46 | 3.67 |

The average hardly changes. Single updates can take about 1.5 ms longer. One small arm change came after this table. A repeat with 140 people ran on a busy machine and is too noisy to use for more than the average: 1.79 without and 1.82 with, beside the trio.

The build grows by 27 KB before compression. **Browser frame times and phones are pending.** No asset was added.

## Limits

- Fingers have no bones, so hands keep one shape. Mouths do not move.
- Trios other than the staged one stay rare, as ART_21 found.
- If the player never visits San Francisco, the trio talks on.
- The ordinary standing pose still sinks hands into thick clothes. That could use the measurement made here (`hang` in `src/life/gestures.ts`).
- A dark spot shows on the back of some T-shirts. It comes from the clothing finish or its texture, not from the pose, and was not investigated.

## Repeat

`node --test tests/art_22.test.mjs`, `node tasks/evidence/ART_22/cost.mjs`, `node tasks/evidence/ART_22/soak.mjs`, and [look.mjs](look.mjs) for the views.
