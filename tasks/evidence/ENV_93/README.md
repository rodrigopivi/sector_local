# ENV_93: level sidewalk by San Francisco

Rodrigo's two screenshots of 29 December 2026 show a slab of sidewalk in the road of Calle Zela, before the church and the Third Order.

![Before on the left, after on the right](before-after.jpg)

**Cause.** `parkPaving` drew a ramp 4.4 m deep and up to 44 cm high from X 70 to 93. It dates from the time when Zela ended there. The street went on with ENV_73, and the ramp stayed on top of the ordinary sidewalk.

**Change.** The ramp is gone from the drawing and from the walking height. The sidewalk below it, 1.6 m wide with the usual kerb, shows again. It stays level beside the chapel and meets Jerusalén's part without a step. This also closes the hole at the foot of the chapel's wall, uncovers the crossing that the slab hid in part, and shows all seven church steps up to the chapel.

`tests/env_93.test.mjs` checks width, height, the joint and that the drawing agrees with the walking height. Two older tests expected the ramp and were changed: `elevations` and `geo_05`. The pictures are from WebGPU by day: `hook.mjs` of SL_24 builds, `shots.mjs DIST NAME OUT` takes them.

The sitting test of GEN_44 had its imaginary seat on the ramp. It moved to the descent of San Agustín, a slope of 12.8% (the ramp had 14.7%). The game does not show this seat. Pictures and results of GEN_44 and QA_31 were made at the old place.
