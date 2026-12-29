# VEH_06 evidence

The bicycle stopped at the steps of the passage behind the Cathedral, two groups of three, 10 cm high and 52 cm deep. VEH_05 stopped it at any flight. Now steps up to 13 cm high and no steeper than 1 in 4 are ridden, however many.

`tests/veh_06.test.mjs` rides each group up and down from a standstill, at cruise and at a sprint, across its width and at 25 degrees. Steep flights still stop it. The three 7 cm steps before the long flight of the Cathedral are ridden, and the bicycle stops below the steep ones.

The survey of the whole map in [VEH_05](../VEH_05/README.md) gives the same 751 stops in 62,559 rides over sidewalk edges as before.

`MODE=webgpu|webgl WAY=... node ride.mjs` rode in the game with real keys from the plaza to the passage, up all six steps, turned and rode down. No stop and no page error on either renderer. The largest lift in one picture, on the whole way with its sidewalks, was 4.8 cm on WebGPU and 5.2 cm on WebGL 2. [Pictures](ride.jpg), up above and down below.

Phones were not measured.
