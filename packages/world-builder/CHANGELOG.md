# Changes of world-builder

The newest first. A change that gives another result for the same input stands under **Breaking**, also when the old result was a mistake.

## 0.0.0, not released

First contents:

- Units, frames, street lines, floors and sectors.
- Ground from grids, and readers for GeoJSON and Esri ASCII grids.
- Streets with crossings, sidewalks and stairs. Blocks and lots.
- Houses from styles, placed on falling streets.
- Finished shapes as plain arrays.
- `buildWorld`: a town from JSON records.
- Streets that change their widths, rows that reach their corners, neighbours that differ, fronts that ignore a gentle bend, one row for a whole street, names of streets, and a list of `gaps`. All but `gaps` must be asked for, so older files give the same town.
- A last lot that ended a rounding error past its side was measured from the first piece of the side. In a bent street it then stuck out or got lost.
- The example also runs by itself in folders whose path has a space or a link.
