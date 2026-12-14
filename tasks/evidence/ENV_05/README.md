# Fountain study • 14 December 2026

| Location photograph | Render | Review |
| --- | --- | --- |
| ![Fountain](../../../references/411.jpg) | ![Cascades](desktop/plaza-Cascadas.png) | Three progressively smaller spill bowls above the scalloped pool. The upper cap supports the figure. Spray is simplified. |
| ![Horn](../../../references/415.jpg) | ![Profile](desktop/plaza-Trompeta.png) | The flared horn projects from the mouth above the supporting hand. The crest and bent arms establish the profile. Birds are a later task. |
| ![Figure](../../../references/419.jpg) | ![Figure](desktop/plaza-Tuturutu.png) | Paired boots, pleated tunic, belt, breastplate and headpiece follow the dark silhouette. Fine cast ornament and facial details remain approximate. |

[Eye-level view from the southern path](desktop/plaza-Pileta.png)

## Scale and controls

The rim follows REF_01 polygon 672501983. The model uses an estimated pool level of 0.46 m and lip heights of 2.18, 4.04 and 5.82 m above local zero. Bowl radii are 1.94, 1.31 and 0.88 m. The feet sit at 6.87 m. These dimensions are visual estimates. The three inspection cameras are elevated. The regular Pileta view remains at 1.65 m.

The temporary yaw of −0.52 radians in src/plaza.ts is a presentation choice. REF_02 still requires a field bearing. Rotate with setYaw on the fountain object. Its invisible marker follows the horn at a provisional 13 m radius for later puzzle alignment. Do not treat the marker as a verified stone location.

Water uses three ballistic falls with tangential spray, animated impact patches and a scrolling surface normal. The model freezes its shadow map for the current static scene. Refresh it when future moving objects or lights require it. The tour throttles water redraws to 30 Hz. This is not a device benchmark.

## Repeat checks

Run `npm test` for the landing and marker checks, browser motion test, calibration, renderer fallback and layout tests. Run `npm run qa` for fixed-time frame comparisons. The normal browser test checks animation separately from the frozen reference frames.
