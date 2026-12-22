# SZ_19 • Operation Clean Plaza

Use `?campaign=opening` on the south path in a fresh profile. An M01 checkpoint opens the M02 preview. Append `&replay=M01` to repeat the job.

## Reproduction

Run `npm run build`, create `qa-output/SZ_19`, then run `node tasks/evidence/SZ_19/live.mjs`. For the comparison pass set BASE to the absolute path of a built 2305a39 dist. The script reads camera and feet through walkAudit. It sends real key presses and mouse drags on desktop, touch taps, drags and virtual stick holds in landscape. It does not set player transforms or inject objective events. The crowd moves independently. If a person steps into a shot, check the warning and retry.

The script declines, reopens, accepts, pauses, resumes, cancels and checks for no checkpoint before starting again. It walks south → west → north → east around the gardens. The desktop run waits for a clear shot using the silenced air rifle. The landscape run removes the silencer. Both check completion, pressure and the saved M02 handoff. See [run log](runs.txt). The [blocked approach](blocked.jpg) is an earlier unsuccessful try across a bench. Moving to the north path gave a clear angle.

## Implementation and limits

The Bright Day lease owns the attempt and restores the entry camera, weather and position. Four distinct grounded groups count once each. The temporary flock uses 60 birds (18, 14, 16, 12) versus 30 in exploration. The existing reduced-motion option controls birds and staff. The ambient simulation resumes visibly on exit. The camera and player must both clear the host's oriented collision footprints, low ground edges and occupied personal space. This approximates silhouettes. It does not trace every rendered triangle.

The sightline settings are gameplay estimates in metres. The player has 21 m of reach. Tourist vision spans 6 m and patrol vision 13 m. Quiet and loud hearing radii are 2.8 and 20 m. A civilian reaction adds 12 heat once per shot and a patrol sighting adds 24 independently. The UI latches both. Exclamation marks indicate startled tourists. The patrol turns toward the player. Crowd routes stay intact. The administrator and patrol use existing resident assets. Aim uses a reticle and scatter action without a separate weapon model.

The [design](../../../GAME_DESIGN_PLAN.md) lists Air Rifle / Silenced Pistol and cash. The authored Arequipa scenario selects `airRifle`, `cash` and conditional `cleanFlockCash`. These are once-only ledger grants. No denominations or second weapon are inferred. The current controller also disqualifies a spotted run. Confirm equipment choice and pricing before economy release. A protected or unavailable save stays session-only and Continue returns to exploration. M02 remains a preview. SZ_03 owns combined acceptance.

## Visual and performance review

Compare [desktop before](desktop-before.jpg) and [active](desktop-mission.jpg), [landscape before](phone-before.jpg) and [active](phone-mission.jpg) from the same south spawn, Bright Day, low quality. The administrator stands to the left, leaving the path open. The raised marker separates the target from the player's head in third person. Shoulder aim places it just above the birds. The player still obscures the centre of the path in third person. Distant birds are small on a phone, so the direction, distance and clear-shot message matter. The landscape brief leaves the movement stick and action buttons accessible.

The build grows from 41 files and 27,491,505 bytes to 42 and 27,505,977 (+14,472 raw bytes). No new downloaded art. Frame samples cover about 1.1 seconds at rest in headless Chrome, with WebGPU at 960×600 and emulated touch WebGL 2 at 844×390 with reduced motion. These short capped samples cannot establish physical phone performance or sustained GPU cost.

| View | Frame median ms | Frame p95 ms | CPU median ms | Median draws |
|---|---:|---:|---:|---:|
| Desktop preview → active | 16.7 → 16.7 | 16.8 → 16.8 | 3.8 → 4.2 | 213 → 219 |
| Landscape preview → active | 33.3 → 33.3 | 33.4 → 33.4 | 3.9 → 5.7 | 217 → 222 |

See the [desktop aim](desktop-aim1.jpg), [clean result](desktop-result.jpg), [touch aim](phone-aim1.jpg) and [disturbed result](phone-result.jpg). Both routes checked refusal, pause, abort and restart. The desktop save recorded zero pressure and the touch save recorded 48. Type checking and 37 focused campaign, flock, session, sightline and camera tests passed.


The first full suite flagged the ambient pigeon wiring check and two bicycle timing limits. Exploration now calls the original ambient update directly and the hidden simulation pauses during the job. All three bicycle checks passed in isolation. The table uses the second mission capture after this fix. [First run](runs.txt) and [recheck](recheck.txt) preserve the samples separately. The landscape CPU median varied between 4.0 and 5.7 ms across runs.
