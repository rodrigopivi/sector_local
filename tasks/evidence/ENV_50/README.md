# ENV_50 • Life on Santa Catalina

From Lugares → Calle Santa Catalina, walk north past Moral. Look left before the next Ugarte turn for the textile display and bench. The visitor route follows the west sidewalk through the monastery entrance into the first court.

## What changed

The game enables 21 more walkers using the existing body, clothing and face assets. Ten routes serve Santa Catalina and the three links. Walkers follow the player ground sampler, yield, pause, turn or continue at shared route points. They can leave during the evacuation. The existing car keeps its own lane. West routes avoid crossing Moral and turn back before the San Francisco junctions. The west routes do not constitute a citywide pathfinder.

The commercial bays now extend into the building. Books, folded textiles and café stock have separate silhouettes. The new signs share one canvas atlas. The six business names are fictional. Carved floral reliefs on selected piers and window boxes on upper galleries use the masonry batches. All new geometry is procedural.

## Matched views

| Walking view | Before | After |
| --- | --- | --- |
| Santa Catalina | [Morning](views/before-0-walk.jpg) | [Morning](views/final-gl-0-walk.jpg) |
| Moral shop | [Close](views/before-0-shopClose.jpg) | [Close](views/final-gl-0-shopClose.jpg) |
| Bench and shops | [Morning](views/before-0-bench.jpg) | [Morning](views/final-gl-0-bench.jpg) |
| Ugarte | [Morning](views/before-0-ugarte.jpg) | [Morning](views/final-gl-0-ugarte.jpg) |
| Moral corner | [Night](views/before-4-corner.jpg) | [Night](views/final-gl-4-corner.jpg) |
| Monastery entrance | [Morning](views/before-0-visitor.jpg) | [Morning](views/final-gl-0-visitor.jpg) |

## Checks

The walking tests probe the center and both sides of each route every 20 cm, then simulate one minute and check the residents against solid objects, ground height and the Moral carriageway. They also check that residents leave and reset.

[Capture script](views.mjs) · [Original views](views/before.json) · [WebGL 2](views/final-gl.json) · [WebGPU](views/final-gpu.json)

From the project root run `node tasks/evidence/ENV_50/views.mjs final-repeat . gl` or use gpu with a fresh tag. The baseline is 281e28b. The headless Chrome captures use low quality, 960 × 600, seed 33 and lighting presets 0 and 4. Each pose settles for 1.8 seconds followed by 1.5 seconds of samples. The residents move in real time, so positions and visible counts can differ. The continuous camera pass travels from Z −234 to −244 over 6.5 seconds at X −56. This is a camera benchmark after warmup. It excludes initial loading. Hardware performance on a phone remains unmeasured.

The production build stayed at 31 files. Output grew from 27,267,184 to 27,271,595 bytes. JavaScript gzipped individually at level 6 grew from 422,846 to 424,936 bytes.

## Visual assessment

Against the [Moral corner and Alliance Française studies](../../../references/santa-catalina/README.md), the balcony rail now has breaks in its silhouette and small shadows from the planters. The pier flowers approximate carved stonework. The source has denser relief and more variations in stone tone. Looking down Santa Catalina the activity is concentrated on the sidewalks. The center still reads as a quiet pedestrian street. The [textile window](views/final-gl-0-shopClose.jpg) has three rows of folded stock and a readable valance. Its [night view](views/final-gl-4-shopClose.jpg) shows a bright fixture but the shelves below remain quite dark. The goods repeat at close range. Shops are display bays with no playable rooms.

The new residents reuse the city's clothing and face pool. Some likenesses recur. A seed fixes the cast and the route start points. Players and camera timing can change which walkers are visible. No new recorded voices or ambient sound are part of this pass.

## Results

All 459 tests passed. The original 73 residents became 94. Morning median WebGL 2 draws at the bench went from 38 to 45 and the long street view went from 88 to 104.

| 10 m pass | Median draws | Median CPU callback | Frame p95 | Longest interval |
| --- | ---: | ---: | ---: | ---: |
| [Original WebGL 2](views/baseline-walk.json) | 49 | 2.8 ms | 16.8 ms | 16.8 ms |
| [Updated WebGL 2](views/final-gl.json) | 62 | 3.2 ms | 16.7 ms | 16.8 ms |
| [Updated WebGPU](views/final-gpu.json) | 62 | 3.4 ms | 16.8 ms | 16.8 ms |

For the moving baseline use the baseline-walk tag with a checkout of 281e28b including assets and map data. All three passes recorded 391 frames at a display-limited median interval of 16.7 ms. The previous build ran the motion segment from a fresh load. The final runs followed the fixed views and returned to morning. CPU figures are descriptive. [Morning](views/final-gl-passing.jpg) and [rain](views/final-gl-wet.jpg) show the endpoint.
