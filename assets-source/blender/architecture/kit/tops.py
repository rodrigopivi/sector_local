"""DCC_06. Pilasters, cornices, corner and roof balustrade.

  ../santa-catalina/ugarte.jpg    pilaster*, string, triglyph, cornice*, corner*
  ../santa-catalina/facades.jpg   stringSteps*, balustrade, pier
  library.jpg                     corniceFlat
"""
import math

from detail import Mesh, arc, part

# --- ugarte.jpg. A pilaster 38 cm wide and 10 cm deep on a dark foot.
shaft = Mesh()
shaft.box(-.19, .19, 0, 3, 0, .1, 'flr')
part('pilasterShaft', shaft)
part('pilasterShaft/far', shaft)
foot = [(0, .17), (.85, .17), (.87, .15), (.885, .165), (.905, .185), (.95, .185), (.975, .165), (.985, .13), (1, .13)]
block = Mesh()
block.wrap(foot, -.24, .24)
part('pilasterFoot', block)
plain = Mesh()
plain.wrap([(0, .17), (.88, .17), (1, .13)], -.24, .24)
part('pilasterFoot/far', plain)
steps = [(0, .1), (0, .125), (.03, .135), (.055, .125), (.055, .105), (.16, .105), (.175, .135), (.225, .14), (.235, .165), (.285, .175), (.3, .215), (.35, .225), (.355, .25), (.42, .25)]
cap = Mesh()
cap.wrap(steps, -.19, .19, bottom=True)
part('pilasterCap', cap)
plain = Mesh()
plain.wrap([(0, .125), (.055, .12), (.16, .105), (.34, .23), (.42, .25)], -.19, .19)
part('pilasterCap/far', plain)

# The band over the capitals, the grooved blocks that stand on it, and the cornice.
band = [(0, 0), (0, .05), (.15, .05), (.155, .085), (.2, .095), (.22, .095), (.22, 0)]
line = Mesh()
line.run(band)
part('string', line)
plain = Mesh()
plain.run([(0, .05), (.15, .05), (.22, .095), (.22, 0)], ends=False)
part('string/far', plain)

block = Mesh()
z, deep, grooves, half = .075, .045, (-.105, 0, .105), .024
y0, y1, foot, head = 0, .4, .035, .33
edges = [-.17]
for g in grooves:
    edges += [g-half, g+half]
edges.append(.17)
for i in range(0, 8, 2):
    block.add([(edges[i], y0, z), (edges[i+1], y0, z), (edges[i+1], y1, z), (edges[i], y1, z)], [[0, 1, 2, 3]])
for g in grooves:
    top = arc(g, head, half, 0, 180, 4)
    block.add([(g-half, y0, z), (g+half, y0, z), (g+half, foot, z), (g-half, foot, z)], [[0, 1, 2, 3]])
    block.add([(g+half, y1, z), (g-half, y1, z), *[(x, y, z) for x, y in reversed(top)]], [list(range(7))], (0, 0, 1))
    outline = [(g-half, foot), (g+half, foot), *top]
    k = len(outline)
    block.add([(x, y, z) for x, y in outline]+[(x, y, z-deep) for x, y in outline],
              [[i, (i+1) % k, k+(i+1) % k, k+i] for i in range(k)]+[[k+i for i in range(k)]], (0, 0, 1))
block.box(-.17, .17, y0, y1, 0, z, 'lr')
block.wrap([(.4, .09), (.4, .1), (.45, .1)], -.17, .17, bottom=True)
# Small pointed drops below, in front of the band.
for i in range(5):
    x = -.12+.06*i
    block.add([(x-.02, -.075, .095), (x+.02, -.075, .095), (x, -.15, .065), (x-.02, -.075, .05), (x+.02, -.075, .05)], [[0, 2, 1], [0, 1, 4, 3], [0, 3, 2], [1, 2, 4]], (0, 0, 1))
part('triglyph', block)
plain = Mesh()
plain.box(-.17, .17, 0, .45, 0, .08, 'flrb')
for g in grooves:
    plain.add([(g-half, foot, .082), (g+half, foot, .082), (g+half, head, .082), (g-half, head, .082)], [[0, 1, 2, 3]], dim=.55)
plain.box(-.14, .14, -.13, 0, .05, .08, 'flrb')
part('triglyph/far', plain)

