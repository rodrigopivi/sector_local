"""DCC_29. Cathedral of Arequipa, original ENV_08/13/15 layout.
Estimated metres in the nave frame. X grows from the organ to the sanctuary.
The plaza doors are on the +Z side. See tasks/evidence/DCC_29 for sources.
"""
import sys
from math import sin, cos, pi
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from geometry import (apse, arch, bead, box, cream, cuboid, cylinder, gold, grid,
                      ivory, leaf, ochre, pipes, put, ring, rod, rose, section,
                      shadow, sides, sphere, stone, tile, trim, walnut)


def aisles():
    section('Entrance')
    for t in sides:
        u = t*19.195
        box(u, 5.9, 11.3, 33.5, 11.8, .21, stone)
        box(u, 1, 11.11, 33.5, 1.17, .22, walnut)
        for y in [1.62, 7.21, 7.48]:
            box(u, y, 11.06, 33.5, .136, .36, cream)
        for i in range(1, 5):
            x = t*i*8
            box(x, 4.38, 11.06, 1.43, 5.41, .34, cream)
            for sign in sides:
                rod(x+sign*.62, 4.38, 10.82, .139, 5.48, ivory)
            for y in [1.86, 6.92]:
                box(x, y, 10.91, 1.94, .21, .58, cream)
    # Tile tops over dark grout. Undersides are buried in the floor.

    section('Pavement')
    box(0, .2, 0, 91.6, .45, 24, 0x342d28)
    slab = grid('Inlay', 1, 1, lambda u, v: (.994*(u-.5), 0, .994*(.5-v)))
    for i in range(-45, 45):
        for j in range(-11, 11):
            band = abs(j+.5)
            put(slab, i+.5, .43, j+.5, 0x3d5046 if band == 1.5 else 0x958371 if (i+j)%2 else 0xb2a18c, 0, tile)
    for i in range(-4, 5):
        for r in [.89, .73, .28]:
            put(ring(r, .024, 5, 32).rotateX(pi/2), 8*i, .44, 0, gold)
        for j in range(0, 8):
            put(cuboid(.33, .02, .13).translate(.51, 0, 0).rotateY(j*pi/4), 8*i, .45, 0, ochre)

    section('Vaults')
    for [z, r, h] in [[0, 5, 10], [-8.5, 3.5, 8], [8.5, 3.5, 8]]:
        put(cylinder(r, r, 91.6, 36, 92, True, -pi/2, pi).rotateZ(pi/2).rotateX(-pi/2), 0, h, z, stone)
        for x in range(-44, 45, 8):
            arch(x, h, z, r-.12, .24, cream)
            for s in sides:
                arch(x+s*.22, h, z, r-.14, .055, gold)
            if z == 0 and x<44:
                for t in sides:
                    rib = ring(6.27, .052, 5, 36, pi).scale(1, .78, 1).rotateY(t*.896)
                    put(rib, x+4, h, 0, ivory)
            if z == 0:
                for j in range(1, 32):
                    a = pi*j/32
                    v = h+4.65*sin(a)
                    w = 4.65*cos(a)
                    bead(x, v, w, .123, ochre)
                    for side in sides:
                        leaf(x+side*.085, v, w, .167, a, cream, True)
    for s in sides:

        section('Colonnades')
        z = s*5
        box(0, 14, z, 91.6, 8, .25, stone)
        box(0, 10, z, 91.6, .48, .7, cream)
        for x in range(-44, 45, 8):
            box(x, 5, z, 1.54, 9.8, 1.55, stone)
            for t in sides:
                rod(x+t*.51, 5.5, z-s*.75, .22, 7.3, cream)
            for [y, d, h, c] in [[.85, 2, .9, walnut], [1.48, 1.85, .4, cream], [1.79, 1.94, .14, gold], [9.07, 1.9, .28, ochre], [9.42, 2.1, .49, cream], [9.76, 2.36, .18, gold], [10, 2.56, .26, ivory]]:
                box(x, y, z, d, h, d, c)
            for i in range(-3, 4):
                u = x+.267*i
                leaf(u, 9.18, z-s*1.058, .343, -i*.15, ivory)
                leaf(u, 8.91, z-s*.966, .252, i*.14, cream)
                bead(u, 9.43, z-s*1.057, .083, ochre)
                for t in sides:
                    leaf(x+t*1.05, 9.24, z+.267*i, .35, i*.16, cream, True)
            for t in sides:
                put(ring(.16, .049, 5, 12), x+t*.91, 9.47, z-s*1.12, ivory)
                box(x+t*.86, 8.77, z, .17, .1, .84, 0xfffdee)
            box(x, 8.78, z-s*.98, .83, .1, .18, 0xffffff)
        for x in range(-40, 41, 8):
            put(ring(3.26, .32, 8, 32, pi).scale(1, .86, 1), x, 7.08, z, cream)
            put(ring(3, .08, 6, 32, pi).scale(1, .86, 1), x, 7.08, z-s*.21, gold)

        section('Pews')
        for i in range(-24, 25):
            if abs(i)<=1:
                continue
            x = i*1.14
            box(x, .92, s*2.8, .53, .12, 2.91, trim)
            box(x-.26, 1.19, s*2.8, .11, .68, 2.86, walnut, .12)
            box(x-.31, 1.54, s*2.8, .16, .09, 2.94, trim)
            for end in [1.4, 4.2]:
                box(x, .84, s*end, .58, .84, .12, walnut)
                bead(x-.23, 1.38, s*end, .096, trim, 1.7)

    section('Pendants')
    for x in range(-40, 41, 8):
        rod(x, 14.32, 0, .04, 1.42, ochre)
        rod(x, 13.61, 0, .54, .17, gold, .25)
        put(sphere(.295, 12, 6), x, 13.43, 0, 0xfff8df, 3)
        for r in [.39, .52]:
            put(ring(r, .035, 6, 20).rotateX(pi/2), x, 13.51, 0, gold)
    # Side niches and the taller central register. Locations are provisional.

    section('Chapels')
    box(0, 5.96, -11.98, 91.6, 11.9, .32, stone)
    for y in [.85, 1.51, 7.1, 7.39]:
        box(0, y, -11.68, 91.6, 1.23 if y == .85 else .16, .31, walnut if y<2 else cream)
    for x in range(-40, 41, 8):
        for s in sides:
            rod(x+s*2.12, 4.27, -11.49, .25, 5.7, cream)
            rod(x+s*2.12, 6.94, -11.49, .35, .24, gold)
        central = x == 0
        box(x, 4.12, -11.52, 3.75, 5.89, .29, ivory)
        box(x, 3.73, -11.31, 1.87, 3.31, .16, 0x946637)
        for t in sides:
            rod(x+t*.89, 3.97, -11.18, .087, 2.94, gold)
        for r in [.41, .58]:
            put(ring(r, .036, 5, 20), x, 4.37, -11.15, gold)
        put(cylinder(.93, .93, .14, 24).rotateX(pi/2), x, 5.36, -11.3, 0x946637)
        for r in [1, 1.13, 1.58]:
            put(ring(r, .065, 6, 24, pi), x, 5.36, -11.16, cream)
        for t in sides:
            for i in range(0, 4):
                rod(x+t*(1.16+.14*i), 4.29, -11.14, .086, 4.47, cream)
            for y in [2.12, 6.44, 6.61]:
                box(x+t*1.38, y, -11.13, .74, .126, .43, ivory)
            if not central:
                box(x+t*.99, 7.92, -11.22, 2.29, .19, .44, cream, -t*.55)
        for y in [1.98, 6.87, 7.15]:
            box(x, y, -11.21, 4.28, .16, .77, ivory)
        for i in range(-3, 4):
            rose(x+i*.51, 1.62, -11.32, .204, cream)
        if central:
            box(x, 8.48, -11.36, 1.62, 2.13, .15, ochre)
            for t in sides:
                rod(x+t, 8.48, -11.12, .15, 2.37, cream)
            figure(x, 7.51, -11.05, True)
        else:
            rose(x, 7.61, -11.22, .34, ivory)
        figure(x, 2.54, -11.03, True)
        box(x, 2.29, -11.04, 2.21, .29, 1.13, cream)
        for t in sides:
            rod(x+t*.77, 2.88, -10.87, .04, .89, gold)
            bead(x+t*.77, 3.38, -10.87, .052, ivory, 1.85)


