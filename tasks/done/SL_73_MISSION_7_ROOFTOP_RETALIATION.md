# SL_73 — Mission 7: Rooftop Retaliation

Milestone: B1
Depends on: SL_72
Priority: required
Owner: claude
Writes: src, tests, content, assets, tasks/evidence
Blocked by: none

## Outcome

«Represalia en los techos». The cartel learns who protected the plaza and comes for the player on the roof of the portal, at dusk. The owner approved this plan on 2026-12-30: a wave up the stairs with the pistol, two marksmen on the balconies across with the rifle, and a last wave from both sides. The reward is body armour and a larger magazine.

## Acceptance

- [x] Toño offers the mission after mission 6, and says by voice where each attack comes from. An arrow or a mark shows it on the screen.
- [x] Before a marksman fires, a steady glint shows for long enough to take cover. Nothing flashes.
- [x] The pistol and the rifle change with one key, and with one button on a phone.
- [x] The player wins by standing through the three parts and loses when their health is gone. There is no time limit.
- [x] A robot wins on every level with a mouse, and by touch on one. It also loses once. Mission 6 leads into mission 7.
- [x] Violence stays as in mission 5. No police emblem and no name of a real cartel. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

`src/cities/arequipa/siege/`: `rules.ts` (roof, cover, marksmen, levels), `figures.ts`, `index.ts`. The fight on the stairs is the one of mission 5 with another place (`Arena` in `ambush/rules.ts`).

- Robot `tasks/evidence/SL_73/play.mjs`: won easy (English), normal and hard with a mouse, and normal by touch at 750×326. Lost once to the marksmen, and began again with Toño. It lost hard several times before two changes: everybody of the last part is announced at once, and the weapon can be changed in the pause between two parts. After them it won hard twice of two.
- Mission 6 leads into mission 7 with one Toño: end of `tasks/evidence/SL_67/play.mjs`.
- Phone layout: `tasks/evidence/SL_68/phone.mjs 7`, Spanish and English.
- `npm run test:changed`: 904 tests, 902 passed, 0 failed, 2 skipped. Smoke: 3 passed. The full suite is owed before the next push.
- Key T, the button on a phone, or E when the other weapon is the right one. Reward: `armor` and `extendedMag` in the campaign.
- Not checked: how the voices sound (only their words and pitch), and how hard it feels to a person.
