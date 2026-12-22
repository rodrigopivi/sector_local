# SZ_18 · Arequipa opening session

## Try it

Open `?campaign=opening`. Start with E or the panel button, walk, zoom, pause with P, change language and leave with Q or the panel button. Choose night and rain before entry to test restoration. Return to the tour to discard the attempt. Ordinary walking, tour and pilot URLs do not mount the opening. A pilot parameter wins when both are present.

The preview hosts the first stage only. It does not advance objectives, grant rewards or write checkpoints. A new game offers Operation Clean Plaza. The browser probe seeds a structurally valid completed M01 boundary to test Tourist Takedown. A requested replay must already be completed. With both complete and no requested replay the preview offers M01 again. An inaccessible store reports session-only mode and incompatible data stays protected.

## Contract for SZ_19 and SZ_20

- The city owns entry. Start M01 at the south spawn, M02 at (−1.5, −12) metres to leave room at the runner start. Both require a grounded walker within 2 m horizontally and 30 cm of the path elevation. These tolerances and the two daylight palettes are provisional.
- The bridge owns attempt identity. Validate the profile's talk or witness permission on entry. The initial sample is a stationary exterior third-person request. The live follow rig limits the camera against world geometry. The walk keeps the original traversal and rig while the same character uses temporary movement state. Input is cleared at both boundaries. Mounting is disabled during the preview. The character returns to idle, with no attempt to rewind ambient animation or the crowd.
- The session uses one snapshot for the entry stage. The host applies the named dry weather and suspends preset interpolation. Leaving aborts the token and releases the snapshot. Rain resumes using the normal transition. Walk cleanup runs even if restoring the lighting throws.
- Extend this owner with stage-specific actors, event validation and disposal before restoration. Re-sample the actual area on stage actions and pause timers with the host. Reuse the existing bridge for settlement and refresh the selected checkpoint after completion. Do not treat entry or an elapsed preview as mission evidence.

## Verification

Run from the worktree with Chrome available. BASE points to a separate production build of e4dee50.

```sh
mkdir -p qa-output/SZ_18
npm run build
node --test tests/sz_18.test.mjs
BASE=../../../dist node tasks/evidence/SZ_18/session.mjs
node tasks/evidence/SZ_18/session.mjs
```

The probe uses low quality and reduced motion. Each renderer has a desktop 960×600 and emulated landscape 844×390 run. Compare each before and ready pair at dawn on the same south path. Active shows Bright Day from that camera. Second shows the English afternoon preview from the other trigger. Ambient walkers can differ. The browser checks compare the exact position, quaternion and FOV on return as well as feet. The touch runs use taps for the session and pause controls and synthetic W for walking. Desktop runs additionally exercise zoom, rainy night, tour return and pilot isolation. The focused tests cover invalid entry, duplicate start, denied storage, invalid data, replay and an injected apply failure.

The desktop panel sits below the lighting strip until entry. It covers part of the left tree canopy but leaves the protagonist and fountain visible. On landscape touch it fits between the stick and action buttons just below the character's feet. The active view frees the skyline by hiding the preset strip. The M02 facade reads warmer, though the shadow direction is shared with M01. Small storage text and touch ergonomics still need a physical phone check.

## Cost

Build output grows from 39 files and 27,444,571 bytes to 41 files and 27,485,884 bytes. The optional JS and CSS account for 39,696 bytes together. City startup grows by 1,617 bytes. No new art assets. Frame samples use 1.3 seconds after settling. The headless cap limits conclusions about GPU cost.

[Raw samples](metrics.json) · [Probe](session.mjs)

| Run | View | Median / p95 interval (ms) | Median CPU (ms) | Median draws |
|---|---|---|---|---|
| gl | before | 16.7 / 33.4 | 3.6 | 213 |
| gl-touch | before | 33.3 / 33.4 | 3.7 | 217 |
| gpu | before | 16.7 / 16.8 | 3.7 | 213 |
| gpu-touch | before | 33.3 / 33.4 | 3.8 | 217 |
| gl | active | 16.7 / 16.8 | 3.6 | 213 |
| gl-touch | active | 33.3 / 33.4 | 4.8 | 217 |
| gpu | active | 16.7 / 16.8 | 4.2 | 213 |
| gpu-touch | active | 33.3 / 33.4 | 3.9 | 217 |

## Matched captures

- gl · [before](gl-before.jpg) · [ready](gl-ready.jpg) · [active](gl-active.jpg) · [second](gl-second.jpg)
- gl-touch · [before](gl-touch-before.jpg) · [ready](gl-touch-ready.jpg) · [active](gl-touch-active.jpg) · [second](gl-touch-second.jpg)
- gpu · [before](gpu-before.jpg) · [ready](gpu-ready.jpg) · [active](gpu-active.jpg) · [second](gpu-second.jpg)
- gpu-touch · [before](gpu-touch-before.jpg) · [ready](gpu-touch-ready.jpg) · [active](gpu-touch-active.jpg) · [second](gpu-touch-second.jpg)

## Test results

Four focused tests and all four browser configurations passed. Parallel `npm test` reported 791 passes, two optional offline skips and two failures. The default bicycle timing check measured 21.47 ms riding vs 16.67 walking. The riding and sunrise workers stalled and were terminated after a separate serial run of both files passed all four checks. That run measured 17.43 ms riding vs 16.68 walking on the default renderer. The same isolated keyboard and sunrise checks passed on e4dee50, with 17.40 vs 16.67 ms. This comparison does not establish performance under concurrent load. No thresholds changed.