def figure(x, y, z, front=False):
    c = ivory if front else gold
    rod(x, y+.43, z, .284, .86, c, .124)
    for i in range(0, 10):
        a = i*pi/5
        fold = cylinder(.025, .058, .8, 6).rotateZ(.17).translate(.21, 0, 0).rotateY(a)
        put(fold, x, y+.398, z, c, .66)
    bead(x, y+.84, z, .188, c, 1.27)
    for t in sides:
        if not front:
            leaf(x+.116, y+.74, z+t*.128, .227, -t*.58, ochre, True)
        else:
            leaf(x+t*.126, y+.74, z+.145, .212, t*.58, stone)
    bead(x, y+1.132, z, .129, c, 1.31)
    put(ring(.185, .022, 6, 18).rotateY(0 if front else pi/2), x, y+1.18, z, gold)
    for t in sides:
        if front:
            leaf(x+t*.176, y+.79, z+.057, .253, t*.42, c)
        else:
            bead(x+.03, y+.82, z+t*.21, .101, ochre, 2.43, t*.5)
            for i in range(0, 5):
                leaf(x, y+.99+i*.064, z+t*(.26+i*.063), .347, t*.52, c, True)


def sanctuary():
    section('Sanctuary')
    for i in range(0, 4):
        box(38+i*.2, .51+i*.16, 0, 15-i*.4, .16, 9.9, cream)
    box(34, 1.09, 0, 7, .05, 4.5, 0x952626)
    for s in sides:
        for i in range(0, 9):
            x = 32+i
            box(x, 3.2, 4.14*s, .99, 4.4, .38, walnut)
            box(x, 3.71, 3.92*s, .73, 2.41, .12, shadow)
            box(x, 3.65, 3.84*s, .56, 2.12, .08, trim)
            box(x, 1.58, 3.66*s, .93, .2, 1, trim)
            rod(x+.46, 3.5, 3.8*s, .084, 3.86, trim)
            bead(x, 5.63, 4.14*s, .128, trim, 1.9)
            for y in [2.37, 4.97, 5.25, 5.39]:
                box(x, y, 3.81*s, 1, .09, .34, trim)
            for t in sides:
                rod(x+t*.312, 3.54, 3.742*s, .061, 2.19, walnut)
            put(ring(.309, .056, 5, 16, pi), x, 4.55, s*3.739, walnut)
            for y in [3.06, 4.24]:
                rose(x, y, s*3.754, .267, walnut)
            for t in sides:
                leaf(x+t*.112, 3.65, s*3.752, .406, -t*.32, walnut)
            box(x+.46, 1.93, 3.42*s, .097, .52, 1.12, walnut)
            rod(x+.46, 1.58, 2.94*s, .073, 1.04, trim)
    # Radial sanctuary ribs over fluted plaster.

    section('Apse')
    box(45, 7.6, 0, .3, 15, 10, cream)
    put(apse(), 39.8, 5.4, 0, 0xeec698)
    for i in range(0, 17):
        a = i*pi/16
        put(ring(4.55, .108, 6, 24, pi/2).rotateY(a-pi/2), 39.8, 9.97, 0, ivory)
        u = 39.8+4.55*sin(a)
        w = 4.55*cos(a)
        rod(u, 5.51, w, .163, 8.94, cream)
        for y in [2, 9.31, 9.59, 9.91]:
            rod(u, y, w, .251, .16, ivory, .306)
        for k in range(1, 9):
            b = k*pi/19
            bead(39.8+4.43*sin(a)*cos(b), 9.97+4.43*sin(b), 4.43*cos(a)*cos(b), .088, cream)
    arch(39.8, 10, 0, 4.55, .22, cream)
    box(42, 4.3, 0, 3, 6.5, 4, ochre)
    box(40.37, 5.41, 0, .3, 4.54, 2.97, 0x694021)
    for t in sides:
        rod(40, 5.23, t*.96, .102, 2.34, gold)
        for y in [4.28, 6.31]:
            rod(40, y, t*.96, .18, .176, ochre)
    for r in [.46, .57, .74]:
        put(ring(r, .043, 6, 28).rotateY(pi/2), 40.05, 5.45, 0, gold)
    for i in range(0, 16):
        a = i*pi/8
        leaf(40.09, 5.45+.86*cos(a), .86*sin(a), .19, a, gold, True)
    arch(40, 7, 0, 1.57, .23, gold)
    figure(39.84, 4.32, 0)
    rod(39.86, 3.73, 0, .69, 1.18, cream)
    for [y, r] in [[7.71, 2.21], [8.08, 2.07], [8.44, 1.77], [8.79, 1.43], [9.14, 1.08], [9.49, .73]]:
        box(41, y, 0, 2.37, .38, r*2, stone)
        box(41, y+.172, 0, 2.51, .103, r*2+.1, cream)
        rose(39.79, y, 0, .16, gold, True)
    for r in [1.21, 1.38, 1.67]:
        arch(39.72, 6.14, 0, r, .082, ivory)
    for y in [3.1, 3.41, 4.11]:
        box(39.79, y, 0, .71, .18, 3.85, cream)
    for t in sides:
        for r in [1.41, 1.81]:
            rod(39.68, 5.13, t*r, .156, 3.16, ivory)
            for y in [3.64, 6.42, 6.65]:
                rod(39.68, y, t*r, .242, .15, cream)
        rod(39, 1.99, t*2.71, .39, 1.86, cream)
        figure(39, 2.92, t*2.71)
    box(41, 10.8, 0, .15, 2, .15, walnut)
    box(41, 11.19, 0, .15, .15, 1.19, walnut)

    section('Altar')
    for j in range(-4, 5):
        box(31.21, 1.74, j*.49, .1, 1.08, .45, trim)
        box(31.14, 1.74, j*.49, .06, .84, .36, walnut)
        radius = .167 if j%2 == 0 else .117
        rose(31.095, 1.74, j*.49, radius, gold, True)
        if j%2 != 0:
            put(ring(.16, .014, 5, 20).rotateY(pi/2), 31.086, 1.74, j*.49, ochre)
        for t in sides:
            leaf(31.084, 1.74+t*.284, j*.49, .109, t*.39, ochre, True)
        rod(31.073, 1.74, j*.49+.219, .034, .96, ochre)
    for y in [1.2, 2.23]:
        box(31.14, y, 0, .1, .073, 4.59, gold)
    box(32, 1.72, 0, 1.51, 1.31, 4.6, walnut)
    box(32, 2.4, 0, 1.69, .16, 4.92, ivory)
    box(31.068, 2.325, 0, .09, .177, 4.85, 0x9a1824)
    for y in [2.25, 2.393]:
        box(31.019, y, 0, .016, .017, 4.85, gold)
    for s in sides:
        rod(37.38, 2.91, s*2.96, .064, 3.68, ochre)
        for j in range(-2, 3):
            z = s*2.96+j*.226
            y = 4.73-.13*abs(j)
            rod(37.38, y, z, .037, .57, gold)
            bead(37.38, y+.332, z, .028, 0xfffbd1, 2.1)
        box(37.38, 4.28, s*2.96, .102, .089, 1.05, ochre)
        rod(40, 5, s*1.7, .22, 5, gold)
        for i in range(0, 5):
            z = s*(1.1+.26*i)
            h = .46+.13*i
            rod(32, 2.68, z, .07, .41, gold)
            rod(32, 2.88+h/2, z, .052, h, ivory)
            bead(32, 2.934+h, z, .024, 0xffdd65, 2.4)


