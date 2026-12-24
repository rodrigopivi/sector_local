# ENV_89 • Sidewalks, flicker and holes from Rodrigo's 32 screenshots

24 December 2026

The screenshots are of 23 December, 12:48 to 19:42. They stay outside the repository. Numbers follow the time of each picture. `places.mjs` holds a camera for most of them, and both versions were photographed from it: `before` is main at cc9ce72, `after` is this branch.

![The same cameras before and after](before-after.jpg)

![Crossings from above, before and after](from-above.jpg)

## Every picture

| Picture | Place (X, Z) | Cause | Result |
|---|---|---|---|
| 12.48.06, 12.48.20 | Puente Grau, where the parapet bends at the west end (−440, −561) | Three separate stretches of parapet met at an angle and left a wedge open | Fixed. The parapet is one run with mitred bends. The gap at the east end, before the white balustrade, is closed too |
| 12.49.59, 12.59.55 | Santa Catalina, south end of the convent wall (−63, −384) | The model had no face on that end | Fixed |
| 12.50.35, 12.51.00 | Entrance of the convent (−64, −303) | The pier shared the face of the arch, and a sliver of a small bracket hung in the opening | Fixed |
| 12.51.35, 12.52.06 | Santa Catalina at Ugarte (−50, −303) and at the plaza | Sidewalks ended in a ramp before each crossing, cut square | Fixed. The kerb turns each corner in a curve |
| 12.52.47, 1.18.05 | Gate of the passage on Santa Catalina (−57, −120) | The slabs of the passage crossed the street and both sidewalks stopped before them | Fixed. Street and sidewalks go through, as on San Francisco |
| 12.53.45 | North end of the west arcade (−58, −58) | The arcade ended on the road without a sidewalk. The corner opposite followed a 10 cm grid | Fixed |
| 12.54.15 | Corner of the Cathedral (−47, −54) | The slab before the Cathedral stood 3.5 cm over the sidewalk, and up to 10 cm where the sidewalk came down to the road | Fixed. The slab is 4 mm over the sidewalk, and the sidewalk ends at a curved kerb |
| 12.54.15, 12.55.02 | Pedestals at both ends of the Cathedral | The pedestal ended exactly on the riser of the fourth step | Fixed. The riser stands 2 cm behind it |
| 12.56.04, 12.57.06, 12.58.22 | Crossings of San Francisco and Jerusalén | The kerb followed the grid of the paving | Fixed. The paving is cut along the kerb |
| 1.01.03 | Mouth of the lane beside the church square (11.3, −484) | Rounding left a house without width, a sheet on the wall of the lane | Fixed. The house is not drawn |
| 1.02.31, 1.05.33, 1.06.20 | San Francisco at Zela, Ugarte and Moral | As above. The stripes were cut by the same grid. By the church steps a stub of road ran into the sidewalk | Fixed |
| 1.08.04, 1.11.11 | End of the arcade by San Agustín, and Zela at the convent wall (−70, −490) | No sidewalk was drawn there | Fixed |
| 1.12.12 | Puente Grau at Villalba (−253, −539) | A remainder of sidewalk half a metre wide at the edge of the wide corner | Fixed. The walk under the arches now ends in a rounded head |
| 1.14.12, 1.19.34 | Simón Bolívar at Puente Grau (−176, −548) and Villalba at Zela (−243, −436) | The kerb of the crossing street ran on across the mouth | Fixed |
| 1.16.15 | Puente Grau at Simón Bolívar | Square corners | Fixed |
| 2.26.21, 2.26.34 | Casa del Moral (−156, −180) | The slab over the door was narrower than the pilasters. The openings were smaller than their bars | Fixed. Openings nearly fill the bars, as in the street photograph |
| 7.20.47 | Foot of the climb on Moral (−372, −214) | Wall and dark base ended on the same plane | Fixed. The base stands out at free ends too, on all three climbs |
| 7.23.13 | Between the low walls of the service station | Large ground squares left the edge open | Fixed. A band of earth lies under every edge there |
| 7.26.22, 7.42.05 | San Agustín at its last corner (−248, −73) | As 7.20.47 | Fixed |
| 7.42.05 | San Agustín at Cruz Verde (−247, −64) | A garden wall began in the mouth of Cruz Verde | Fixed. It begins at the corner house |

