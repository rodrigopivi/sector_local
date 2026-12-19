# ENV_52 • Additional walking space

The middle properties sit 30 cm farther back on each side, 70 cm in total since ENV_50. The original curb line, traffic lane and junction endpoints stay fixed. The first and last lots taper the gain. Widths below include the bevel.

| Street | Previous | Current | Matched views |
| --- | ---: | ---: | --- |
| Moral | 1.90 m | 2.20 m | [Before](../ENV_51/views/widened-0-moral.jpg) · [After](views/extra30-0-moral.jpg) |
| Ugarte | 1.90 m | 2.20 m | [Before](../ENV_51/views/widened-0-ugarte.jpg) · [After](views/extra30-0-ugarte.jpg) |
| Zela | 2.00 m | 2.30 m | [Before](../ENV_51/views/widened-0-zela.jpg) · [After](views/extra30-0-zela.jpg) |

The extra paving shows most clearly beside the nearest door on Zela. The foreground on Ugarte leaves more clearance at the shop pillars. From a distance the difference is subtle, especially near the corners. Zela has the shortest stretch at full width.

The regression checks probe both curbs and the player's new lateral limit. In a separate simulation on each side of each street, the player walked 6.08 m along the full-width portion with the capsule center 36 cm from the new wall. The previous wall would have left only 6 cm for a capsule with a 32 cm radius. Lateral drift was below 0.01 mm.

[Previous report](../ENV_51/views/widened.json) · [Current report](views/extra30.json) · [Capture script](views.mjs)

Headless Chrome WebGL 2, 960 × 600, morning, low quality and seed 33. All three views retained the same median draw counts (109, 71 and 101) and 16.7 ms median frame intervals. The highest p95 was 16.8 ms. No physical phone measurement. Both builds had 31 files totaling 27,272,135 bytes. Individually gzipped JavaScript at level 6 grew from 425,225 to 425,226 bytes.
