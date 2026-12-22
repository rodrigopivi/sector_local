# CORE_24 The glow stops gaining memory

2026-12-22 • Iris • base `be08cb9`

The city no longer gains memory while it is open. The picture and the frame times do not change.

## Cause

Heap snapshots of the city alone, 40 seconds apart, showed 48,540 new listener closures on WebGPU and 24,260 on WebGL 2, all on ten textures of the glow pass.

In Three.js r180, `Sampler.js` makes a new listener each time its texture changes and tries to remove that new one, so the old one stays. The stock glow uses one material for both blur directions and changes its texture twice per level in every frame.

Three.js r181 fixed the listener. Moving to it would touch all rendering, so it was not done here.

## Change

`src/bloom.ts` extends Three's `BloomNode` with one blur material per direction. Each keeps its texture, so nothing is added per frame. `src/lighting.ts` imports it. It relies on private parts of r180's `BloomNode`. The test reports when Three.js no longer needs it.

## Memory

City alone, tour view, Low, headless Chrome on an Apple M4 Max, forced garbage collection, 40 seconds, one start each:

| MB per minute | Before | After |
|---|---|---|
| WebGPU | 3.15 | −0.44 |
| WebGL 2 | 1.38 | −0.04 |

After the first reading, the new build stays within 0.02 MB.

## Picture and speed

- `tests/core_24.test.mjs` draws one scene with Three's glow and ours. The largest pixel difference is 0 on WebGPU and WebGL 2, before and after a resize.
- `views.jpg` is the city: WebGPU above, WebGL 2 below, before on the left and after on the right. The crowd moves, so these are not pixel-matched.
- Frame times, two starts of 600 frames each: median 16.7 ms, p95 16.7 to 16.8 ms and worst 16.8 ms in every run, before and after.
- `aged.mjs` tried to find out whether the leftovers also slow the old glow after 10 and 30 minutes. It added 0.3 to 1.2 ms of CPU, but the same at both times, and identical runs differ by up to 0.4 ms. This is inconclusive.

## Checks

- `npm run build` passes.
- Test files without a browser: 764 pass, 2 skipped because they need local model inputs, 0 fail.
- The ten that open a browser, one at a time: 57 pass, 0 fail.

```
node --test tests/core_24.test.mjs
node tasks/evidence/CORE_24/measure.mjs OUT build    # then heap, views, frames
node tasks/evidence/CORE_24/aged.mjs OUT.json
```

## Limits

- Each window resize still leaves about 11 listeners in the test scene, from the same r180 defect. That is per resize, not per frame.
- Memory was measured for 40 seconds, on Low, in the tour view without rain. Play, High and a phone were not measured.

## Next consumer

QA_31, for its phone run.
