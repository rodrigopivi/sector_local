# Public interiors • five candidate places

[Result and recommendation](../../tasks/evidence/REF_10/README.md) · [All numbers](interiors.json) · [Photo data](photos.json)

One sheet per place, for ENV_59 to ENV_64. Plaza metres: X right, −Z away from the plaza, Y up. "Mapped" is OpenStreetMap, with errors of a metre or more. "Game" is read from today's code. "Proposed" is invented here. **No height or room size was measured on site.** Photos are links only.

## Café • Pasaje de la Catedral

**The room is fictional.** The passage has real cafés, but no open photo shows the inside of one, so this must not carry a real business's name.

| | |
|---|---|
| Door | X 10.50, Z −125.00, facing the Cathedral (+Z). Middle door of the house from X 2 to 19 in `src/streets.ts`. The code gives it no ID |
| Opening (game) | 1.84 m wide, head at 4.8 m |
| Floor (game) | 0.035 in the passage, level here. No real floor behind: the query returns the default −0.01 |
| Behind it (game) | One solid block, X −50 to 58, Z −130 to −124.77, any height. The player stops 0.55 m before the wall |
| Also in the way | Background houses drawn at Z −129.9 to −132.1, up to 8.9 m high |
| Free footprint | 3.5 m deep today. Mapped back wing: 6.9 m wide, ending at Z −134.7. Plan: 6.20 × 7.95 m inside |
| Evidence | Mapped: row of buildings, two floors, tagged 6 m high (way 532796440). Three unnamed cafés placed just behind the row in 2013. Photos of café fronts elsewhere, for type only |
| Invented | Whole room, counter, furniture, back door, heights |
| Public boundary | Counter and shut back door |
| Confidence | Door high, outline medium, interior none |

