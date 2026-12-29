# UI_04 evidence

Rodrigo asked for a small circular minimap.

`node tools/minimap.mjs` draws the city from the floor and the walls of the game: everything one can reach on foot, the gardens, the fountain, the river and the bridges. The picture is 1,160 × 905 points of a metre each, 21 KB. Run it again after a change of the streets. `tests/ui_04.test.mjs` compares the picture with the floor and the walls.

The map shows 62 m around the player, with north at the top. The arrow is the direction of the view. A mission is a yellow dot, and stays on the rim when it is farther away. Any marker of a mission in the city (`waypoint.ts`) appears on the map by itself.

[Pictures](map.jpg) on WebGPU and on WebGL 2 at the size of a phone. `look.mjs` found no button, card or message under the map in any view, down to windows 640 wide. Moving the map takes 0.017 ms with its layout. Without the picture, the map stays hidden and the player walks on. No page errors.

A real phone was not used. Street names, bicycles and people are not on the map.
