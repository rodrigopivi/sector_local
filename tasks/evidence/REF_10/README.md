# REF_10 • Interiors the player could walk into

22 December 2026 · base e64c12a · [One sheet per place](../../../references/interiors/README.md) · [Data](../../../references/interiors/interiors.json) · [Optional photo list](PHOTOS.md)

## In short

- **Build the café on Pasaje de la Catedral first.** It is small and level, copies no real room, and tries out what every later interior needs: a working door, a roof, indoor light and a camera inside.
- **Build the courtyard of Casa Tristán del Pozo second.** It has the best evidence: free entry, a mapped patio of about 16 × 15 m and good open photos. Nothing in the game stands where it goes. It is not first because its carved street door is slow, exacting work.
- **The convent court is already open in the game, but its layout differs from the real entrance.** ENV_64 should correct it before adding rooms.
- **Four build cards are missing files they need.** See [below](#before-building).
- No room was measured and no height is evidence. Open photos show no café or shop interior in these streets, and no hotel lobby.

![Pilot café plan](cafe.svg)

## The five places

| | Café | Shop | Courtyard | Hotel lobby | Convent |
|---|---|---|---|---|---|
| Place | Pasaje de la Catedral | Mercaderes, lot n03 | San Francisco 108 | Santa Catalina 300 | Santa Catalina 301 |
| Real or fictional | Fictional room | Fictional room | Real | Real patio, fictional lobby | Real |
| Door X, Z | 10.5, −125.0 | 122.8, −71.65 | 73.3, −111.2 | −50.0, −324.2 | −63.6, −304.9 |
| Faces | +Z | +Z | −X | −X | +X |
| Floor at the door | 0.035 | −0.01 | 0.085 | 0.172 | 0.088 |
| Behind it today | Solid 5.2 m deep, then scenery | Solid 3.7 m deep | Solid 12.9 m deep, nothing drawn | Solid 14 m deep | Open, walkable |
| Space to use | 6.2 × 7.95 m | 4.0 × 9.4 m | 15.8 × 14.6 m | 9.4 × 14.6 m patio | 15 × 15 m today |
| Confidence | Door high, room none | Door high, room none | High, heights low | Patio high, lobby low | Order high, sizes low |

Positions, floors and collision are read from the game. Footprints are mapped or proposed, as the sheets say.

## What the evidence covers

● good · ◐ partial · ○ missing

| | Café | Shop | Courtyard | Hotel | Convent |
|---|:-:|:-:|:-:|:-:|:-:|
| Door on today's front | ● | ● | ◐ | ◐ | ● |
| Collision and floor behind it | ● | ● | ● | ● | ● |
| Mapped outline | ◐ | ◐ | ● | ● | ◐ |
| Street side in photos | ◐ | ◐ | ● | ● | ● |
| Inside in photos | ○ | ○ | ● | ◐ | ● |
| Direction of the inside photos | ○ | ○ | ○ | ○ | ○ |
| Room layout | ○ | ○ | ◐ | ○ | ◐ |
| Heights and steps | ○ | ○ | ◐ | ◐ | ○ |
| Public access confirmed | ◐ | ◐ | ● | ◐ | ● |
| Night or rain views | ○ | ○ | ○ | ○ | ○ |

**Most useful missing views:** the patio looking back to the street, the hotel reception, and the space behind the convent arch. All three are in the [photo list](PHOTOS.md).

## The café plan

- **Room:** 49 m², 5 tables, 10 seats. Tables and chairs reuse the ones outside.
- **Clear ways:** the narrowest public aisle is 1.18 m and the player is 0.64 m wide. A walk test from the door reaches every table and the service point.
- **Camera:** it trails the player by 3.5 m, so it needs the full 8 m of depth. The 3.5 m that is free today would press it against the wall.
- **Door:** both leaves open inward inside the 1.4 m thick wall and never enter the room.
- **Outside:** 4.72 m stays clear between the tables on either side, so ART_24's waiter can come and go here.
- **Floor:** 0.12, level with today's sill, is 8.5 cm above the passage. ENV_59 decides between that step and a ramp.

## Rough cost

Estimates in triangles, set against things counted in the game: a table with two chairs is 2,044, one Mercaderes shop window about 630, and today's convent entrance and court 13,322.

| | New geometry | Extra draw calls |
|---|---:|---:|
| Café | 3,000–5,000, plus 11,500 of repeated furniture | 3–5 |
| Shop | 4,000–6,000 | 2–3 |
| Courtyard | 12,000–25,000, mostly the carved door | 2–4 |
| Hotel patio and lobby | 15,000–25,000 | 4–6 |
| Convent, next space | 5,000–8,000 | 1–2 |

All of it can be generated in code, so there would be no models or pictures to download. Frame time was not measured.

## Before building

| Card | Missing from its files | Why |
|---|---|---|
| ENV_60, ENV_61 | `src/streets.ts` | It draws the café front and the background houses that cross the room |
| ENV_62 | `src/generative/adapters/frontage.ts`, if the lot changes | The Mercaderes pilot is tied to lot n03 and its door |
| ENV_63 | `src/streets.ts`, `src/rain.ts` | They hold the courtyard's street front and the map of where rain falls |
| ENV_64 | `src/rain.ts` | Needed if the passage behind the arch opens to the sky |

Today's rain map treats everything behind the fronts as dry. That suits the café, shop and lobby. The courtyard and the hotel patio need to be opened to rain. The convent court already is.

## Decisions for the owner

1. **Café first, or courtyard first?** The courtyard would feel more like Arequipa, but takes longer.
2. **May the game show the two real private businesses,** BBVA's house and the hotel? If not, use the same layouts without names or numbers.
3. **Should the convent entrance be corrected** to match the photos, or stay as it is?

## Checks and limits

- `game.mjs` and `build.mjs` were each run twice and gave identical files. The plan was viewed as a picture.
- [City Immersion checklist](../../CITY_IMMERSION.md#evidence-and-performance-protocol): source, author, licence, place, direction, date and gaps are recorded. Behaviour, sound and performance items do not apply.
- All 21 photos were opened. No image is stored. Dates and authors are as stated on Commons. Several Tristán del Pozo titles say "Pasaje de la Catedral", but the door shows number 108, which is on San Francisco.
- Wikimedia's text search was overloaded and refused every query. I browsed its categories instead, so uncategorised photos may be missing. After one "too many requests" reply I slowed down.
- Hotel booking sites have lobby photos without an open licence. I did not use them.
- Opening hours change and sources disagree. Check them before a visit.
- Private homes, the nuns' part of the convent and hotel rooms are excluded.
- © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), downloaded 23 December 2026 01:16 UTC. Its checksum is in `osm.json`.
