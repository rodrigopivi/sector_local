# Pasaje de la Catedral • walking loop

[Photo study](../../../references/pasaje/README.md) · [Map extract](layout.json) · [Plaza coordinates](../REF_01/README.md) · [Roadmap](../../ROADMAP.md)

![Proposed route and barricades](plan.svg)

## What the player should experience

Starting from the fountain, face the Cathedral and take the left street beside San Agustín. Continue up Santa Catalina past the old closure, turn right behind the Cathedral and follow the lanterns through the outdoor dining area. The tall Cathedral block stays on the right. At the far end, turn right again onto San Francisco and emerge near Flores. Make the reverse route equally legible. A rear Cathedral entrance adds a shorter way back through the nave. Neither route requires a loading screen, a mission or a teleport.

## What we know

- [Street description and visitor photos](https://www.minube.com/rincon/pasaje-de-la-catedral-a194101) and [the pedestrian way](https://www.openstreetmap.org/way/127637373) agree about the two ends. [Andina](https://andina.pe/agencia/noticia-semana-santa-arequipa-inspeccionan-21-templos-para-verificar-medidas-seguridad-1024741.aspx) documents a rear exit during Holy Week. That establishes a connection. Its everyday opening hours, exact axis, number of steps and interior path are unverified. Two-way access in free exploration is a proposed game choice.
- [El Pueblo](https://diarioelpueblo.com.pe/2023/04/13/arzobispado-pone-en-valor-pasaje-de-los-canonigos/) describes another connection towards Calle Moral. Keep Pasaje de los Canónigos outside this first loop. If visible, end its sightline with a convincing gate or return.
- [OSM extract](https://api.openstreetmap.org/api/0.6/map?bbox=-71.5381,-16.3997,-71.5357,-16.3976) retrieved 16 December 2026. © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). The derived coordinates in layout.json and diagram use the REF_01 projection. For a refresh, project each selected way node in order with REF_01's equations, round to 0.1 m, clip the side streets at the shared nodes below and rerun `python3 tasks/evidence/REF_05/plan.py`. The script checks endpoint continuity, scale and agreement with the original Cathedral footprint. These are map estimates, not field measurements.

| Alignment | X, Z in plaza metres | Interpretation |
| --- | --- | --- |
| [Santa Catalina](https://www.openstreetmap.org/way/419739135) | (−54.0, −65.9) → (−55.6, −120.6) | West turn at node 876656046 |
| [Pasaje de la Catedral](https://www.openstreetmap.org/way/127637373) | (−55.6, −120.6) → (63.6, −120.7) | About 119.2 m between street axes. Paved, lit, tagged width 4 m. This tag alone cannot define the space between façades. |
| [San Francisco](https://www.openstreetmap.org/way/532762161) | (63.6, −120.7) → (63.2, −110.3) → (61.4, −65.2) | East turn at node 1264340226 |
| [Cathedral](https://www.openstreetmap.org/way/402523841) and [adjoining block](https://www.openstreetmap.org/way/23811946) | Church back around Z −104 to −100, block back around −116.5 | Model the intervening mass. The simplified nave currently ends around world Z −97. A hole in its back wall would expose an unfinished gap. |

## Construction decisions

1. **Build both approaches before opening them.** In `src/streets.ts`, replace the northern forced-perspective returns around Z −102 and −100. Keep the side fronts and trim the backdrop at −130 where needed. The 300 m road plane in `src/plaza.ts` already reaches the lane. Give the lane distinct fitted paving and avoid coplanar surfaces. Use one local layout for visible walls, footprints, door thresholds, shelter and tests. Keep provisional dimensions editable.
2. **Move exactly two closures.** In `src/barriers.ts` move the Z-normal rows at −78 and −76 to roughly −127, past the turns. Refit each span to the new street walls and extend collision returns all the way to the weighted feet. Leave the X-normal rails at −65 and 74 and all four southern closures alone. The corner blockers in `src/traversal.ts` currently cover only about 20 m of each return. Check both ends on foot, at 8 m/s and in a jump. Keep the mapped turn open for the 3.5 m chase camera to retract safely.
3. **Bound the interior.** Replace the unbounded negative-local-Z tests in traversal height and `src/walk.ts` exploration with shared indoor bounds. The existing rear block is at Cathedral-local Z −23.5 and the rendered wall in `src/cathedral.ts` is at −24.4. Align a recessed opening through both, the nave shell and the rear block. Choose its position after checking the cross aisle, pews and rear reference. Leave the provisional alignment adjustable. Follow the observed short side steps and preserve a continuous exterior walk beside them. Keep the nave dry and quiet. Validate all front doors, story checkpoints and protection rules from each side. A rear shortcut must never skip a required story trigger.
4. **Make the street feel occupied.** Alternate low, recessed doors, ironwork, tables and terrace railings opposite the massive wall. Concentrate paired dark lanterns and flowering planters near pauses in the furniture. Vary umbrella heights, preserve long views to both exits and keep a provisional 2.4 m continuous clear path by widening furniture pockets or omitting tables at pinches. Use grouped local geometry and shared materials, no business logos. Make the warm night lighting visible from the turns without bleaching the sillar. Reuse resident behavior only after the clear route works.
5. **Treat rain and camera as geometry constraints.** `src/rain.ts` currently clips the whole area behind the front eave and spawns no drops north of Z −74. Add a bounded exterior rain region with dry areas under canvas and inside the rear link. Audit `src/rainVisibility.ts` when opening the back. Check camera clearance under canvas and at both thresholds. Keep the existing dry plaza path efficient.
6. **Prove containment.** The flood test in `tests/traversal.test.mjs` spans about ±110 m and rejects most Z below −102. Expand its grid with padding beyond the proposed rails. Admit only the new walkable polygons, preserve the current stair exceptions and reject all leaks. Test the two new street corners and ensure the old six closures still stop the player. Never solve the test by allowing the entire northern strip.

## Review views

Use matched 1280 × 720 WebGPU and WebGL 2 captures, Low and High, plus touch with reduced motion. Record position, eye height, yaw, weather, time, frame cost, draws and bytes. Use street-level shots and repeat the turns with the actual follow camera. Start with the following provisional cameras at 1.65 m above paving.

| View | Position → target X,Z | Compare |
| --- | --- | --- |
| West arrival | (−55, −107) → (−55.6, −120.6) | Readable turn before the relocated rail |
| Along the lane | (−43, −120.6) → (15, −120.7) | Photos 1, 4 and 7, gate depth, lantern rhythm, tree beds |
| Dining lane | (39, −120.7) → (−5, −120.6) | Photo 3 by day, photo 2 at night and in rain |
| East arrival | (63, −109) → (63.6, −120.7) | Lane visible past the corner, rail beyond it |
| Rear doorway | From the chosen landing looking inward and back out | Photos 1 and 4, threshold, stone depth, no rain in nave |

Before final art lock, seek a continuous walk from both junctions and a rear doorway view aligned with the interior. Leave REF_02 and REF_03 independent. No puzzle fact changes here.
