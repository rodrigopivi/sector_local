# UI_03 · Mobile controls and opening previews

Run `npm run build` and `BASE=/path/to/baseline/dist node tasks/evidence/UI_03/mobile.mjs` with Chrome and a writable qa-output/UI_03 directory. The [probe](mobile.mjs) uses the same south path, dawn, low quality and reduced motion for each pair.

| View | Before | After | Median frame interval | Median draws |
|---|---|---|---|---|
| Emulated landscape phone, WebGL 2, 844×390 | [Before](before-phone-ready.jpg) | [After](after-phone-ready.jpg) | 33.3 ms both | 217 both |
| Desktop, WebGPU, 960×600 | [Before](before-desktop-ready.jpg) | [After](after-desktop-ready.jpg) | 16.7 ms both | 213 both |

On mobile the Cathedral facade is clear of the preset strip. The Spanish goal sits below the character between the touch controls. At [568×320 in English](after-phone-small.jpg) there is little space below the character, but neither pad overlaps the panel. Desktop keeps the lighting strip. The panel now explains the upcoming objective in place of the redundant start location when in range. Walking away restores the distance.

After applying the existing mobile orientation classification, both controls stay hidden in tour and walking mode even when a night preset is selected programmatically. The probe checks Bright Day on entry, release on exit, switching languages via pause, and desktop control visibility. It waits for resumed walking before checking the translated objective.

Production size increased by 407 bytes. [Frame samples](metrics.jsonl) cover 1.2 seconds per view on headless Chrome, with no physical device measurement. Mobile rain and time selection remain unavailable pending a new layout.

Parallel npm test reported 792 passes, two skips and two keyboard riding frame interval failures (21.92 and 19.42 ms). Both passed serially at 18.28 and 16.61 ms under unchanged thresholds.