def organ():
    section('Organ')
    box(-43, 5.13, 0, 3.7, 9.5, 9, walnut)
    for z in [-3.31, 0, 3.31]:
        top = 12.16 if z == 0 else 10.25
        box(-41.21, top/2, z, 1.45, top, 2.08, trim)
        for y in [1, 3.85, 4.11, top-.38, top]:
            rod(-40.51, y, z, 1.17, .23, trim if y == 3.85 or y == top else gold, 1.26)
        rod(-39.68, top+.16, z, .41, .17, ochre)
        figure(-39.54, top+.24, z)
        for y in [1.24, 3.71, top-.17, top+.094]:
            put(ring(1.171, .057, 6, 32).rotateX(pi/2), -40.51, y, z, walnut)
        if z != 0:
            rose(-39.29, 2.46, z, .54, gold, True)
            for t in sides:
                leaf(-39.27, 2.42, z+t*.541, .661, t*.5, trim, True)
        for sign in sides:
            for i in range(0, 5):
                bead(-39.46, top+1.05+i*.076, z+sign*(.33+i*.06), .079, gold, 3, sign*.54)
        for j in range(-3, 4):
            pipe(-39.64+.043*j*j, z+j*.27, 4.26, top-.52-.23*abs(j), .129)
        for s in sides:
            rod(-40.29, 2.44, z+s*.86, .115, 2.56, ochre)
            for i in range(0, 4):
                bead(-39.59, 3.59-.1*i, z+s*.16*i, .129, gold, 1.4)
    box(-39.91, 3.25, 0, 1.11, 1.04, 1.21, walnut)
    put(cylinder(.43, .43, .12, 32).rotateZ(pi/2), -39.31, 3.24, 0, ochre)
    put(ring(.42, .038, 6, 32).rotateY(pi/2), -39.25, 3.24, 0, gold)
    for s in sides:
        for i in range(0, 13):
            pipe(-40.83, s*(1.08+i*.092), 4.06, 10.89-1.56*sin(i*pi/24), .044)
            pipe(-40.31, s*(.082+i*.128), .67, 2.15+i*.087, .058)
        for y in [3.91, 4.1]:
            box(-40.73, y, s*1.65, .54, .1, 1.39, gold)


def pipe(x, z, base, top, r):
    rod(x, base+.42, z, r*.31, .84, gold, r)
    alloy = 0xd7af60 if r>.1 else 0xb2a696 if r>.05 else 0xc6a269
    put(cylinder(r, r, top-base-.84, 16), x, (base+.84+top)/2, z, alloy, 0, pipes)
    rod(x, base+1.02, z, r*1.026, .09, ivory)
    rod(x, top-.11, z, r*1.03, .12, ochre)
    rod(x, base+.86, z, r*1.02, .062, shadow)


if __name__ == '__main__':
    from export_scene import export
    output = Path(sys.argv[sys.argv.index('--')+1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    aisles()
    sanctuary()
    organ()
    bpy.context.view_layer.update()
    export(output / 'nave.json')
    if '--scene' in sys.argv:
        # Open in material colours with the entire room framed, in metres.
        bpy.context.scene.unit_settings.system = 'METRIC'
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type == 'VIEW_3D':
                    space = area.spaces.active
                    space.shading.color_type = 'MATERIAL'
                    space.region_3d.view_distance = 76
                    space.region_3d.view_location = (0, 0, 7)
        bpy.ops.wm.save_as_mainfile(filepath=str(output / 'nave.blend'), compress=True)
