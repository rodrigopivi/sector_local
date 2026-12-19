# ENV_51 • Cross street sidewalks

The connecting blocks use a 40 cm setback on each side. This is a gameplay choice. The widths below are wall to curb, including the curb bevel. Projecting trim reduces usable space slightly. Each end property turns back to the original junction wall line. The middle lots take the full setback. Corner returns on the two main streets keep their former dimensions.

| Street | Original | Middle | Matched walking views |
| --- | ---: | ---: | --- |
| Moral | 1.50 m | 1.90 m | [Before](views/before-0-moral.jpg) · [After](views/widened-0-moral.jpg) |
| Ugarte | 1.50 m | 1.90 m | [Before](views/before-0-ugarte.jpg) · [After](views/widened-0-ugarte.jpg) |
| Zela | 1.60 m | 2.00 m | [Before](views/before-0-zela.jpg) · [After](views/widened-0-zela.jpg) |

At the same eye position, more of the slab surface is visible beside the Ugarte textile shop and the projecting Zela door surround. The curb remains aligned with the original cobbles in all three views. Like the supplied Calle San Francisco photos, the streets still have a continuous line of masonry close to the road. The setback is easiest to see at the near edge of the frame. Zela has the shortest full-width section because of the park approach.

The tests check both road edges at 21 stations per side, the pavement and player position in the new strip, both approaches and lateral collision. The pedestrian paths move halfway into the extra space. The original lot coordinates still select shop names and stock.

[Camera script](views.mjs) · [Baseline d1f39be](views/before.json) · [After](views/widened.json)

Run `node tasks/evidence/ENV_51/views.mjs repeat . gl` with a fresh tag. Headless Chrome, WebGL 2, morning, low quality, seed 33 and 960 × 600. Moving residents can vary between views. One capture launch logged Three.js shader errors and failed to produce views. A fresh Vite cache completed all three. Both reports show 16.7 ms median frame intervals, up to 16.8 ms p95, and 109, 71 and 101 median draws respectively. The 1.5 second samples are display limited. No phone measurements.

The production build grew from 27,271,595 to 27,272,135 bytes across 31 files. JavaScript compressed individually at gzip level 6 grew from 424,936 to 425,225 bytes.
