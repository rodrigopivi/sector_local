# SL_21 · On-foot camera study

Open `?play&camera=lab`. Cycle views with V, swap shoulders with X, or hold the right mouse button for temporary aim. The wheel zooms. Touch uses the view, shoulder and magnification buttons. The mobile run uses reduced motion. M01 exposes shoulder aim only after entering its preview. Campaign and pilot links exclude the study, including failed pilot launches. Riding clears the view override.

## Integration

The capability sample exposes cameraAccess based on temporary and permanent gear and any forced action. Pass the current access through Encounter.cameraAccess. Opening samples its preview entry stage once. Live objectives must refresh access as stage and area change, check the current mission token and independently authorize every action. An aiming camera never grants a shot. M13 completion grants fpsAim. The restricted M01 view uses missionAim. Test coverage traverses all 31 definitions.

The follow rig owns yaw and pitch and keeps its ordinary distance tracking active. Aim blends over that pose with configurable shoulder displacement, eye height, lens angles, zoom limits, response and sensitivity in aimCamera.ts. The movement vector remains independent of aim. On foot the facing turns to the reticle while strafing. The lateral boom uses the same expanded collision footprints as follow, including a sweep along the interpolated diagonal. At close clearance the local mesh is hidden to avoid seeing inside it. The first-person view currently has no arms or weapon model. This changes the local shadow too. It does not solve projectile clearance. SL_19 must test both the reticle and actor sightlines.

## Visual review

Compare the dawn south approach on low quality, with natural changes to ambient actors. The mission column deliberately uses Bright Day. Desktop uses WebGPU at 960×600 and emulated landscape touch uses WebGL 2 at 844×390.

| Run | Previous | Third | Right | Left | First | M01 |
|---|---|---|---|---|---|---|
| Desktop | [Before](desktop-before.jpg) | [3PP](desktop-third.jpg) | [OTS](desktop-right.jpg) | [OTS](desktop-left.jpg) | [FPS](desktop-fps.jpg) | [Preview](desktop-mission.jpg) |
| Phone | [Before](phone-before.jpg) | [3PP](phone-third.jpg) | [OTS](phone-right.jpg) | [OTS](phone-left.jpg) | [FPS](phone-fps.jpg) | [Preview](phone-mission.jpg) |

The original fountain alignment survives the third-person return. Shoulder mode enlarges the flock and puts the head off the center line. The first-person horizon is lower than the chase view and the foreground is clear. The mission panel covers the lower torso on touch, leaving the sight and both controls clear. Revisit that panel when live objectives replace the preview.

## Reproduction and cost

Build the previous main at 57011b3 separately. Run these commands in the feature checkout with Chrome available.

```sh
mkdir -p qa-output/SL_21
npm run build
BASE=/path/to/baseline/dist node tasks/evidence/SL_21/views.mjs
node tasks/evidence/SL_21/views.mjs
node --test tests/{sl_21,sl_18,sl_02,follow}.test.mjs
```

The [browser probe](views.mjs) checks position, rotation and FOV after cycling and after cancelling the mission. It uses taps for camera changes and zoom on mobile and keyboard input for movement and pause on both. Headless frame medians held at 16.7 ms desktop and 33.3 ms phone. Phone CPU medians reached 5.5 ms in FPS against 3.7 ms before. These are short capped samples, with no physical device measurements. See [frame samples](frames.jsonl). Production output increased by 4,963 bytes, from 27,486,291 to 27,491,254.

## Checks

24 focused tests passed. Parallel npm test passed 808 and skipped two. The fallback input distance reached 2.54 m against 2.5 m and both bicycle timing limits failed at 24.88 and 24.78 ms. All three passed under --test-concurrency=1 with unchanged checks, with bicycle frame intervals of 17.88 and 18.24 ms. Concurrent timing is still variable.
