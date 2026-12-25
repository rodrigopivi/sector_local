# MOD_13 — Openings and frontages from styles

24 December 2026. Two parts of `packages/world-builder`. `houses.ts` turns a style (data) into a plan of doors, windows, shop windows and balconies. `frontage.ts` places it on a lot on a falling street. Neither draws.

| Asked for | Answer |
|---|---|
| Door, landmark and mission overrides | Rules by the ID of the house and of the opening. A `model` replaces the drawing and keeps lot and door. A named opening is kept, or the house is refused |
| Level thresholds | One level floor, 6 cm above the sidewalk at the main door. Other doors at most 20 cm |
| Closed collision rings | Checked for each house, from 50 cm below the lowest ground to the top |
| Usable approach | Each door has a place on the sidewalk 80 cm in front |
| Synthetic style, no Blender | Two invented styles, `cottage` and `arcade` |

## Checks

`tests/mod_13.test.mjs`, 6 tests, with a town whose streets rise 7 % or bend. Every door leads from ground one can stand on into its lot. Every opening lies in its wall, apart from the others and above the ground. A rule changes nothing else. On a street of 15 % the second door goes, unless a mission needs it.

## Not moved

The houses of the game keep their own code. In `src/streetFacade.ts` the choice of openings and the drawing are one piece, and its result is fixed by geometry hashes. Changing it would change every street. GEN_54 describes houses of the game in data files and can use these rules for new streets. `src/generative/architecture` did not change.

Own work, no data of Arequipa.
