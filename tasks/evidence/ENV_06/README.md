# Plaza gardens • 14 December 2026

| Reference | In-game view | Review |
| --- | --- | --- |
| ![Fountain garden](../../../references/48.jpg) | ![Garden corner](desktop/plaza-Jardines.png) | Scalloped fountain, perimeter turf, hanging chains, stone posts and ornamental lamps. Shifted the camera sideways after a lamp obscured the figure. |
| ![Flowers and pool](../../../references/411.jpg) | ![Southern pool edge](desktop/plaza-Pileta.png) | Low shrubs and yellow flower clusters sit between the lobes and the chain. Clear sightline to the bronze. |
| ![Overview](../../../references/033.jpg) | ![Upper gallery](desktop/plaza-Galería.png) | The mapped paths separate palms and broadleaf trees. The mountain backdrop is still pending REF_04 and ENV_07. |

## Approach checks

- [South](desktop/plaza-Apertura.png) and [center path](desktop/plaza-Catedral.png) keep the fountain and both towers readable.
- [North](desktop/plaza-Municipalidad.png), [west](desktop/plaza-San%20Agustín.png) and [east](desktop/plaza-Flores.png) show the outer benches, lamps and garden edges.
- [Paseo](desktop/plaza-Paseo.png) and [Alameda](desktop/plaza-Alameda.png) show changes in paving, planters and curb contact.

The 14 lawns follow REF_01. The fountain enclosure and placements of 10 palms, 12 broadleaf trees, 20 benches, 12 lamps, 8 planters and 24 chain posts are photo-based estimates. The grass, paving, raised beds and fountain turf sit at different elevations. Bench legs and lamp bases begin at path height. Static crowns use individual palm blades and crossed leaf clusters. Motion is deferred to ART_04.

Run `node --test tests/gardens.test.mjs` for trunk containment, furniture placement and at least 0.9 m from each of the 14 mapped path centerlines to conservative footprints. The first pass caught a set of inner benches near diagonal paths, which were removed. These are plan checks only. Test the actual player capsule during CORE_03.
