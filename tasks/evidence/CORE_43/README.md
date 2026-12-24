# CORE_43 • Hide the change of house detail

24 December 2026

Rodrigo saw buildings change some details when walking or running towards them.

**Cause.** A house with Blender parts drew its simple parts beyond 12 m and changed all of them at once at that point. The bars of the simple window grilles are flat, so they vanish or merge into odd shapes when seen along the street, which is how a player walks. At 12 m that is plain to see.

![The same window at about 15 m, simple and full](grille.jpg)

**Change.** Houses now change at 30 m. The large column tops of the Cathedral change at 80 m from its front, not 55 m. All qualities use the same distances. Nothing new is loaded: both versions were already in memory.

## How visible is the change

Share of the picture that differs when the houses in the next 8 m change, 1280 × 720, WebGPU, high quality, from the middle of the street. `pops.mjs` measures it.

| View | At 12 m | 20 m | 30 m | 40 m |
|---|---:|---:|---:|---:|
| Ugarte | 0.41 % | 0.18 % | 0.00 % | 0.03 % |
| Bolívar | 0.26 % | 0.03 % | 0.01 % | 0.01 % |
| Jerusalén | 0.18 % | 0.14 % | 0.07 % | 0.05 % |
| San Agustín | 0.00 % | 0.03 % | 0.06 % | 0.02 % |
| Zela, Cruz Verde, north | 0.00 % | to 0.08 % | to 0.02 % | to 0.01 % |

Jerusalén differs by 0.05 % between two pictures of the same thing. The view of Moral moved by itself (1 %) and cannot be used. The second change, at 50 m, was at most 0.03 %, so it stays.

Cathedral, column tops: 0.27 % at 40 m, 0.16 % at 55 m, about 0.1 % at 70 m. From 70 m on, the picture itself moves by up to 0.4 %, so larger distances are not certain. `cathedral.mjs` measures it.

## Cost

@LAP@

## Tests

@TESTS@

## Not changed

- Rooms of open shops appear at 48 m. This was not measured.
- No phone was used.

## Repeat

`pops.mjs` needs a build where `far` of `src/houseParts.ts` can be changed. Add this line to the end of that file for the build only:

```
if(typeof window!=='undefined')(window as unknown as {__far:unknown}).__far=far
```
