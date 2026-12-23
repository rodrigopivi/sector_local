"""ENV_74. The street wall of the cloisters on General Morán, after references/compania/moran.jpg.

Original geometry. The photograph is not used as a texture. It looks along the
wall, so the number of bays and every size are estimates. The wall is 43.1 m
long on the map and as high as the yard wall it meets.

Metres. x to the right seen from the street (west), y up, z towards the street.
Run by tools/blender/compania/build.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shape import Shape, arch, band, box, pi, plate, reveal, rim, sweep, write  # noqa: E402

length, top, bays = 43.1, 8.6, 10
size = length/bays
# Seen from the yard: a wide shop, three narrow doors, the gate, and so on.
kinds = 'WnnnGnnnWn'
wall, dressed, dark, wood, iron = (Shape() for _ in range(5))
holes = []
for k, kind in enumerate(kinds):
    x = length-size*(k+.5)
    half, spring = {'W': (1.55, 1.75), 'n': (.6, 2.05), 'G': (.95, 2.45)}[kind]
    if kind == 'W':
        # A flattened arch.
        loop = [(px, spring+(py-spring)*.85 if py > spring else py) for px, py in arch(half, 0, spring, 16, x)]
    else:
        loop = arch(half, 0, spring, 12, x)
    holes.append(loop)
    reveal(wall, loop, -.42, 0)
    plate(dark if kind == 'W' else wood, -.42, loop)
    if kind == 'W':
        for m in (-.52, .52):
            box(wood, x+m-.03, x+m+.03, 0, 2.95, -.42, -.36)
        box(wood, x-1.55, x+1.55, 2.05, 2.12, -.42, -.36)
    if kind == 'G':
        # The gate has long and short blocks round it.
        for m in (-1, 1):
            for i in range(6):
                w = .3 if i % 2 else .46
                x0, x1 = sorted((x+m*.95, x+m*(.95+w)))
                box(dressed, x0, x1, .41*i, .41*i+.38, 0, .09)
        band(dressed, x, 2.45, -pi/2, pi/2, 14, [(.95, 0), (.95, .09), (1.32, .09), (1.32, 0)])
    # Window with a balcony. The one over the gate is wider.
    big = kind == 'G'
    half = .62 if big else .42
    loop = arch(half, 4.72, 6.75, 10, x)
    holes.append(loop)
    reveal(wall, loop, -.34, 0)
    plate(dark, -.34, loop)
    for y in (5.4, 6.1, 6.75):
        box(wood, x-half, x+half, y-.025, y+.025, -.34, -.3)
    box(wood, x-.025, x+.025, 4.72, 6.75+half, -.34, -.3)
    band(dressed, x, 6.75, -pi/2, pi/2, 10, [(half, 0), (half, .07), (half+.2, .07), (half+.2, 0)])
    box(dressed, x-.11, x+.11, 6.75+half+.12, 6.75+half+.42, 0, .13)
    for m in (-1, 1):
        for i in range(5):
            w = .2 if i % 2 else .3
            x0, x1 = sorted((x+m*half, x+m*(half+w)))
            box(dressed, x0, x1, 4.74+.4*i, 4.74+.4*i+.38, 0, .07)
    wide, deep = (1.25 if big else .8), .6
    sweep(dressed, [(x-wide, 0), (x-wide, deep), (x+wide, deep), (x+wide, 0)], [(4.5, -deep+.01), (4.5, -.1), (4.56, -.03), (4.62, 0), (4.72, 0), (4.72, -deep+.01)])
    for i in range(4 if big else 3):
        u = x+(i-(1.5 if big else 1))*.52
        box(dressed, u-.09, u+.09, 4.2, 4.5, 0, .42)
        box(dressed, u-.09, u+.09, 3.98, 4.2, 0, .22)
    rail = [(x-wide+.05, .02), (x-wide+.05, deep-.05), (x+wide-.05, deep-.05), (x+wide-.05, .02)]
    for y0, y1, w in ((4.78, 4.81, .012), (5.64, 5.68, .022)):
        for (ax, az), (bx, bz) in zip(rail, rail[1:]):
            box(iron, min(ax, bx)-w, max(ax, bx)+w, y0, y1, min(az, bz)-w, max(az, bz)+w)
    for (ax, az), (bx, bz) in zip(rail, rail[1:]):
        d = abs(bx-ax)+abs(bz-az)
        n = max(2, round(d/.13))
        for i in range(n+1):
            px, pz = ax+(bx-ax)*i/n, az+(bz-az)*i/n
            iron.add([(px+a, y, pz+b) for y in (4.72, 5.66) for a, b in ((-.009, -.006), (.009, -.006), (0, .011))], [[0, 2, 5, 3], [2, 1, 4, 5], [1, 0, 3, 4]])
outline = [(0, 0), (length, 0), (length, top), (0, top)]
plate(wall, 0, outline, *holes)
rim(wall, outline, -6, 0)
# String course between the balconies, a base, and a cornice with a small block over every pier.
sweep(dressed, [(0, 0), (length, 0)], [(8.14, 0), (8.2, .07), (8.3, .07), (8.36, .16), (8.5, .2), (8.6, .2), (8.6, -.4)])
sweep(dressed, [(0, 0), (length, 0)], [(4.98, 0), (5.02, .07), (5.12, .07), (5.18, 0)])
for k in range(bays+1):
    u = min(max(size*k, .2), length-.2)
    box(dressed, u-.2, u+.2, 8.56, 8.86, -.3, .24)
    box(dressed, u-.13, u+.13, 7.9, 8.2, 0, .13)
for name, shape in (('wall', wall), ('dressed', dressed), ('dark', dark), ('wood', wood), ('iron', iron)):
    shape.save('cloister-'+name, name)
write('cloister.json')