[Dimensioned plan](../../tasks/evidence/REF_10/cafe.svg) · Type photos: [Manolo, 2007](https://commons.wikimedia.org/wiki/File:Coffee_shop_Manoro,_Arequipa,_Peru.JPG) (Shoestring, CC BY-SA 1.0), [cafés on San Francisco, 2011](https://commons.wikimedia.org/wiki/File:Cafes,_San_Francisco,_Arequipa.JPG) (Cmonzonc, CC BY-SA 3.0)

## Shop • Mercaderes, lot n03

**The room is fictional.** The game's signs and trades here are already invented.

| | |
|---|---|
| Door | X 122.80, Z −71.65, facing the street (+Z). Lot `n03`, X 116.6 to 129, middle bay |
| Opening (game) | 2.2 m wide, 2.7 m to the crossbar. Knitwear window on the left, old books on the right |
| Floor (game) | −0.01, flush with the street |
| Behind it (game) | Solid from Z −70.1 to −73.8. The drawn building mass reaches Z −79.2 |
| Free footprint | Mapped shop 121 is 4.6 m wide and 14.7 m deep. Proposed floor: 4.0 × 9.4 m, X 120.4 to 124.4 |
| Evidence | Mapped: narrow deep shops at 119 and 121. Photo of a knitwear shop window in another district |
| Invented | Room, stock, counter, heights. 121 is a pastry shop on the map, so its name must not be used |
| Public boundary | Counter and back wall |
| Confidence | Door high, depth medium, interior none |

**Conflict.** The Mercaderes pilot (`src/generative/adapters/frontage.ts`) requires this exact lot, its extent and its style, and puts the shopkeeper outside this door. ENV_62 must keep those or change both together.

Type photo: [Anntarah, 2011](https://commons.wikimedia.org/wiki/File:Anntarah,_Campo_Redondo,_Arequipa.JPG) (Cmonzonc, CC BY-SA 3.0)

## Courtyard • Casa Tristán del Pozo, San Francisco 108

**A real place, open to the public free of charge** according to [its owner, BBVA](https://www.bbva.com/es/tristan-del-pozo-la-casa-del-arte-arequipa/), which dates the house to 1738 and describes two patios. The map also says no fee. It is a bank and gallery, so offices stay closed.

| | |
|---|---|
| Door | X 73.30, Z −111.2, facing San Francisco (−X). Z is estimated from the middle of the mapped patio, about 2 m either way |
| Opening (game) | Only a 1.3 m house door at Z −111.0. The house runs Z −101 to −117 in `src/streets.ts`, 10.6 m high, no ID |
| Floor (game) | 0.085 on the sidewalk |
| Behind it (game) | Solid from X 73.1 to 86. **Nothing is drawn where the patio goes** |
| Free footprint | First patio mapped at about 15.9 × 14.6 m, X 77 to 92.8, Z −118.5 to −103.9. A second of the same size starts at X 102 |
| Evidence | Photos show the carved street door, covered entry with an iron gate, one complete patio side, paving, lanterns and spouts |
| Invented | Heights, the fourth side, what lies behind the inner doors |
| Public boundary | First patio. Keep the inner doors and the arch to the second patio shut |
| Confidence | Place and outline high, look high, position of the door medium, heights low |

The game's street wall stands about 3 m inside the mapped front, so the covered entry would be 3.7 m long, against about 7 m on the map. The real front is one storey high. The game's is far taller.

| Photo | Author, licence, date |
|---|---|
| [Street door](https://commons.wikimedia.org/wiki/File:Entrance_of_Casa_Ricketts,_in_Arequipa,_Peru.jpg) | Smiley.toerist, CC BY-SA 4.0, 2007 |
| [Street door, recent](https://commons.wikimedia.org/wiki/File:Arequipa,_Casona_de_Trist%C3%A1n_de_Pozo,_2023_(08).jpg) | Draceane, CC BY-SA 4.0, 2023 |
| [One patio side](https://commons.wikimedia.org/wiki/File:Pati_de_la_Casona_Trist%C3%A1n_del_Pozo_des_del_Pasaje_de_la_Catedral_d%27Arequipa.jpg) | Pitxiquin, CC BY-SA 4.0, 2017 |
| [Patio corner](https://commons.wikimedia.org/wiki/File:Casa_Ricketts_courtyard_in_Arequipa.jpg) | Smiley.toerist, CC BY-SA 4.0, 2007 |

## Hotel lobby • Posada del Monasterio, Santa Catalina 300

**A real hotel. The patio and the reception door are photographed. The lobby itself is not**, so its inside would be fictional.

| | |
|---|---|
| Door | X −50.00, Z −324.2, facing Santa Catalina (−X), opposite the convent. Lot `santa/1/2/0`, Z −314.2 to −330.2. Real door position along the wall unknown |
| Opening (game) | 2.44 m wide, head at 4.5 m |
| Floor (game) | 0.172 on the sidewalk |
| Behind it (game) | Solid from X −50 to −36 along the whole block. Drawn mass from X −49 to −41 |
| Free footprint | Mapped patio 9.4 × 14.6 m, X −44.8 to −35.4, Z −333.4 to −318.8. One corner of an Ugarte house overlaps its edge |
| Evidence | Number 300 above a square doorway, one-storey stone front, red patio walls, fountain, a glass door marked Recepción with two low steps up |
| Invented | Lobby size, desk and furniture, which wing holds it, all heights |
| Public boundary | Patio and reception. No rooms, stairs or corridors |
| Confidence | Place and patio high, door position medium, lobby low |

Patio and lobby share a photographed door, so ENV_63 can join them. Do not join this lobby to the Tristán del Pozo patio. They are 250 m apart.

| Photo | Author, licence, date |
|---|---|
| [Street front](https://commons.wikimedia.org/wiki/File:Fa%C3%A7ana_de_la_Posada_del_Monasterio_de_San_Agust%C3%ADn_d%27Arequipa.jpg) | Pitxiquin, CC BY-SA 4.0, 2017 |
| [Patio and reception door](https://commons.wikimedia.org/wiki/File:Pati_de_l%27edifici_de_la_Posada_del_Monasterio_San_Agust%C3%ADn_d%27Arequipa02.jpg) | Pitxiquin, CC BY-SA 4.0, 2017 |
| [Other patio corner](https://commons.wikimedia.org/wiki/File:Pati_de_l%27edifici_de_la_Posada_del_Monasterio_San_Agust%C3%ADn_d%27Arequipa.jpg) | Pitxiquin, CC BY-SA 4.0, 2017 |

## Convent • public route of Santa Catalina, number 301

**Already open in the game.** The player can walk in today as far as X −84.3.

| | |
|---|---|
| Door | X −63.60, Z −304.9, facing Santa Catalina (+X). Map entrance point at X −60.8, same Z |
| Opening (game) | 3.52 m wide, arch head at 4.4 m |
| Floor (game) | 0.088 at the door and in the court. Level |
| Behind it (game) | Covered passage 6 m long, then a court 15 × 15 m, X −84.6 to −69.6. Only the flower bed blocks |
| Mapped | A visitor path straight in, with 4 to 5 m between buildings from X −73 to −88. No 15 m court is drawn here |
| Evidence | The [official route](https://santacatalina.org.pe/visita) starts Locutorio, Sala de Labores, **Patio del Silencio**, novices' cloister. Many open photos |
| Invented | The game's court plan and its place right behind the door. All heights |
| Public boundary | End at the arch marked Silencio, shown shut. Nothing further in without its own survey |
| Confidence | Door high, order of rooms high, sizes low |

**Two differences from the photos.** The [real entrance](https://commons.wikimedia.org/wiki/File:Entrada_al_monestir_de_santa_Catalina_des_del_carrer_hom%C3%B2nim.jpg) (Pitxiquin, CC BY-SA 4.0, 2017) opens to the sky behind the arch, while the game puts a roof there. The Patio del Silencio comes third on the route, while the game shows its study of it first.

**Private part.** [Andina](https://andina.pe/agencia/noticia-arequipa-conoce-los-bellos-secretos-del-monasterio-santa-catalina-677172.aspx) (2017) reports that the north of the complex is kept for religious life. It is excluded. On the game's map north is −Z.

| Photo | Author, licence, date |
|---|---|
| [Patio del Silencio](https://commons.wikimedia.org/wiki/File:Arequipa,_Monasterio_de_Santa_Catalina_-_panoramio.jpg) | Frans-Banja Mulder, CC BY 3.0, 2008 |
| [Arch marked Silencio](https://commons.wikimedia.org/wiki/File:Arche_du_silence.jpg) | Oubalol, CC BY-SA 4.0, 2019 |
| [The same arch from further back](https://commons.wikimedia.org/wiki/File:Arequipa_2007_09.jpg) | Smiley.toerist, CC BY-SA 4.0, 2007 |

## Files

| File | Holds |
|---|---|
| `sites.mjs`, `cafe.mjs` | Hand-written doors, footprints and the proposed café |
| `osm.json` | Map extract, © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Editor names removed |
| `game.json` | Doors, collision, floors and scenery read from the game |
| `interiors.json` | Everything joined, with mapped, game and proposed kept apart. Inherits the ODbL |

```sh
node references/interiors/game.mjs    # needs the usual dependencies, about 10 seconds
node references/interiors/build.mjs   # interiors.json and the café plan
```

`pin.mjs` cuts a new [map download](https://api.openstreetmap.org/api/0.6/map.json?bbox=-71.5386,-16.3999,-71.5349,-16.3935) down to `osm.json`. The rights to each photo stay with its author. None may ship in the game without its own review.
