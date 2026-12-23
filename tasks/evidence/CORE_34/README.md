# CORE_34 • One list for what is drawn and what is kept

23 December 2026

**`src/blocks.ts` now holds one rule for each piece of the city: from where it can be seen. Drawing and the memory budget both use it, and Jerusalén is in the budget.** A new street adds its pieces there and nothing else.

## Same picture

`same.mjs` stands at 92 points on every street, looks in four directions at each (1.7 m and 4.6 m eyes), and compares the picture under the rules with one where every piece is drawn. Shadows are redrawn each time.

| | Views | Differ |
|---|---:|---:|
| Morning, WebGPU | 368 | 0 |
| Sunset, WebGL 2 | 368 | 0 |
| Night, WebGPU | 368 | 0 |

A view counts as different when more than 25 of its 57,600 pixels change clearly, beyond what two equal pictures do. Moving people and birds are left out.

The first run found six differences, now fixed:

- Five came from the raised camera, which sees over low houses. Four of those were already in the old rules. Raised eyes now see both long streets.
- One was a bug in the new list: two bicycle meshes shared a name, so the ones in Plaza San Francisco vanished. The list now draws any pair with the same name and warns.

## Less to draw

One lap of the city, 2,017 frames, phone settings on a laptop (`loop.mjs`):

| | Triangles median | 95 % | Draws median | 95 % |
|---|---:|---:|---:|---:|
| WebGPU before | 2.93 M | 6.04 M | 212 | 377 |
| WebGPU now | 2.93 M | 5.34 M | 195 | 344 |
| WebGL 2 before | 2.93 M | 5.99 M | 210 | 372 |
| WebGL 2 now | 2.93 M | 5.23 M | 194 | 342 |

The typical frame is the same. The gain is on Jerusalén, Moral east and Mercaderes near the corner, where the square was drawn behind the houses.

## Frame time

Old and new rules took turns every ten frames in one page, on a laptop with nothing else running (`swap.mjs`). Median ms, 88 to 96 frames for each:

| | Desktop WebGPU old | New | Phone settings WebGL 2 old | New |
|---|---:|---:|---:|---:|
| Square | 7.7 | 8.8 | 9.7 | 11.2 |
| Mercaderes | 8.3 | 8.3 | 12.5 | 7.3 |
| Mercaderes corner | 8.4 | 8.4 | 9.5 | 8.1 |
| In Jerusalén | 8.1 | 6.4 | 10.9 | 7.6 |
| Jerusalén corner | 7.7 | 8.7 | 10.9 | 8.5 |
| Moral east | 7.6 | 8.7 | 12.2 | 8.8 |
| Ugarte | 8.6 | 7.9 | 8.3 | 7.5 |
| San Francisco | 6.0 | 8.7 | 8.9 | 7.8 |

- **Phone settings: faster in seven of eight views.** The square draws nearly the same as before and came out slower.
- **Desktop: no clear gain.** Two views are faster, two equal, and four are slower although they draw up to 45 % less. The laptop may lower its clock when there is less work, but that was not checked.
- Comparing two page loads (`cost.mjs`, not kept) was useless: equal runs differed by up to 185 %.

## Memory

City geometry held after the same lap:

| | Start | Peak | End |
|---|---:|---:|---:|
| WebGPU | 175 MB | 372 MB | 372 MB |
| WebGPU, `?sectors` | 182 MB | 351 MB | 333 MB |
| WebGL 2 | 161 MB | 325 MB | 325 MB |
| WebGL 2, `?sectors` | 169 MB | 305 MB | 288 MB |

- The streets end at 39 MB, inside the 40 MB budget, with Jerusalén released. They still peak at 77 to 79 MB, because a part stays for 8 seconds after it was last drawn.
- The drawing rules alone save no memory. Without `?sectors`, nothing is given back.
- Most of the rest is residents, Cathedral and arcades, which are outside the budget.

## Limits

- `?sectors` stays on request until a real phone has been tried. **No phone was used here.**
- From above 8 m everything is drawn, as before.
- Places between the sampled points were not compared.

## Tests

`tests/core_34.test.mjs` and `tests/geo_09.test.mjs`. All test files: 1,075 passed, 0 failed, 7 skipped (they need Blender or private files).

## Next

ENV_72 adds its two streets to `src/blocks.ts`, then `same.mjs` gets points along them.