## The same faults elsewhere

`tools/ground/sidewalks.mjs` walks every front of the newer streets and asks for a sidewalk with a kerb before it. Strips of kerb that belong to no front count as loose. The old version has 41 fronts without a sidewalk and 4 loose strips. `tests/env_89.test.mjs` keeps the new version clean apart from these:

- The lane beside the park and the convent, the forecourt of the service station and the mouth of Tejada. They are level by design.
- The ends at Mercaderes, a pedestrian street without kerbs.
- Jerusalén at Moral, where the mapped house leaves no room on one side.
- One metre at the foot of the first steps on Moral, and the steps of the south arcade, which are not a sidewalk.

`tools/ground/coplanar.mjs` reads the finished city and lists faces that lie in the same place, look the same way and can be seen.

It was tried on the old version first. It finds the corner of San Agustín and the wall ends on the Moral climb there. In the new version the corner of San Agustín is gone from the list. One wall end on Moral stays in it, at (−263, −185): it lies inside the house next to it, which is longer than the 12 m the search looked along. It does not find the pier at the convent, where both faces are one stone, so a clean list is no proof for faces of equal colour.

**The rest of the city is not clean.** On the new version, before the house parts of DCC_26, it lists 6,055 places with 1,600 m². Not all of them flicker: some have almost the same colour, some are roofs nobody can walk above, some stand where nobody can go. Largest groups:

| Where | m² | Note |
|---|---:|---|
| Cathedral and nave | about 230 | DCC_27 replaces the model |
| Arcades of the square: Municipal, Flores, San Agustín | about 370 | Side faces with clearly different colours |
| Bank and houses beyond the bridges | about 400 | Mostly invented ground and houses in the distance |
| Calle Santa Catalina | about 60 | Side faces |
| Arches of Villalba | about 40 | Side faces |
| Generated houses | about 150 | DCC_26 corrects the houses |

ENV_90 goes through that list.

## Side effects

- Sidewalks no longer come down in a ramp before each crossing. People step off a kerb of 9 to 10 cm, as at the newer streets.
- A bicycle now climbs the kerb before the Cathedral and stops at its first step. It used to stop in the road.
- `tools/geo/streets` describes the curved kerbs, so its mesh has more triangles. The game does not use that mesh.

## Checks

Everything ran in headless Chrome on a laptop. **No phone was used.**

- The cameras of `places.mjs` were photographed by day and at night, on WebGPU and WebGL 2, and looked at by eye. Rain was not photographed. Flicker in motion was not filmed.
- The lap of CORE_39 through all streets, phone settings, one run each:

| | WebGPU before | WebGPU after | WebGL 2 before | WebGL 2 after |
|---|---:|---:|---:|---:|
| Geometry on the card at start / peak / end (MB) | 189 / 257 / 242 | 187 / 251 / 239 | 183 / 248 / 233 | 180 / 244 / 232 |
| Triangles, median / 95th percentile (million) | 2.97 / 5.99 | 2.95 / 5.96 | 2.96 / 5.98 | 2.95 / 5.96 |
| Draws, median / 95th percentile | 213 / 385 | 213 / 383 | 212 / 382 | 212 / 384 |
| Frame, median / 99th percentile (ms) | 33.3 / 39.9 | 33.3 / 39.9 | 33.3 / 39.8 | 33.3 / 39.9 |

Frames are capped at 30 a second here, so the frame time only shows that the limit held. On WebGL 2 one frame took 336 ms; the version before had one of that size too.

The version that joins this card with DCC_26, WebGPU, same lap: 186 / 245 / 233 MB, 2.96 / 6.00 million triangles, 214 / 386 draws, 33.3 / 40.1 ms and no frame over 100 ms. The geometry count leaves out 4.6 MB of house parts that DCC_26 keeps in pictures.

- Unit tests on that version: 1,287, of which 1,280 pass, 7 are skipped and none fails.
- Browser tests on that version: 68 pass and none fails.
