# GEN_57 — Calle Zela planned by world-builder

26 December 2026. A trial. Rodrigo tried it and approved the look the same day. The switch, the data and the connector are taken out again. They are in commit `cfff3b67`, where the replay below works. Laptop, headless Chrome, WebGPU for the pictures.

`content/trials/zela` describes the street in three small files. world-builder makes 10 lots and houses from them, and the drawing code of the game gives them their look (`src/trials/zela.ts`). In the development build T switches between both versions. Open `/?play&zela`.

![Day](day.jpg)
![Night and rain](night-and-rain.jpg)
![One line more, and the corner of Simón Bolívar](one-line-and-corner.jpg)

In the first row of the last picture both sides are the new version. The right one has one more line in `houses.json`.

## Numbers

| | Today | world-builder |
| --- | --- | --- |
| Houses on Zela | 10 | 10 |
| Length of the fronts, south and north | 57.41 m, 57.01 m | the same |
| Baked shapes of the section | 234.5 kB | 208.4 kB |
| Triangles, from the middle of the street | 100,292 | 117,378 |
| Mean frame, four turns of 2 s each | 16.7 ms | 16.7 ms |
| Work of the processor per frame | 3.47 to 3.65 ms | 3.34 to 3.68 ms |

Frames were held at 60 a second, so this only shows that both keep up. The houses differ, so triangles do too. The draw counts in [cost.json](cost.json) are of single frames and cannot be compared, because the shadow layers take turns. The new fronts stand between 7 cm behind and 10 cm before the walls that stop the player. Plan and drawing took 8 ms.

## What does not work by itself

- **Width.** A street of world-builder has one width. This one narrows by 30 cm, hence the difference above. Streets that vary more need an extension.
- **Corners.** A row along an open street ends up to 70 cm before the corner. The connector stretches the four corner houses.
- **A lot can go missing without a word.** With one depth of 8 m and a tight corner the last lot of a row was left out, and neither `empty` nor `conflicts` named it. Seen while trying widths, and avoided here.
- **Neighbours.** world-builder may put two equal houses side by side. The number in `pack.json` was chosen so that it does not. The game's own rule avoids it.
- **Windows.** The drawing places them by its own rules, so single openings in the data do not show.

Walking, collisions, rain, people and paving are those of today. The trial says nothing about replacing them.

## Checks

`tests/gen_57.test.mjs`: fronts and walls, doors on the sidewalk, one line changes one house, a wrong line is refused with its place. `test:changed`: 133 files, 890 passed, 2 skipped, none failed. `test:smoke` passed on both renderers. The start through `?zela` was added after those two runs and tried by itself. The full suite was not run, because only this page is merged.

Replay: `node tasks/evidence/GEN_57/pictures.mjs`, `one-line.mjs` and `sheet.mjs`, through the serial runner.
