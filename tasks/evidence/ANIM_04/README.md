# ANIM_04 • Takeoff and landing

| Jump | Original | Updated |
| --- | --- | --- |
| Standing | [Before](before/stand.png) | [After](after/stand.png) |
| Sprinting | [Before](before/sprint.png) | [After](after/sprint.png) |

## Review

The old jump held the tattooed leg up and the arms wide even on the way down. In the updated [standing apex](after/stand7.png) the legs fold under the pelvis and the hands rise for balance. The ankles extend [before contact](after/stand13.png). At [0.9 seconds](after/stand17.png) both shoes are down, the pack and head dip, then the body straightens without a corrective step. The [sprint](after/sprint7.png) has a longer split between the legs. The left foot leads into the next stride while the arms return to their running swing. Every jump currently leads with that same leg. Individual stair heights beneath each shoe remain work for ANIM_06.

The character measures vertical displacement at the resolved root. Ground contact comes from traversal. A step up alone cannot trigger landing compression. Reduced motion softens arm spread, lean and impact. There is no input delay for a preparatory squat.

## Replay

Use the same script on both production builds. For the baseline build e97f485 keep a copy of this script available.

- Run `RUN=before node tasks/evidence/ANIM_04/jumps.mjs` on the baseline and repeat with RUN=after on the updated build.
- Chrome WebGPU High, seeded sunrise, 1280 × 720, 60 Hz simulation, 220 × 450 rear crops sampled at 20 Hz. Space stays down for 1.2 seconds per jump. Both before/after pairs of position logs matched byte for byte. The subject reaches 0.935 m world height at 0.4 s and returns to 0.055 m by 0.8 s. Each clip resets at the loop boundary.
- Run `node --test tests/{jump,gait,follow,turn,input,traversal}.test.mjs` for the 42 focused checks. New tests cover 30, 60 and 120 Hz, midair repeat input, interrupted movement, standing, walking, sprinting, Cathedral stairs, reduced motion and reset.
- Run `FRAME_DIR=qa-output/ANIM_04/timing node tasks/evidence/CORE_03/measure.mjs` on the updated build. Moving median callbacks measured 6.5 ms WebGPU, 5.8 ms WebGL2 and 5.6 ms touch emulation versus 6.2, 5.6 and 6.7 ms in ANIM_08. Draws remained 404, 404 and 351. These headless route measurements include run variability and do not establish physical phone performance or isolated jump cost.
- Main JS grew from 970.30 to 971.94 kB (291.24 to 291.91 kB gzip). No new runtime assets.
