"""DCC_06. Arched surround, doors and shop front. See references/house-parts.

  merced.jpg   surroundArch, doorArch, fanlight
  posada.jpg   doorPosada, transomGrille
  ../santa-catalina/moral.jpg   keystone
  ../mercaderes/timber.jpg      shopArch
"""
import math

from detail import Mesh, arc, curve, part, rect

# --- merced.jpg. x=0, y=0 is the middle of the springing line, the opening has radius 1.
ring = [(1., -.12), (1., .05), (1.08, .05), (1.09, .075), (1.21, .08), (1.24, .11), (1.33, .12), (1.34, 0)]


def sweep(mesh, profile, n):
    rows = []
    for i in range(n+1):
        a = math.pi*i/n
        rows.append([(r*math.cos(a), r*math.sin(a), z) for r, z in profile])
    mesh.rows(rows)


def imposts(mesh, profile):
    for s in (-1, 1):
        a, b = sorted((s, s*1.42))
        mesh.box(a, b, -.6, profile[0][0], 0, .05, 'flr')
        mesh.wrap(profile, a, b, bottom=True)


arch = Mesh()
sweep(arch, ring, 16)
imposts(arch, [(-.38, .05), (-.38, .07), (-.31, .075), (-.3, .1), (-.22, .105), (-.2, .135), (-.12, .145), (-.09, .18), (0, .185)])
part('surroundArch', arch, smooth=25)
plain = Mesh()
sweep(plain, [(1., -.12), (1., .06), (1.2, .08), (1.33, .12)], 8)
imposts(plain, [(-.38, .05), (-.09, .18), (0, .185)])
part('surroundArch/far', plain, smooth=25)

key = Mesh()
key.prism([(-.1, .97), (.1, .97), (.145, 1.45), (-.145, 1.45)], 0, .17)
key.wrap([(1.45, .17), (1.45, .2), (1.5, .2)], -.145, .145, bottom=True)
key.panel([(-.07, 1.03), (.07, 1.03), (.1, 1.4), (-.1, 1.4)], [(0, .17), (.008, .182), (.02, .182)])
key.panel(arc(0, 1.28, .04, 0, 360, 8)[:-1], [(0, .182), (.01, .2)])
part('keystone', key)
plain = Mesh()
plain.prism([(-.1, .97), (.1, .97), (.15, 1.5), (-.15, 1.5)], 0, .185, skip=(0,))
part('keystone/far', plain)


def round_head(x0, x1, y0, y1):
    """A panel with a round head between two small shoulders."""
    c, r = (x0+x1)/2, (x1-x0)/2-.035
    return [(x0, y0), (x1, y0), (x1, y1-r), *arc(c, y1-r, r, 0, 180, 5), (x0, y1-r)]


mould = [(0, 0), (.007, .018), (.022, .018), (.032, .003)]
inner = [(0, .001), (.01, .014), (.026, .014), (.036, .006), (.06, .016)]


def at(y):
    return (780-y)/515*2.36


leaf = Mesh()
leaf.box(-.5, .5, 0, 2.36, -.04, 0, 'f')
for a, b in ((285, 410), (430, 775)):
    leaf.panel(rect(-.42, .42, at(b), at(a)), mould, False)
for s in (-1, 1):
    x0, x1 = sorted((s*.045, s*.355))
    leaf.panel(round_head(x0, x1, at(393), at(296)), inner)
    leaf.panel(round_head(x0, x1, at(603), at(444)), inner)
    leaf.panel(rect(x0, x1, at(757), at(622)), inner)
part('doorArch', leaf, relief=True)
plain = Mesh()
plain.box(-.5, .5, 0, 2.36, -.04, 0, 'f')
for a, b in ((296, 393), (444, 603), (622, 757)):
    for s in (-1, 1):
        x0, x1 = sorted((s*.045, s*.355))
        plain.panel(rect(x0, x1, at(b), at(a)), [(0, 0), (.03, .014)])
part('doorArch/far', plain, relief=True)

fan = Mesh()
fan.add([(x, y, 0) for x, y in arc(0, 0, 1, 0, 180, 16)], [list(range(17))], (0, 0, 1))
fan.box(-1, 1, 0, .1, 0, .04, 'ft')
fan.box(-.05, .05, .1, .995, 0, .03, 'flr')
half = Mesh()
half.panel([(.1, .16), *arc(0, 0, .92, 10, 83, 6)], mould, False)
half.panel([(.19, .25), (.62, .25), (.55, .45), (.41, .62), (.19, .75)], inner, False)
light = [(.27, .31), (.54, .31), (.42, .47), (.27, .58)]
half.panel(light, [(0, .003), (.01, .016), (.03, .016), (.036, .004)], False)
half.add([(x, y, .005) for x, y in light], [[0, 1, 2, 3]], (0, 0, 1), dim=.16)
fan.mirrored(half)
part('fanlight', fan, relief=True)
plain = Mesh()
plain.add([(x, y, 0) for x, y in arc(0, 0, 1, 0, 180, 10)], [list(range(11))], (0, 0, 1))
plain.box(-1, 1, 0, .1, 0, .04, 'ft')
for s in (-1, 1):
    plain.add([(s*x, y, .006) for x, y in light], [[0, 1, 2, 3]], (0, 0, 1), dim=.16)
