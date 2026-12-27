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
from furniture import panel, statue, pulpit, chandelier, retable, swag, angel
from geometry import (apse, arch, bead, box, cream, cylinder, gold, grid,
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
    section('Vaults')
    for [z, r, h] in [[0, 5, 10], [-8.5, 3.5, 10], [8.5, 3.5, 10]]:
        put(cylinder(r, r, 91.6, 36, 92, True, -pi/2, pi).rotateZ(pi/2).rotateX(-pi/2), 0, h, z, stone)
        for x in range(-44, 45, 8):
            width = .78 if not z else .48
            soffit = grid('Carved soffit', 48, 1, lambda u,v:
                          (width*(v-.5), (r-.37)*sin(pi*u), (r-.37)*cos(pi*u)))
            put(soffit, x, h, z, 0xffefcf if not z else cream)
            for sign in sides:
                fascia = grid('Archivolt', 40, 1, lambda u,v:
                              (0, (r-.37+.41*v)*sin(pi*u), (r-.37+.41*v)*cos(pi*u)))
                put(fascia, x+sign*width/2, h, z, cream)
                arch(x+sign*width/2, h, z, r-.365, .044, ivory)
            if z == 0 and x<44:
                for t in sides:
                    rib = ring(6.27, .052, 5, 36, pi).scale(1, .78, 1).rotateY(t*.896)
                    put(rib, x+4, h, 0, ivory)
                for j in range(18):
                    a = pi*j/9
                    put(cylinder(.018, .11, .68, 4).rotateZ(pi/2).translate(-.62,0,0).rotateY(a),
                        x+4, 14.77, 0, ivory)
    for s in sides:

        section('Colonnades')
        z = s*5
        box(0, 14, z, 91.6, 8, .25, stone)
        box(0, 10, z, 91.6, .48, .7, cream)
        for x in range(-44, 45, 8):
            box(x, 5, z, 1.54, 9.8, 1.55, stone)
            for t in sides:
                box(x+t*.71, 5.38, z, .28, 7.24, 1.74, stone)
                box(x+t*.805, 5.36, z, .12, 7.18, 1.18, 0xe6ae72)
                box(x+t*.86, 8.77, z, .17, .1, .84, 0xfffdee)
            for y,d,h,c in [(.85,2,.9,walnut),(1.38,1.85,.29,cream),(1.58,1.94,.11,ivory),
                            (1.72,1.8,.15,cream),(8.97,1.88,.14,cream),(9.16,2,.23,ivory),
                            (9.41,2.15,.24,cream),(9.59,2.27,.09,ivory),(9.71,2.41,.11,cream),
                            (9.86,2.52,.1,cream),(9.99,2.62,.14,ivory)]:
                box(x, y, z, d, h, d, c)
            for i in range(-4,5):
                for t in sides:
                    box(x+1.15*t,9.51,z+i*.247,.14,.18,.13,ivory)
                box(x+.247*i,9.51,z-s*1.15,.13,.18,.14,ivory)
                if i%2:
                    # Scalloped leaf tips and paired scrolls below the cornice.
                    for t in sides:
                        for k in sides:
                            leaf(x+t*.896,8.723,z+.209*i+.074*k,.219,-k*.39,cream,True)
                        put(ring(.096,.028,4,9,1.72*pi).rotateY(pi/2),
                            x+t*.96,8.81,z+.206*i,cream)
                    for k in sides:
                        leaf(x+.206*i+.076*k,8.703,z-.866*s,.237,k*.38,ivory)
                    put(ring(.103,.028,4,9,1.72*pi),x+.206*i,8.81,z-.907*s,cream)
            box(x, 8.78, z-s*.98, .83, .1, .18, 0xffffff)
            if abs(x)<=28 and (x,s)!=(20,1):
                for y,d in [(2.09,.48),(2.24,.69),(2.39,.85)]:
                    box(x,y,s*4.02,d,.15,d,cream)
                statue(x,2.46,s*3.99,-s,2.35, (x//8)%3-1)
        # Close the triangular holes above the arcades with a continuous spandrel.
        for x in range(-40, 41, 8):
            for t in sides:
                face=grid('Spandrel',32,2,lambda u,v:
                          (3.29*cos(pi*u), (1-v)*2.98*sin(pi*u)+3.04*v, 0))
                put(face,x,7.02,z+t*.32,stone)
            put(grid('Arcade',32,1,lambda u,v:(3.25*cos(pi*u),2.94*sin(pi*u),v-.5)),x,7.02,z,cream)
            for r,d in [(3.25,.1),(3.48,.045)]:
                put(ring(r,d,6,32,pi).scale(1,.905,1), x,7.02,z-s*.44,ivory)

        section('Pews')
        for i in range(-24,25):
            if abs(i)<=1:
                continue
            x = i*1.14
            box(x,.934,s*2.8,.51,.092,2.91,trim)
            box(x-.216,1.19,s*2.8,.067,.68,2.86,walnut,.154)
            for y,w,d,c in [(1.49,.11,.061,trim),(1.537,.147,.043,trim),
                            (1.56,.11,.017,trim),(.999,.106,.041,trim)]:
                box(x-.216-(y-1.19)*.154,y,s*2.8,w,d,2.89,c)
            for end in (1.4,4.2):
                profile=[(-.31,.43),(.27,.43),(.27,.5),(.18,.61),(.18,.88),
                         (.27,.96),(.27,1.08),(.23,1.12),(.08,1.12),(-.08,1.22),
                         (-.175,1.47),(-.16,1.55),(-.22,1.62),(-.31,1.62),
                         (-.37,1.55),(-.245,.71),(-.31,.53)]
                put(panel(profile,.105),x,0,s*end,trim)
                box(x-.017,.74,s*end,.31,.41,.116,walnut)
                box(x-.017,.475,s*end,.63,.095,.142,trim)
                box(x+.021,1.112,s*end,.47,.041,.136,trim)

    section('Pendants')
    for x in range(-40,41,8):
        rod(x,14.32,0,.024,1.42,ochre)
        rod(x,13.61,0,.44,.17,gold,.25)
        put(sphere(.295,12,6),x,13.43,0,0xfff8df,3)
        put(ring(.43,.035,6,20).rotateX(pi/2),x,13.51,0,gold)
    chandelier()
    pulpit()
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
        # Extrude the entire niche back once. A full disc over a rectangle
        # would put two faces at the same depth below the springing line.
        back = [(-.935,2.075),(.935,2.075)]
        back.extend((.935*cos(i*pi/12),5.36+.93*sin(i*pi/12)) for i in range(13))
        recess = panel(back,.16,'Arched recess')
        # Share the chord at the springing line so shading on the curved
        # crown cannot interpolate diagonally across the whole recess.
        n = len(back)
        recess.faces[1:2] = [(n,n+1,n+2,2*n-1),tuple(range(n+2,2*n))]
        put(recess,x,0,-11.31,0x946637)
        for t in sides:
            rod(x+t*.89, 3.97, -11.18, .087, 2.94, gold)
        put(ring(.271,.019,5,24),x,3.985,-11.14,gold)
        for j in range(17):
            put(cylinder(.004,.024,.37+.125*(j%2),4).translate(0,.517,0).rotateZ((j-8)*pi/16),
                x,3.99,-11.141,gold)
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
            statue(x,7.51,-11.05,1,1.59)
        else:
            rose(x, 7.61, -11.22, .34, ivory)
        statue(x,2.54,-11.03,1,1.59)
        box(x, 2.29, -11.04, 2.21, .29, 1.13, cream)
        for t in sides:
            rod(x+t*.77, 2.88, -10.87, .04, .89, gold)
            bead(x+t*.77, 3.38, -10.87, .052, ivory, 1.85)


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
            rod(x+.46,5.59,3.81*s,.078,.46,trim,.036)
            bead(x+.46,5.85,3.81*s,.056,trim,1.62)
            for t in sides:
                box(x+t*.24,5.55,s*3.86,.562,.077,.31,trim,-t*.39)
            box(x,5.484,s*3.88,.98,.061,.42,trim)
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
    box(45, 7.6, 0, .3, 15, 22.8, cream)
    put(apse(), 39.8, 5.4, 0, 0xeec698)
    for i in range(0, 17):
        a = i*pi/16
        put(ring(4.55, .108, 6, 24, pi/2).rotateY(a-pi/2), 39.8, 9.97, 0, ivory)
        u = 39.8+4.55*sin(a)
        w = 4.55*cos(a)
        rod(u, 5.51, w, .163, 8.94, cream)
        for y in [2, 9.31, 9.59, 9.91]:
            rod(u, y, w, .251, .16, ivory, .306)
    put(grid('Conch',64,16,lambda u,v:
             (4.71*sin(pi*u)*cos(v*pi/2),4.71*sin(v*pi/2),4.71*cos(pi*u)*cos(v*pi/2))),
        39.8,9.97,0,stone)
    for y,r in [(9.08,4.52),(9.46,4.38),(9.91,4.37),(10.11,4.35)]:
        put(ring(r,.093,6,48,pi).rotateX(pi/2).rotateY(pi/2),39.8,y,0,ivory)
    # Relief sprays between the ribs of the half dome.
    for j in range(16):
        a=(j+.5)*pi/16
        for k in range(8):
            b=.182+.117*k
            for t in sides:
                spray=sphere(1,6,3).scale(.122-.008*k,.215+.049*(k%2),.092).rotateZ(t*(.43+.22*(k%2)))
                spray=spray.translate(t*.087,0,4.561).rotateX(-b).rotateY(a)
                put(spray,39.8,9.97,0,ivory)
    arch(39.8,10,0,4.55,.22,cream)
    retable()

    section('Altar')
    for j in range(-4, 5):
        box(31.21, 1.74, j*.49, .1, 1.08, .45, trim)
        box(31.14, 1.74, j*.49, .06, .84, .36, walnut)
        swag(31.085,2.096,j*.49,.391,.52,ochre)
        rod(31.073, 1.74, j*.49+.219, .034, .96, ochre)
    for y in [1.2, 2.23]:
        box(31.14, y, 0, .1, .073, 4.59, gold)
    box(32, 1.72, 0, 1.51, 1.31, 4.6, walnut)
    box(32, 2.4, 0, 1.69, .16, 4.92, ivory)
    box(31.068, 2.325, 0, .09, .177, 4.85, 0x9a1824)
    for y in [2.25, 2.393]:
        box(31.019, y, 0, .016, .017, 4.85, gold)
    for s in sides:
        rod(31.17,1.252,s*2.54,.128,.61,ochre,.252)
        rod(31.17,1.541,s*2.54,.261,.042,gold)
        for j in range(21):
            a=j*2.4
            d=.39*sin(j*.68)
            z=s*2.54+d*cos(a)
            y=1.923+.229*cos(a)
            put(cylinder(.005,.013,.71,5).rotateX(d*cos(a)),31.14,y-.26,z-d*cos(a)*.39,0x425635)
            for t in sides:
                leaf(31.13,y-.17,z+.098*t,.188,t*.88,0x547345,True)
            for k in range(5):
                leaf(31.114+.101*sin(a),y+.058*cos(k*1.257),z+.058*sin(k*1.257),
                     .068,k*1.257,ivory if j%4 else 0x912924,True)
        for i in range(0, 5):
            z = s*(1.1+.26*i)
            h = .46+.13*i
            rod(32, 2.68, z, .07, .41, gold)
            rod(32, 2.88+h/2, z, .052, h, ivory)
            bead(32, 2.934+h, z, .024, 0xffdd65, 2.4)


def organ():
    section('Organ')
    box(-45.36,7.51,0,.26,15,22.8,stone)
    box(-43, 5.13, 0, 3.7, 9.5, 9, walnut)
    for z in [-3.31, 0, 3.31]:
        top = 12.16 if z == 0 else 10.25
        box(-41.21, top/2, z, 1.45, top, 2.08, trim)
        for y in [1, 3.85, 4.11, top-.38, top]:
            rod(-40.51, y, z, 1.17, .23, trim if y == 3.85 or y == top else gold, 1.26)
        rod(-39.68, top+.16, z, .41, .17, ochre)
        angel(-39.54,top+.24,z,1.55,0)
        swag(-39.38,top-.11,z,1.98,.59)
        swag(-39.32,4.11,z,1.93,.49)
        for y in [1.24, 3.71, top-.17, top+.094]:
            put(ring(1.171, .057, 6, 32).rotateX(pi/2), -40.51, y, z, walnut)
        if z != 0:
            for j in range(-3,4):
                pipe(-39.514+.036*j*j,z+j*.16,1.31,3.166+.06*abs(j),.072)
        for j in range(-3, 4):
            pipe(-39.64-.043*j*j, z+j*.27, 4.26, top-.52-.23*abs(j), .129)
        for s in sides:
            rod(-40.29, 2.44, z+s*.86, .115, 2.56, ochre)
            for i in range(0, 4):
                bead(-39.59, 3.59-.1*i, z+s*.16*i, .129, gold, 1.4)
    box(-39.91, 3.25, 0, 1.11, 1.04, 1.21, walnut)
    put(cylinder(.43, .43, .12, 32).rotateZ(pi/2), -39.31, 3.24, 0, ochre)
    put(ring(.42, .038, 6, 32).rotateY(pi/2), -39.25, 3.24, 0, gold)
    for s in sides:
        for i in range(0, 13):
            pipe(-40.83, s*(1.08+i*.092), 4.06, 11.24-1.68*sin(i*pi/16), .044)
            pipe(-40.31, s*(.082+i*.128), .67, 2.15+i*.087, .058)
        swag(-40.62,10.87,s*1.65,1.55,1.47)
        for y in [3.91, 4.1]:
            box(-40.73, y, s*1.65, .54, .1, 1.39, gold)


def pipe(x, z, base, top, r):
    rod(x, base+.42, z, r*.31, .84, gold, r)
    alloy = 0xe4cd9e if r>.1 else 0xb2a696 if r>.05 else 0xc6a269
    put(cylinder(r, r, top-base-.84, 16), x, (base+.84+top)/2, z, alloy, 0, pipes)
    rod(x, base+1.02, z, r*1.026, .09, ivory)
    rod(x, top-.11, z, r*1.03, .12, ochre)
    rod(x, base+.86, z, r*1.02, .124, shadow)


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
