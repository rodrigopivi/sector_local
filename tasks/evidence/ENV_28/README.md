# ENV_28 • Wider streets, open gates and pedestrian journeys

16 December 2026 · [Passage reference study](../../../references/pasaje/README.md) · [Capture script](review.mjs)

## Walking around the block

The Cathedral and the restaurant fronts stay in place. The outer façades, lamps, road closures and rain coverage follow the widened streets. These dimensions are provisional design choices for play. They have no survey confirmation.

| Street | Plaza end, m | Passage end, m | Dry dawn, WebGPU High |
| --- | --- | --- | --- |
| Santa Catalina | 7 → 11.9 | 8 → 13.6 | [Before](../ENV_26/webgpu-side.jpg) · [After](webgpu-side.jpg) |
| San Francisco | 8 → 13.6 | 9 → 15.3 | [Before](../ENV_26/webgpu-francisco.jpg) · [After](webgpu-francisco.jpg) |

Both sidewalks on each street now start at 2.1 m wide, up from 1.65 m. The outer pavement broadens where the shops step back. The extra space makes the curb and pedestrian paths easier to distinguish. It also reveals how regular the repeated shop bays are.

Compare the [west entrance](webgpu-west-gate.jpg) and [east entrance](webgl2-east-gate.jpg) with the ironwork and pale stone in photos 1 and 4. The open leaves frame the lanterns and keep the [centre clear](webgpu-lane.jpg), as in photo 3. The finials and rings are an interpretation. Their small details merge into a dark silhouette from across the street. The [Cathedral rear door](webgpu-gate.jpg) remains closed.

## Residents

| View | ART_13 | ENV_28 |
| --- | --- | --- |
| Bench | [Before](../ART_13/stills/webgpu-bench.jpg) | [After](webgpu-bench.jpg) |
| Hat | [Before](../ART_13/stills/webgpu-face-hat.jpg) | [After](webgpu-face-hat.jpg) |
| Glasses | [Before](../ART_13/stills/webgpu-face-long.jpg) | [After](webgpu-face-long.jpg) |
| Walker | [Before](../ART_13/stills/webgl2-face-walker.jpg) | [After](webgl2-face-walker.jpg) |

These use the ART_13 subject-relative camera settings. Pose, gaze and background can vary during movement. The fitted eyes, recessed lids and continuous nose soften the fixed stare. The new proportions help at walking distance. The shared facial structure, rigid expressions and hair edges are still apparent in close-up.

The 23 residents include 12 walkers. Four use a new path linking the shops on both streets through the cafés. Walkers can continue onto connected plaza paths, slow down to look at places of interest and turn toward their direction of travel. Compare the [approach](webgpu-step-0.jpg), [stride](webgpu-step-2.jpg) and [follow-through](webgpu-step-5.jpg) from one stationary camera. Weight shifts toward the planted leg and the hem follows both thighs. This is procedural motion with authored routes. Walkers still turn back at dead ends.

The pedestrian tests sample 255 seconds at 30 Hz, checking both directions through the gates, clearances, sidewalk heights, a stop at the cafés and a path change. A separate test compares moving leg poses across all 12 walkers. Guided tour stillness, evacuation and restoration remain covered.

## Reproduce

Run `node tasks/evidence/ENV_28/review.mjs` from the root. Results go to `qa-output/ENV_28/review/`. The development hooks position the cameras and enable live walkers during portraits. Each traversal starts with a jump, then uses keyboard or touch input along three legs of the block. The script checks the passage label and the return to the plaza. Both desktop runs go west to east at 1280 × 720 High. [Emulated touch](touch-turn.jpg) reverses the route at 844 × 390 Low with reduced motion. All use Amanecer, dry. This check is separate from QA_19.

The production entry grew from 1,022,504 to 1,027,650 bytes (+5,146). The rain mask adds 76,800 bytes when generated. Resident rendering still uses 20 instanced draws. The figures below cover the whole scene during the passage crossing in headless Chrome. Draw counts are snapshots. Frame pacing here cannot establish physical device performance.

| Device profile | Frames | Mean ms | P95 ms | CPU mean ms | Draw calls | Errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [WebGPU](webgpu.json) | 240 | 16.66 | 17.50 | 3.95 | 207 | 0 |
| [WebGL 2](webgl2.json) | 240 | 16.67 | 17.60 | 3.11 | 207 | 0 |
| [Touch WebGL 2](touch.json) | 240 | 33.34 | 34.30 | 5.61 | 312 | 0 |