crown = [(0, 0), (0, .06), (.04, .07), (.05, .12), (.055, .27), (.2, .275), (.21, .3), (.25, .305), (.3, .33), (.36, .38), (.4, .43), (.42, .45), (.47, .45), (.47, 0)]
simple = [(0, .06), (.055, .27), (.2, .275), (.4, .43), (.47, .45), (.47, 0)]
run = Mesh()
run.run(crown)
part('cornice', run, reach=.2)
plain = Mesh()
plain.run(simple, ends=False)
part('cornice/far', plain)
# The same profile brought forward over a pilaster.
turn = Mesh()
turn.wrap([(y, d+.06) for y, d in crown[1:-1]], -.21, .21, bottom=True)
part('corniceBreak', turn, reach=.2)
plain = Mesh()
plain.wrap([(y, d+.06) for y, d in simple[:-1]], -.21, .21)
part('corniceBreak/far', plain)

# --- library.jpg. A plain moulding of three steps under the parapet.
flat = [(0, 0), (0, .04), (.05, .05), (.065, .085), (.13, .095), (.15, .14), (.17, .165), (.25, .17), (.28, .15), (.28, 0)]
run = Mesh()
run.run(flat)
part('corniceFlat', run)
plain = Mesh()
plain.run([(0, .04), (.13, .09), (.17, .165), (.28, .16), (.28, 0)], ends=False)
part('corniceFlat/far', plain)

# --- facades.jpg. The thin stepped course between the pilasters, and round one of them.
thin = [(0, 0), (0, .03), (.03, .035), (.04, .06), (.075, .065), (.085, .095), (.13, .1), (.145, .09), (.145, 0)]
run = Mesh()
run.run(thin)
part('stringSteps', run)
plain = Mesh()
plain.run([(0, .03), (.085, .095), (.145, .095), (.145, 0)], ends=False)
part('stringSteps/far', plain)
turn = Mesh()
turn.wrap([(y, d+.1) for y, d in thin[1:-1]], -.19, .19, bottom=True)
part('stringBreak', turn)
plain = Mesh()
plain.wrap([(0, .13), (.085, .195), (.145, .195)], -.19, .19)
part('stringBreak/far', plain)

belly = [(.1, .056), (.17, .05), (.25, .064), (.34, .068), (.45, .04), (.49, .056), (.53, .04), (.65, .063), (.75, .036), (.84, .056)]
row = Mesh()
for i in range(4):
    row.turned(belly, 6, .125+.25*i)
row.box(0, 1, 0, .1, -.13, .13, 'fkt')
row.box(0, 1, .84, .9, -.11, .11, 'fkb')
row.box(0, 1, .9, .98, -.15, .15, 'fktb')
part('balustrade', row, smooth=40)
plain = Mesh()
for i in range(4):
    plain.turned([(.1, .05), (.3, .062), (.49, .042), (.66, .058), (.84, .045)], 3, .125+.25*i)
plain.box(0, 1, 0, .1, -.13, .13, 'fkt')
plain.box(0, 1, .84, .98, -.15, .15, 'fktb')
part('balustrade/far', plain)
pier = Mesh()
pier.box(-.19, .19, 0, .84, -.19, .19, 'fklr')
pier.wrap([(.84, .19), (.84, .21), (.89, .22), (.9, .25), (.98, .25), (1., .22)], -.19, .19, back=-.25, bottom=True, behind=True)
part('pier', pier)
plain = Mesh()
plain.box(-.19, .19, 0, .84, -.19, .19, 'flrk')
plain.box(-.25, .25, .88, 1., -.25, .25, 'ftklrb')
part('pier/far', plain)

# --- ugarte.jpg. The rounded corner between two pilasters. x=0, z=0 is where the two
# walls would meet. One wall runs to -x and faces z, the other runs to -z and faces x.
R = .8


def bend(name, profile, n=8, far=None):
    for tag, line, k in ((name, profile, n), (name+'/far', far or profile, 4)):
        mesh = Mesh()
        rows = []
        for y, d in line:
            rows.append([(-R+(R+d)*math.sin(math.pi/2*i/k), y, -R+(R+d)*math.cos(math.pi/2*i/k)) for i in range(k+1)])
        mesh.rows(rows, (1, 0, 1))
        part(tag, mesh, smooth=25, reach=.2)


bend('cornerWall', [(0, 0), (3, 0)])
bend('cornerFoot', [(0, .1), (.85, .1), (.87, .085), (.905, .115), (.95, .115), (.98, .09), (1, .02), (1, 0)], far=[(0, .1), (.95, .1), (1, 0)])
bend('cornerString', band, far=[(0, .05), (.15, .05), (.22, .095), (.22, 0)])
bend('cornerCornice', crown, far=simple)
