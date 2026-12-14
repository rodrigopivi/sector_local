# Volcanic skyline • 14 December 2026

[Survey and camera plan](../REF_04/README.md) · [Peak coordinates](../../../assets/terrain/peaks.json) · [Source notice](../../../public/terrain.txt)

| Elevated reference | Western elevated view H |
| --- | --- |
| ![Photo 033](../../../references/033.jpg) | ![Misti](desktop/plaza-Misti.png) |

- [Southern arcade A](desktop/plaza-Apertura.png) at 1.65 m with 56° vertical field of view and heading 028° true. Misti clears the eastern end of the façade. From [San Agustín](desktop/plaza-San%20Agustín.png) the same summit shifts between the towers. From [Flores](desktop/plaza-Flores.png), near structures obscure most of the mountains.
- The three inspection frames use 33° vertical field of view, at 8.55 m. [Chachani](desktop/plaza-Chachani.png) is the broad massif above the western arcades. [Misti](desktop/plaza-Misti.png) is between the towers from H. [Pichu Pichu](desktop/plaza-Pichu%20Pichu.png) is a low, irregular ridge above Flores. Vegetation and rooflines occlude parts of the skyline.
- The visible maximum at each sampled bearing agrees within 0.02° with the angle computed from the same elevation grid. This measures internal consistency only. Photo 033 supports the framing, without establishing camera coordinates.

## Model and limitations

The 8192 × 384 panorama samples the full horizon from 1.7 km to 42 km, taking the nearest surface at each angular height. The RGB shading uses terrain slopes, simulated high-altitude snow and distance haze. A fixed mesh wraps the strip, interpolating ranges between the three measured summit vertices. The camera never parents or rotates it. The back side closes at the local −Z seam using repeat wrapping. This approximates parallax across the plaza. It is unsuitable for exploring the volcanoes up close.

Use the scene object named `Misti eruption origin` for the ash column in FX_03. It sits at the sampled summit crest, not the published crater center. The terrain shading is baked for morning. ART_02 needs to adapt its color for dusk and eruption. The current backdrop and skyline are not a live snow or weather observation.

Rebuild with Python and NumPy using `python3 tools/terrain.py /path/to/tile.tif` and `python3 tools/skyline_plan.py`. The source tile link is in the survey. Only derived files are bundled. The browser requires no map requests.
