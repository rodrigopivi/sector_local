# ENV_90 • Surfaces that lay on each other

24 December 2026

Two faces in the same plane flicker, because the picture shows one or the other from one frame to the next. ENV_89 cleared the ones in Rodrigo's screenshots. This card went through the rest of the list for the whole city.

`before` is main at f191836. `now` is this branch. The two pictures of each pair are 3 cm apart, so what changes between them is what flickered.

![Places that flickered, before and now](flicker.jpg)

![A house by La Marina and the white house at Villalba](flicker-2.jpg)

![Ends of houses on Santa Catalina, before and now](house-ends.jpg)

On these house ends the two colours are close, so the pictures show little difference. The search is the proof there.

## Result

The search looks at every face in the city that is not covered. It found 1,836 m² before and 919 m² now. About a quarter of what is left is the old Cathedral.

| Place | Before, m² | Now, m² | Cause and change |
|---|---|---|---|
| Three arcade buildings of the plaza | 370 | 131 | The floor plates ended in the plane of the rear and side walls. That was the dark band behind San Agustín. They now end 2 cm inside |
| Ground past the last houses of the way down to the park | 184 | 0 | Two grounds at one height. One is 3 cm lower. Not reachable |
| Invented houses around the oval and the way down | 188 | 42 | The blocks of neighbours cross. Their tops and feet now differ by 2 cm |
| Santa Catalina, San Francisco to Zela, and the streets drawn by the shared builder | 117 | 34 | At each end of a house, the block behind and the wall in front ended in one plane, one with joints and one plain. The block ends 1 cm earlier |
| Slope of La Marina | 100 | 21 | Two grids of ground overlapped by a metre. What is left is road under road in one colour |
| White house by the arches of Villalba | 34 | 0 | The ends of its two wings and their black base shared planes. This one flickered strongly |
| Puente Bolognesi, foot of the west end | 29 | 0 | The concrete and the stone shared a plane. The foot stands out 4 cm. The recipe was built twice with the pinned Blender |
| General Morán, first house | 20 | 0 | Two fronts of different colours overlapped by 2 m. The first ends where the second begins |
| Café, trim of the roof | 17 | 0 | The walls ran up into the roof slab |
| Bases of the houses on the three ways down to La Marina | 13 | 7 | The base ends 15 mm inside the end of the house |

Smaller: the red stripes of the barriers, the uprights of the windows on San Francisco, the base of the wall of the convent of San Agustín.

## What stays

- **Cathedral and its nave, 224 m².** The new model replaces it (DCC_27, waiting for Rodrigo).
- **Edges of the arcade floors on the plaza side, 131 m².** They lie above the vaults, inside the building. The search counts them because the vault has no upper side.
- **Same or nearly the same colour, about 490 m².** Nothing changes on the screen: window ledges seen from above, water of the river where its two parts meet, road under road, dark backs inside windows.
- **Faces that look up, about 57 m².** Roofs of the Claustros and La Compañía, tops of balconies: visible only from above. At the corners of Mercaderes and Santa Catalina they are inside a pier.
- **Back of the church of San Francisco, 5 m².** Out of reach.
- **Upright faces, about 15 m² in some 250 places.** The largest is half a square metre, most are strips of a few centimetres at joints between houses. None was seen to flicker, but not every one was photographed.

## Checks

- Every shop sign of the city has the same place and text as before. The first version changed the awning of the shop at Moral and Santa Catalina. It was put back.
- The same lap as CORE_39, WebGPU, before and now: 186 / 246 / 233 MB and 186 / 246 / 232 MB of geometry (start, most, end), 2.96 and 2.97 million triangles, 214 / 386 and 214 / 384 draws, 33.3 ms per frame in both, no frame over 100 ms. It was driven before the correction of the awning.
- Day and night on WebGPU and WebGL 2 at the ten places: no flicker seen in the pictures.
- Unit tests: 1,290, of which 1,283 pass, 7 are skipped and none fails. Browser tests: 68 pass. In the last run Chrome did not start for one file (core_24), so its 2 tests were run again alone and passed.
- No collision, route or lamp file was changed. The visible wall of General Morán's corner is 2 m shorter where the next house already stood.
- All on a laptop. No phone was used.

## Repeat

```
node tasks/evidence/CORE_25/phone.mjs build "$PWD/qa-output/ENV_90/now"
node tools/ground/coplanar.mjs qa-output/ENV_90/now
node tools/ground/coplanar.mjs qa-output/ENV_90/now at=-64.66,2.14,-282.9
node tasks/evidence/ENV_90/pairs.mjs qa-output/ENV_90/now qa-output/ENV_90/pictures villalba=-224,1.7,-530,-231,1,-538.5
```

`at=` lists every face that passes within 2 cm of a place, which names the pair at once.
