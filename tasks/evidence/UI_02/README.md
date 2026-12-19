# UI_02 • Camera and rendering controls

18 December 2026. Open the pause button or press P while walking. Sensibilidad de cámara adjusts horizontal and vertical orbit from 25% to 200% in steps of 5%. Resolución del juego sets each dimension of the drawing buffer to 60%, 80% or 100% of its previous default, including the existing 2× device pixel ratio cap. These settings leave textures, geometry, shadows and HUD resolution alone. The original defaults are 100% and Alta.

## Matched views

| Dawn at spawn | Previous pause menu | Current pause menu |
| --- | --- | --- |
| 390 × 844, WebGL 2, emulated touch | [Before](before-phone.jpg) | [After](after-phone.jpg) |
| 1280 × 720, WebGPU | [Before](before-desktop.jpg) | [After](after-desktop.jpg) |

The taller panel retains the centered title, cream action and visible credits. The additional controls have room without scrolling at both sizes. The selected resolution uses the same filled treatment as Continuar. At [844 × 390](landscape-phone.jpg) the directions move beside the controls so both remain visible. Smaller screens can scroll the panel. No reference photograph was involved.

## Checks

The browser test pauses at spawn, sets the slider to 200%, selects Baja, checks the player position and buffer size, resumes, reloads, checks both values, chooses Media and resumes with P. A 50 px horizontal drag followed by forward movement measured 0.500 radians on both mouse and touch. The final slider interaction works with writes blocked. The node test covers inaccessible storage, malformed JSON and independent validation.

The phone viewport drew 390, 234 and 312 pixels across at Alta, Baja and Media. Desktop drew 1280, 768 and 1024. Baja renders 64% fewer pixels than Alta. Frame medians over 1.25 seconds stayed at 33.3 ms for emulated touch and 16.7 ms for desktop, before and after and at Baja. At default resolution median draws stayed at 134 and 211 respectively. These capped headless runs do not measure physical phone performance. The compressed entry grew by 0.83 kB and CSS by 0.40 kB. No new media.

Run from the root after npm run build. BUILD_DIR points to a previous build for baseline shots. Captures go to qa-output/UI_02.

```sh
mkdir -p qa-output/UI_02
node --test tests/settings.test.mjs
node tasks/evidence/UI_02/check.mjs
```
