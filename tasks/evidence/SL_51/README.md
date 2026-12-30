# SL_51 Rain on the chase, and a hidden weather menu

- Helping the tourist closes the sky in 4 seconds and starts the rain. It rains until the bag is back, and stops when the player leaves or loses. No lightning.
- The buttons of the light and the rain are hidden. The backtick shows and hides them. On the development server they come with the debug menu.

`rain.mjs` measures the picture in a build with a handle (`tasks/evidence/SL_26/hook.mjs qa-output/dist-h`): 16.7 ms a frame before, during and after the start, longest 33 ms, on the desktop and on a phone screen on this Mac. The rain is not fetched before the mission. `key.mjs` checks the key on the development server.

Not checked: a real phone.

![Play](play.jpg)
