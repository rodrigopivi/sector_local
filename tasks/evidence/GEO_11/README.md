# GEO_11 • Taller houses on Ugarte and Zela

22 December 2026 · follows [GEO_08](../GEO_08/README.md) · try `/?play&north=study`, N switches

Rodrigo approved the pilot and asked for more two-storey houses on Ugarte and Zela, where it had replaced one on each street with a low shop.

**Rule.** On Ugarte and Zela a generated house has at least as many storeys as the house it replaces. One lot on the north side of Ugarte and one on Zela now have two. Ugarte has two tall houses of three, Zela one of two. Two low shops remain where today's houses are low too. Moral and Santa Catalina keep the approved houses.

![Today, the pilot before, the pilot now](views.jpg)

The rows step up and down again as they do today. The house on Zela gains a timber gallery, because its seed selects one as soon as there is an upper floor.

## Checks

- The storeys of all eleven houses are pinned in `tests/geo_08.test.mjs`. Seeds, doors, collision line, control and rollback tests pass (39 geography tests).
- Ten matched views on each renderer. Switching back leaves at most 0.02 % of pixels changed. The two Santa Catalina pictures are byte-identical to the previous version. The two Moral pictures differ in a few bytes, although their houses have the same measurements.
- Cost against today, same method as GEO_08. Phone settings: median +2.3 to +7.1 %, p95 −0.9 to +4.2 %. Laptop: median −12 to +0.8 %, p95 −4.7 to +1.2 %. Today against itself moved by up to 17 % at the median, so only the larger phone value on Zela with WebGL 2 (+7.1 %, noise 2.4 %) stands out. No extra draws, 44,000 to 59,000 more triangles in a view, shadows included.
- An eastward walk on Moral stopped in both versions. The script had walked into the front of the oncoming car, which waits for the player. The script now keeps to the south side.

- Full suite: 961 of 969 passed, 7 skipped, 1 failed. As in GEO_08 it was the CPU time limit of a bicycle test while other test files ran, this time on the default renderer. The file passed three times out of three alone. The limit is too tight for a loaded laptop and deserves its own card.

No physical phone. The default city is unchanged.