part('fanlight/far', plain, relief=True)


# --- posada.jpg. Two groups of raised panels between waved strips, under an iron light.
def high(y):
    return (870-y)/830*3.1


def wave(mesh, x0, x1, y, down, n=8):
    top, foot = [], []
    for i in range(2*n+1):
        x = x0+(x1-x0)*i/(2*n)
        top.append((x, y))
        foot.append((x, y+down*(.018 if i % 2 else .046)))
    mesh.rows([[(x, y, 0) for x, y in top], [(x, y, .028) for x, y in top], [(x, y, .028) for x, y in foot], [(x, y, 0) for x, y in foot]])


gate = Mesh()
gate.box(-.5, .5, 0, 3.1, -.04, 0, 'f')
gate.panel(rect(-.4, .4, high(142), high(46)), [(0, 0), (.01, .016), (.03, .016), (.036, .003)], False)
gate.add([(-.366, high(142)+.034, .004), (.366, high(142)+.034, .004), (.366, high(46)-.034, .004), (-.366, high(46)-.034, .004)], [[0, 1, 2, 3]], dim=.16)
raised = [(0, 0), (.006, .012), (.018, .012), (.026, .001), (.06, .018)]
for a, b in ((172, 290), (366, 572), (598, 822)):
    for s in (-1, 1):
        x0, x1 = sorted((s*.02, s*.36))
        gate.panel(rect(x0, x1, high(b), high(a)), raised)
for y, d in ((160, -1), (302, 1), (340, -1), (838, 1)):
    wave(gate, -.4, .4, high(y), d)
part('doorPosada', gate, relief=True)
plain = Mesh()
plain.box(-.5, .5, 0, 3.1, -.04, 0, 'f')
plain.add([(-.38, high(140), .004), (.38, high(140), .004), (.38, high(48), .004), (-.38, high(48), .004)], [[0, 1, 2, 3]], dim=.16)
for a, b in ((172, 290), (366, 572), (598, 822)):
    for s in (-1, 1):
        x0, x1 = sorted((s*.02, s*.36))
        plain.panel(rect(x0, x1, high(b), high(a)), [(0, 0), (.04, .016)])
part('doorPosada/far', plain, relief=True)

side = Mesh()
for line in ([(1356, 70), (1350, 60), (1362, 52), (1386, 62), (1398, 92), (1386, 122), (1362, 134), (1350, 126), (1356, 116)],
             [(1447, 134), (1418, 122), (1405, 92), (1414, 66), (1430, 58), (1441, 70), (1434, 82), (1425, 76)],
             [(1447, 116), (1434, 98), (1422, 102), (1426, 114)]):
    side.ribbon(curve([((x-1447)/104*.366, high(y)) for x, y in line], 2), .012, .008, .004, flat=True)
iron = Mesh()
iron.mirrored(side)
iron.ribbon([(0, high(136)), (0, high(58))], .012, .009, .004)
part('transomGrille', iron)
plain = Mesh()
for x in (-.33, 0, .33):
    plain.ribbon([(x, high(136)), (x, high(52))], .014, .003, .006)
part('transomGrille/far', plain)

# --- timber.jpg. Metal frame of a shop window under a low arch: one broad light in the
# middle, narrow ones beside it, a strip round the opening. The glass is the game's.
w, h, rise = 1.05, 3.2, .42
radius = (w*w+rise*rise)/(2*rise)
turn = math.degrees(math.asin(w/radius))


def under(x):
    return h-radius+math.sqrt(radius*radius-x*x)


def shop(mesh, n, bars):
    head = arc(0, h-radius, radius, 90-turn, 90+turn, n)
    outer = [(w+.07, 0), *arc(0, h-radius, radius+.07, 90-turn-1.4, 90+turn+1.4, n), (-w-.07, 0)]
    rim = [(w, 0), *head, (-w, 0)]
    points = [[(*a, 0), (*a, .025), (*b, .025), (*b, -.22)] for a, b in zip(outer, rim)]
    k = 4
    mesh.add([p for r in points for p in r], [[i*k+j, i*k+j+1, i*k+k+j+1, i*k+k+j] for i in range(len(points)-1) for j in range(3)], (0, 0, 1), dim=.42)
    for x0, x1, y0, y1 in bars:
        mesh.box(x0, x1, y0, y1, -.24, -.18, 'ftblr')


t = .028
middle, transom = .48, 2.5
bars = [(-w, w, 0, .07), (-w, w, transom-t, transom+t), (-.02, .02, transom+t, under(0))]
for s in (-1, 1):
    bars.append((s*middle-t, s*middle+t, .07, under(middle)))
    a, b = sorted((s*(w-.05), s*w))
    bars.append((a, b, .07, under(w)))
    a, b = sorted((s*(middle+t), s*(w-.05)))
    bars += [(a, b, y-.02, y+.02) for y in (.68, 1.28, 1.88)]
front = Mesh()
shop(front, 12, bars)
head = [[(x, y, -.18), (x, y-.05, -.18)] for x, y in arc(0, h-radius, radius, 90-turn, 90+turn, 12)]
front.rows(head)
part('shopArch', front)
plain = Mesh()
shop(plain, 6, [])
for x0, x1, y0, y1 in bars:
    plain.box(x0, x1, y0, y1, -.24, -.18, 'f')
part('shopArch/far', plain)
