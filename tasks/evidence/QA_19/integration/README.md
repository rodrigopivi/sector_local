# QA_19 integration on ENV_29

16 December 2026 · Iris handoff `19a6896` · map `d0bee12` · route update `ba50d33` · frame clock `ca7f181`

## Review

The original [14 loop reports](../loop-summary.json), performance comparisons and imagery describe the earlier ENV_27 layout. Their recorded speeds meet the final tolerances described by Iris. The raw reports use an older threshold for three runs. All 14 returned successfully, but both inner diagonal approaches reached a shop wall before the rail in each run. This verifies containment there without demonstrating contact with those two rail ends.

Applying the original runner to ENV_29 failed 13 of 16 tests. The street boundaries had changed and both transverse arches were now closed. The revised plan turns around the piers, uses the front fence openings, and moves away from the folded passage gates before returning to the street. It checks both rear barricades at their current extents. An early stop now fails just like crossing the limit. The separate eight-barricade simulation also requires contact, including diagonal jumps.

The [16 focused tests](focused.txt) include both directions, all three paces and both input types in simulation. The browser rerun samples two complete production sprints on the revised map, in opposite directions. The other twelve real-time scenarios were not repeated. See the [matched gate and sidewalk views](../../ENV_29/README.md) for current visuals. The archived dry and rainy REF_05 series predates the new ironwork.

## Current production evidence

| Loop | Seconds | Peak m/s | Contacts | Location checks | Browser errors |
| --- | ---: | ---: | ---: | ---: | ---: |
| [keyboard-webgpu-high-west-sprint](keyboard-webgpu-high-west-sprint.json) | 180.01 | 8.07 | 9/9 | 8/8 | 0 |
| [touch-webgl2-low-east-sprint](touch-webgl2-low-east-sprint.json) | 178.33 | 8 | 9/9 | 8/8 | 0 |

[Build](build.json) · [Startup budget](startup-budget.json) · [First runs](loops.json) · [Touch rerun](clock-rerun.json)

The keyboard result uses the first run. The [first touch attempt](touch-first.json) completed the route with all contacts and labels but reported 8.70 m/s on the opening leg. The remaining measured legs peaked at 8.04 m/s or lower. That runner sampled after rendering and also discarded the original track when a stop triggered a braking correction. The repeat uses the animation frame timeline that advances the game and saves the track before braking. The production assets and 5% sprint tolerance are unchanged. This isolates a measurement risk without proving what caused the original spike.

Worst cold transfer through first control was 14,915,451 bytes against the 30,000,000 byte limit. This is +11,348 bytes relative to the archived pre-extension sample. Chrome ran headless with desktop and emulated touch input. No phone was tested.

The 1,483 ms gap in both touch logs and the 1,433 ms gap in the keyboard log include the deliberate pause check. Do not treat them as evidence of a rendering stall. The reported rear-door stall comes from the earlier development camera probe. Its cause remains unconfirmed. The production crossing does not directly reproduce that framing. Review the [original timings](../hitch.json) before investigating. The question of how clearly Santa Catalina signals the turn also needs a fresh look with the new gates. The added walkers pass the cafés but the chairs still have no diners.

The combined production suite passed 290/292 on the parallel run. The two failures were a 30 s WebGL 2 canvas timeout and an empty temporary plaza label in the touch test. Both also occurred during ENV_29. Both files passed all 16 checks on the serial repeat using the same build and original assertions.

## Reproduce

```sh
node --test tests/cathedralLoop.test.mjs
LOOPS=keyboard:webgpu:high:west:sprint,touch:webgl2:low:east:sprint node tools/cathedralLoop.mjs build loops
STARTUP_DIST=qa-output/QA_19/dist STARTUP_DIR=qa-output/QA_19/current node tools/startup-budget.mjs
```
